"""Cruza el plan regulador de Copiapó, Andacollo e Illapel con los relaves y la gente.

Uso: python planes.py entradas
Escribe planes.js: cifras por ciudad y manzanas del censo con la regla de su suelo.
La regla de cada zona se asignó a mano, leyendo la ordenanza. No sale ningún depósito con su nombre, su dueño ni su ubicación.
"""

import json
import sys
from pathlib import Path

import geopandas as gpd
import numpy as np
import pandas as pd
import shapely

from datos import AQUI, FUERA, GUIA, METALES, METRICO, callar, censo

# c: se pueden construir casas. s: solo la vivienda de quien cuida o es dueño. n: no se permiten casas. x: no se puede construir.
REGLAS = {
    3101: ("Copiapó", "atacama", {"c": "Z-A Z-A1 Z-A2 Z-A3 Z-A4 Z-B Z-B1 Z-C Z-C1 Z-C2 Z-C3", "s": "Z-D Z-E", "n": "Z-E1 Z-F", "x": ""}),
    4103: ("Andacollo", "coquimbo", {"c": "ZU-1 ZU-2 ZU-3 ZE-1 ZE-2 ZE-3", "s": "ZE-4", "n": "ZR-4 ZR-5", "x": "ZR-1 ZR-2 ZR-3"}),
    4201: ("Illapel", "coquimbo", {"c": "ZU1 ZU2 ZU3 ZU4 ZU5 ZE1 ZE2 ZE4", "s": "ZE6 ZE7 ZE8 ZE9A", "n": "ZE3 ZE5 ZE9", "x": "ZR1 ZR1A ZR2 ZR3 ZR4 ZR5 ZR6"}),
}
ORDEN = "xnsc"  # Donde dos zonas se pisan en la capa, vale la más estricta


def valida(g: gpd.GeoDataFrame) -> gpd.GeoDataFrame:
    g = g.to_crs(METRICO)
    g = g.set_geometry(shapely.make_valid(g.geometry.values), crs=METRICO)
    return g


def cargar(entradas: Path) -> dict:
    """Las cinco capas que usa el cruce."""
    s = entradas / "bruto" / "sernageomin"
    dep = valida(gpd.read_file(s / "relaves-2026" / "relaves-2026.geojson"))
    mue = gpd.read_file(s / "relaves-2026-geoquimica-capa-2" / "geoquimica-capa-2.geojson").to_crs(METRICO)
    mue = mue[mue[list(METALES.values())].notna().any(axis=1) & ~mue["ORIGEN"].str.upper().str.startswith("SEDIMENTO")]
    zonas = gpd.read_file(entradas / "vectorial" / "capas" / "ipt_zonificacion_detalle.gpkg", where="COM IN ('Copiapó','Andacollo','Illapel')")
    esc = gpd.read_file(entradas / "bruto" / "ide-chile" / "instalaciones-wfs" / "establecimientos_educacion_escolar.geojson").to_crs(METRICO)
    lim = {r: valida(gpd.read_file(entradas / "bruto" / "minvu" / f"ipt-{r}" / "limites_urbanos_prc.geojson")) for r in ("atacama", "coquimbo")}
    c = censo(entradas / "bruto" / "ine-censo2024")
    return {"dep": dep[~dep["ESTADO_INSTALACION_2026"].isin(FUERA)].reset_index(drop=True), "mue": mue, "zonas": valida(zonas), "esc": esc, "lim": lim, "censo": c[c["urbano"] & (c["n"] > 0) & c["cut"].isin(REGLAS)]}


def zonificar(zonas: gpd.GeoDataFrame, cut: int) -> tuple[dict, gpd.GeoDataFrame]:
    """Una geometría por regla, sin pisarse."""
    nombre, _, reglas = REGLAS[cut]
    z = zonas[(zonas["COM"] == nombre) & zonas.geom_type.str.contains("Polygon")].copy()
    z["zona"] = z["ZONA"].str.replace(" ", "")
    tabla = {k: r for r, v in reglas.items() for k in v.split()}
    z["regla"] = z["zona"].map(tabla)
    if z["regla"].isna().any():
        raise SystemExit(f"{nombre}: zona sin regla {sorted(z.loc[z['regla'].isna(), 'zona'].astype(str).unique())}")
    usado, salida = shapely.Point(), {}
    for r in ORDEN:
        g = shapely.union_all(z.loc[z["regla"] == r].geometry.values)
        salida[r] = shapely.difference(g, usado)
        usado = shapely.union(usado, g)
    return salida, z


