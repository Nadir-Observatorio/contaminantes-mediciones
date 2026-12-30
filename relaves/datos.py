"""Calcula los datos del visor de relaves desde los archivos originales.

Uso: python datos.py entradas
Escribe datos.json (cifras por comuna) y formas.js (límites comunales simplificados).
Ningún depósito sale con su nombre, su dueño ni su ubicación: la capa no declara licencia y aquí solo se publican cuentas y medidas por comuna.
"""

import io
import json
import re
import sys
import unicodedata
import zipfile
from pathlib import Path

import geopandas as gpd
import numpy as np
import pandas as pd
import pyarrow.parquet as pq
import shapely

AQUI = Path(__file__).resolve().parent
METRICO = 32719
DISTANCIAS = (500, 1000, 2000)
FUERA = ("ELIMINADO", "EN CONSTRUCCION")
METALES = {"as": "CON_AS", "pb": "CON_PB", "cu": "CON_CU", "hg": "CON_HG", "cd": "CON_CD"}
# Guías de suelo para casas y parques del Consejo de Ministros del Medio Ambiente de Canadá. Plomo, revisión de 2025.
GUIA = {"as": 12, "pb": 113, "cu": 63, "hg": 6.6, "cd": 10}
REGIONES = {1: "Tarapacá", 2: "Antofagasta", 3: "Atacama", 4: "Coquimbo", 5: "Valparaíso", 6: "O'Higgins", 7: "Maule", 11: "Aysén", 13: "Metropolitana"}


def plano(texto: str) -> str:
    """Nombre sin tildes ni mayúsculas, para comparar."""
    limpio = "".join(q for q in unicodedata.normalize("NFD", str(texto).upper()) if unicodedata.category(q) != "Mn").strip()
    return {"COYHAIQUE": "COIHAIQUE", "LA CALERA": "CALERA"}.get(limpio, limpio)


def censo(carpeta: Path) -> gpd.GeoDataFrame:
    """Manzanas y entidades rurales del Censo 2024 con su población."""
    partes = []
    for ruta in sorted(carpeta.glob("cartografia*/*.zip")):
        with zipfile.ZipFile(ruta) as z:
            for fin in ("_Manzanas.parquet", "_Entidades.parquet"):
                crudo = io.BytesIO(z.read(next(n for n in z.namelist() if n.endswith(fin))))
                col = {k.lower(): k for k in pq.read_schema(crudo).names}
                t = pd.read_parquet(crudo, columns=[col["cut"], col["n_per"], col["shape"]]).set_axis(["cut", "n", "g"], axis=1)
                t["geometry"] = shapely.make_valid(shapely.from_wkb(t.pop("g").to_numpy()))
                t["urbano"] = "Manz" in fin
                partes.append(t)
    g = gpd.GeoDataFrame(pd.concat(partes, ignore_index=True), crs=4326).to_crs(METRICO)
    g["n"] = pd.to_numeric(g["n"]).fillna(0)
    g["cut"] = g["cut"].astype(int)
    return g


def vecinos(zona: shapely.Geometry, c: gpd.GeoDataFrame) -> pd.DataFrame:
    """Mínimo (unidades enteras dentro), estimación (por superficie) y máximo (todas las que toca), por comuna de residencia."""
    q = c.iloc[c.sindex.query(zona, predicate="intersects")].copy()
    parte = shapely.area(shapely.intersection(q.geometry.values, zona)) / q.geometry.area.to_numpy()
    q["a"], q["b"], q["m"] = np.where(parte > 0.99, q["n"], 0), q["n"] * parte, q["n"]
    return q.groupby("cut")[["a", "b", "m"]].sum()


def limites(raiz: Path) -> shapely.Geometry:
    """Límites urbanos comunales del Ministerio de Vivienda. Aysén viene de la compilación nacional."""
    capas = [gpd.read_file(f) for f in sorted((raiz / "bruto" / "minvu").glob("ipt-*/limites_urbanos_prc.geojson"))]
    sur = gpd.read_file(raiz / "vectorial" / "capas" / "ipt_limites_urbanos.gpkg")
    capas.append(sur[sur["REG"].fillna("").str.contains("Ays")])
    g = pd.concat([c[["geometry"]].to_crs(METRICO) for c in capas])
    g = g[g.geom_type.isin(["Polygon", "MultiPolygon"])]
    return shapely.union_all(shapely.make_valid(g.geometry.values))