def ha(g: shapely.Geometry) -> float:
    return round(float(shapely.area(g)) / 1e4, 1)


def main(entradas: Path) -> None:
    k = cargar(entradas)
    planes, manzanas = {}, []
    for cut, (nombre, region, _) in REGLAS.items():
        reglas, zonas = zonificar(k["zonas"], cut)
        ciudad = shapely.union_all(list(reglas.values()))
        lim = k["lim"][region]
        limite = shapely.union_all(lim[lim["COM"] == nombre].geometry.values)
        dentro = k["dep"][shapely.intersects(k["dep"].geometry.values, limite)]
        cerca = shapely.union_all(k["dep"][shapely.dwithin(k["dep"].geometry.values, ciudad, 600)].geometry.values)
        suelo = shapely.union_all(dentro.geometry.values)
        fila = {
            "dep": len(dentro), "ab": int((dentro["ESTADO_INSTALACION_2026"] == "ABANDONADO").sum()),
            "rel": {r: ha(shapely.intersection(suelo, reglas[r])) for r in "csnx"},
            "casas": [ha(reglas["c"])] + [ha(shapely.difference(shapely.intersection(reglas["c"], cerca.buffer(d, quad_segs=16)), cerca)) for d in (100, 500)],
            "colegios": int((k["esc"].within(ciudad) & shapely.dwithin(k["esc"].geometry.values, cerca, 500)).sum()),
        }
        if nombre == "Andacollo":
            z2 = shapely.union_all(zonas.loc[zonas["zona"] == "ZR-2"].geometry.values)
            fila["zr2"] = [ha(z2), ha(shapely.intersection(z2, suelo))]
        q = k["censo"][(k["censo"]["cut"] == cut)]
        q = q[shapely.intersects(q.geometry.values, ciudad)]
        total = q.geometry.area.to_numpy()
        zona100 = cerca.buffer(100, quad_segs=16)

        def gente(zona: shapely.Geometry) -> list[int]:
            f = shapely.area(shapely.intersection(q.geometry.values, zona)) / total
            n = q["n"].to_numpy()
            return [callar(n[f > 0.99].sum()), callar((n * f).sum()), callar(n[f > 0.001].sum())]

        fila["gente"] = {r: gente(shapely.intersection(reglas[r], zona100)) for r in "csnx"}
        fila["todos"] = gente(shapely.intersection(ciudad, zona100))
        m = k["mue"][shapely.dwithin(k["mue"].geometry.values, suelo, 30)]
        fila["mue"] = {"k": len(m), **{x: int((m[col] > GUIA[x]).sum()) for x, col in METALES.items()}}
        planes[cut] = fila
        partes = np.stack([shapely.area(shapely.intersection(q.geometry.values, reglas[r])) for r in "csnx"])
        for g, i, tapa in zip(shapely.simplify(q.geometry.values, 3), partes.argmax(axis=0), partes.sum(axis=0) / total):
            if tapa >= 0.5:
                manzanas.append((cut, "csnx"[i], g))
        print(nombre, json.dumps(fila, ensure_ascii=False))
    g = gpd.GeoDataFrame(pd.DataFrame([(a, b) for a, b, _ in manzanas], columns=["c", "z"]), geometry=[x for *_, x in manzanas], crs=METRICO).to_crs(4326)
    fc = {"type": "FeatureCollection", "features": [{"type": "Feature", "properties": {"c": int(a), "z": b}, "geometry": json.loads(shapely.to_geojson(shapely.set_precision(x, 1e-5)))} for a, b, x in zip(g["c"], g["z"], g.geometry)]}
    fc = json.loads(json.dumps(fc), parse_float=lambda s: round(float(s), 5))
    texto = "const PLANES=" + json.dumps(planes, separators=(",", ":")) + ";\nconst MANZANAS=" + json.dumps(fc, separators=(",", ":")) + ";\n"
    (AQUI / "planes.js").write_text(texto, encoding="utf-8", newline="\n")
    print(len(manzanas), "manzanas,", len(texto) // 1024, "kB")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