def red(v: float) -> float:
    return float(f"{v:.3g}")


def callar(v: float) -> int:
    """Menos de 50 personas no se publica. Queda en 0 y el visor escribe "menos de 50"."""
    return int(round(v)) if v >= 49.5 else 0


def medidas(v: pd.Series, guia: float) -> list[float]:
    """Mediana, percentil 10, percentil 90 y cuántas muestras pasan la guía."""
    p = np.percentile(v, [50, 10, 90])
    return [red(p[0]), red(p[1]), red(p[2]), int((v > guia).sum())]


def main(entradas: Path) -> None:
    raiz = entradas / "bruto" / "sernageomin"
    dep = gpd.read_file(raiz / "relaves-2026" / "relaves-2026.geojson")
    total = len(dep)
    dep = dep[~dep["ESTADO_INSTALACION_2026"].isin(FUERA)].to_crs(METRICO)
    dep["geometry"] = shapely.make_valid(dep.geometry.values)
    dep["cut"] = dep["CUT_COM"].astype(int)
    mue = gpd.read_file(raiz / "relaves-2026-geoquimica-capa-2" / "geoquimica-capa-2.geojson")
    mue = mue[mue[list(METALES.values())].notna().any(axis=1)].copy()
    dpa = gpd.read_file(raiz / "cartografia-tematica-2026-12-21" / "1-dpa-comunas" / "dpa-comunas.geojson")
    dpa["cut"] = dpa["cut_com"].astype(int)
    clave = {plano(n): c for n, c in zip(dpa["comuna"], dpa["cut"])}
    mue["cut"] = mue["COMUNA"].map(plano).map(clave)
    if mue["cut"].isna().any():
        raise SystemExit("Hay muestras sin comuna reconocida")
    mue["sed"] = mue["ORIGEN"].map(plano).str.startswith("SEDIMENTO")

    pob = censo(entradas / "bruto" / "ine-censo2024")
    cerca = {r: vecinos(shapely.union_all(dep.geometry.buffer(r, quad_segs=16).values), pob) for r in DISTANCIAS}
    cerca_ab = {r: vecinos(shapely.union_all(dep[dep["ESTADO_INSTALACION_2026"] == "ABANDONADO"].geometry.buffer(r, quad_segs=16).values), pob) for r in DISTANCIAS}
    casas = pob[pob["urbano"] & (pob["n"] > 0)]
    dep["casa"] = casas.sindex.nearest(dep.geometry, return_all=False, return_distance=True)[1]
    todas = pob[pob["n"] > 0]
    dep["guia"] = todas.sindex.nearest(dep.geometry, return_all=False, return_distance=True)[1]
    dep["limite"] = shapely.intersects(dep.geometry.values, limites(entradas))
    esc = gpd.read_file(entradas / "bruto" / "ide-chile" / "instalaciones-wfs" / "establecimientos_educacion_escolar.geojson").to_crs(METRICO)
    esc = esc[shapely.dwithin(esc.geometry.values, shapely.union_all(dep.geometry.values), 500)]
    escuelas = esc["cod_com_rb"].astype(int).value_counts()
    residentes = pob.groupby("cut")["n"].sum()

    cuts = sorted(set(dep["cut"]) | set(mue["cut"].astype(int)) | {c for t in cerca.values() for c in t.index[t["b"] >= 50]})
    nombres = {c: {"Calera": "La Calera", "Coihaique": "Coyhaique"}.get(n, n) for c, n in zip(dpa["cut"], dpa["comuna"])}
    dpa_m = dpa[dpa["cut"].isin(cuts)].copy()
    dpa_m["geometry"] = shapely.make_valid(dpa_m.to_crs(METRICO).geometry.values)
    dpa_m = dpa_m.set_crs(METRICO, allow_override=True)
    simple = dpa_m.copy()
    simple["geometry"] = shapely.coverage_simplify(dpa_m.geometry.values, 350)
    centro = gpd.GeoSeries(dpa_m.geometry.representative_point(), crs=METRICO).to_crs(4326)
    simple = simple.to_crs(4326).set_index("cut")
    centro.index = simple.index

    salida = []
    for c in cuts:
        d = dep[dep["cut"] == c]
        e = d["ESTADO_INSTALACION_2026"].value_counts()
        fila = {
            "c": c, "n": nombres[c], "r": REGIONES[c // 1000], "x": round(centro[c].x, 3), "y": round(centro[c].y, 3),
            "e": [int(e.get(k, 0)) for k in ("ACTIVO", "INACTIVO", "ABANDONADO", "EN REVISION")],
            "ha": round(float(shapely.union_all(d.geometry.values).area) / 1e4, 1) if len(d) else 0,
            "v": [[callar(cerca[r].loc[c, k]) if c in cerca[r].index else 0 for k in "abm"] for r in DISTANCIAS],
            "q": [int((d["casa"] <= 100).sum()), int((d["casa"] <= 500).sum()), int(((d["casa"] <= 100) & (d["ESTADO_INSTALACION_2026"] == "ABANDONADO")).sum()), int(d["limite"].sum()), int(escuelas.get(c, 0))],
            "h": int(residentes.get(c, 0)), "m": {},
        }
        for nombre, cual in (("rel", ~mue["sed"]), ("sed", mue["sed"])):
            t = mue[(mue["cut"] == c) & cual]
            if len(t):
                fila["m"][nombre] = {"k": len(t), **{k: medidas(t[col], GUIA[k]) for k, col in METALES.items()}}
        salida.append(fila)

    def nacional(cual: pd.Series) -> dict:
        t = mue[cual]
        return {"k": len(t), "com": int(t["cut"].nunique()), "piso": int((t["CON_AS"] <= 10).sum()), **{k: medidas(t[col], GUIA[k]) for k, col in METALES.items()}}

    datos = {
        "catastro": "Catastro 2026", "corte": "2026-12-26", "distancias": DISTANCIAS, "guia": GUIA, "total": total, "vigentes": len(dep),
        "suma": [[int(round(cerca[r][k].sum())) for k in "abm"] for r in DISTANCIAS],
        "abandonados": [[int(round(cerca_ab[r][k].sum())) for k in "abm"] for r in DISTANCIAS],
        "cerca": [int((dep["casa"] <= 100).sum()), int((dep["casa"] <= 500).sum()), int(((dep["casa"] <= 100) & (dep["ESTADO_INSTALACION_2026"] == "ABANDONADO")).sum()), int(dep["limite"].sum()), len(esc), int((dep["guia"] <= 2000).sum())],
        "regiones": {n: [[int(round(cerca[r].loc[cerca[r].index // 1000 == k, q].sum())) for q in "abm"] for r in DISTANCIAS] for k, n in REGIONES.items()},
        "nac": {"rel": nacional(~mue["sed"]), "sed": nacional(mue["sed"])}, "comunas": salida,
    }
    (AQUI / "datos.json").write_text(json.dumps(datos, ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")
    formas = {"type": "FeatureCollection", "features": [{"type": "Feature", "id": c, "properties": {"c": c}, "geometry": json.loads(shapely.to_geojson(shapely.set_precision(simple.geometry[c], 0.001)))} for c in cuts]}
    crudo = re.sub(r"(-?\d+\.\d{3})\d+", r"\1", json.dumps(formas, separators=(",", ":")))
    (AQUI / "formas.js").write_text(f"const FORMAS={crudo};\n", encoding="utf-8", newline="\n")
    print(len(salida), "comunas,", len(mue), "muestras,", len(dep), "depósitos", datos["suma"], datos["abandonados"])


if __name__ == "__main__":
    main(Path(sys.argv[1]))
