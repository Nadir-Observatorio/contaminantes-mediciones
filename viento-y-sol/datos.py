"""Prepara los datos del visor de viento y sol.

Uso: python datos.py entradas/
En la carpeta van reporte_centrales.xlsx, aerogeneradores.json y paneles.json (OpenStreetMap), censo.pkl
(manzanas y entidades rurales 2024), suelos/*.geojson (capacidad de uso) y Sancionatorios.csv.
Escribe datos.json.
"""

from __future__ import annotations

import json
import re
import sys
import unicodedata
from pathlib import Path

import geopandas as gpd
import numpy as np
import pandas as pd
import pyogrio
import shapely
from pyproj import Transformer
from sklearn.cluster import DBSCAN

AQUI = Path(__file__).resolve().parent
M = 32719
DISTANCIAS = (500, 1000, 2000)
COLUMNAS = {1: "n", 6: "tipo", 10: "uni", 12: "mw", 16: "f", 24: "reg", 26: "com", 34: "x", 35: "y", 36: "h"}
# Conjuntos que no están en la lista del Coordinador o cuyo punto oficial está corrido. Punto cercano y nombre
SIN_LISTA = [((-72.104, -45.526), "Alto Baguales", "Coyhaique"), ((-71.968, -45.025), "Al norte de Coyhaique", "Coyhaique"), ((-71.658, -30.815), "Talinay Poniente", "Ovalle"), ((-72.577, -37.421), "San Matías", "Los Ángeles"), ((-72.939, -39.968), "Caman, sector oriente", "Paillaco"), ((-73.018, -39.973), "Caman, sector poniente", "Valdivia"), ((-72.140, -36.961), "Pemuco", "Pemuco")]
ARREGLOS = {"El Arrayan": "El Arrayán", "Mesamavida": "Mesamávida", "El Maiten": "El Maitén", "San Matias": "San Matías", "Tolpan Sur": "Tolpán Sur", "Vientos Patagonicos": "Vientos Patagónicos"}
GRUPO = {"I": 0, "II": 0, "III": 0, "IV": 1, "V": 2, "VI": 2, "VII": 2, "VIII": 2, "N.C.": 3}
CORTAS = {"Aysén del General Carlos Ibáñez del Campo": "Aysén", "Libertador General Bernardo O'Higgins": "O'Higgins", "Metropolitana de Santiago": "Metropolitana", "Magallanes y de la Antártica Chilena": "Magallanes"}
CHICAS = {"de", "del", "la", "las", "los", "el", "y", "en"}


def cifra(v: object) -> float:
    s = re.sub(r"[^\d.,]", "", str(v)).replace(",", ".")
    return float(s.replace(".", "") if s.count(".") > 1 else s or "nan")


def punto(x: object, y: object, huso: object) -> tuple[float, float]:
    """Lee el UTM del reporte, con sus formatos variados, y lo lleva a grados."""
    e, n, z = cifra(x), cifra(y), re.sub(r"\D", "", str(huso))[:2] or "19"
    if e > n:
        e, n = n, e
    while 0 < e < 1000:
        e *= 1000
    while 0 < n < 100000:
        n *= 1000
    while e > 1e6:
        e /= 10
    while n > 1e7:
        n /= 10
    if not (e > 0 and n > 0):
        return np.nan, np.nan
    lon, lat = Transformer.from_crs(f"EPSG:327{z}", "EPSG:4326", always_xy=True).transform(e, n)
    return (lon, lat) if -76 < lon < -66 and -56 < lat < -17 else (np.nan, np.nan)


def nombre(s: str) -> str:
    s = re.sub(r"^(PMGD |PMG )?(PE|PFV|PSF|FV|PS)\b\.?\s*|\(SM\)|^PMGD ", "", re.sub(r"\s+", " ", s).strip()).strip()
    p = [w if re.fullmatch(r"[IVX]+", w) else w.capitalize() for w in s.split(" ")]
    s = " ".join(w.lower() if i and w.lower() in CHICAS else w for i, w in enumerate(p))
    return ARREGLOS.get(s, s)


def centrales(archivo: Path, regiones: gpd.GeoDataFrame) -> gpd.GeoDataFrame:
    d = pd.read_excel(archivo, header=None)
    fila = next(i for i in range(20) if "Tipo Central" in set(d.iloc[i].astype(str)))
    d = d.iloc[fila + 1 :, list(COLUMNAS)].set_axis(list(COLUMNAS.values()), axis=1)
    d = d[d.tipo.isin(["Eólicas", "Solares"])].reset_index(drop=True)
    d["a"] = pd.to_datetime(d.f.astype(str).str[:10], format="%d-%m-%Y", errors="coerce").dt.year
    d["mw"] = pd.to_numeric(d.mw, errors="coerce").round(2)
    declarada = {q.n: q.geometry for q in regiones.itertuples()}
    xy = []
    # Vale el primer huso que deja la central en Chile y cerca de la región que declara
    for r in d.itertuples():
        for huso in (r.h, "19", "18"):
            p = punto(r.x, r.y, huso)
            if np.isnan(p[0]):
                continue
            m = gpd.GeoSeries(gpd.points_from_xy([p[0]], [p[1]]), crs=4326).to_crs(M).iloc[0]
            if regiones.distance(m).min() < 1000 and declarada[str(r.reg).strip()].distance(m) < 60000:
                break
            p = (np.nan, np.nan)
        xy.append(p)
    return gpd.GeoDataFrame(d, geometry=gpd.points_from_xy(*zip(*xy, strict=True)), crs=4326)


def coordenadas(g: gpd.GeoSeries, tol: float, dec: int = 5) -> list[dict]:
    return [json.loads(shapely.to_geojson(shapely.set_precision(x, 10**-dec))) for x in g.simplify(tol).to_crs(4326)]


def principal(e: Path) -> None:
    texto = (AQUI / "base.js").read_text(encoding="utf-8")
    base = json.loads(texto[texto.index("{") : texto.rindex("}") + 1])
    regiones = gpd.GeoDataFrame.from_features(base["regiones"], crs=4326).to_crs(M)
    regiones["r"] = regiones.n.replace(CORTAS)

    def region(g: gpd.GeoSeries) -> list[str]:
        j = gpd.sjoin_nearest(gpd.GeoDataFrame(geometry=g), regiones[["r", "geometry"]])
        return list(j[~j.index.duplicated()].r)

    c = centrales(e / "reporte_centrales.xlsx", regiones).to_crs(M)
    sin_lugar = int(c.geometry.is_empty.sum() + c.geometry.x.isna().sum())
    c["ok"] = c.geometry.x.notna() & ~c.geometry.is_empty

    # Aerogeneradores reunidos en conjuntos separados por menos de 3 km
    t = json.loads((e / "aerogeneradores.json").read_text(encoding="utf-8"))
    t = gpd.GeoDataFrame(geometry=gpd.points_from_xy([q[1] for q in t], [q[2] for q in t]), crs=4326).to_crs(M)
    t["k"] = DBSCAN(eps=3000, min_samples=1).fit(np.c_[t.geometry.x, t.geometry.y]).labels_
    total = len(t)
    t = t[t.groupby("k").k.transform("size") >= 3]
    uniones = t.groupby("k").geometry.apply(lambda g: g.union_all())
    eol = c[(c.tipo == "Eólicas") & c.ok].copy()
    eol["k"] = [uniones.index[int(np.argmin([u.distance(p) for u in uniones]))] for p in eol.geometry]
    eol["d"] = [uniones[k].distance(p) for k, p in zip(eol.k, eol.geometry, strict=True)]
    extras = {}
    for (x, y), n, com in SIN_LISTA:
        p = gpd.GeoSeries(gpd.points_from_xy([x], [y]), crs=4326).to_crs(M).iloc[0]
        extras[uniones.index[int(np.argmin([u.distance(p) for u in uniones]))]] = (n, com)

    censo = pd.read_pickle(e / "censo.pkl")
    cerca = gpd.GeoSeries([shapely.union_all(t.geometry.buffer(2500).values)], crs=M).to_crs(4326).iloc[0]
    censo = censo[shapely.intersects(cerca, censo.geometry.values)].to_crs(M)
    censo["geometry"] = shapely.make_valid(censo.geometry.values)
    censo["p"] = pd.to_numeric(censo.n_per, errors="coerce").fillna(0)

    def vecinos(zona: shapely.Geometry) -> list[int]:
        q = censo.iloc[censo.sindex.query(zona, predicate="intersects")]
        f = shapely.area(shapely.intersection(q.geometry.values, zona)) / q.geometry.area.values
        return [int(q.p[f > 0.99].sum()), round(float((q.p * f).sum())), int(q.p.sum())]

    sma = pd.read_csv(e / "Sancionatorios.csv", sep=";", dtype=str, encoding="cp1252")
    sma["lon"], sma["lat"] = (pd.to_numeric(sma[k].str.replace(",", "."), errors="coerce") for k in ("Longitud", "Latitud"))
    sma = gpd.GeoDataFrame(sma, geometry=gpd.points_from_xy(sma.lon, sma.lat), crs=4326).to_crs(M)
    llano = sma.Nombre.map(lambda s: "".join(q for q in unicodedata.normalize("NFD", str(s).upper()) if unicodedata.category(q) != "Mn"))
    viento, sol = sma[llano.str.contains("EOLIC")], sma[llano.str.contains("SOLAR|FOTOV|PFV") & ~llano.str.contains("EOLIC")]

    def proceso(r: pd.Series) -> list[str]:
        return [r.Expediente, r.FechaInicio, r.ProcesoSancionEstado, r.LinkSNIFA]

    eol["nombre"] = eol.n.map(nombre)
    eol["com"] = eol.com.astype(str).str.strip().replace("Los Angeles", "Los Ángeles")
    eol.loc[eol.nombre == "La Estrella", "com"] = "La Estrella"
    # San Matías declara la coordenada de Campo Lindo, y Talinay Poniente una muy cercana a Talinay Oriente
    for n in ("San Matías", "Talinay Poniente"):
        eol.loc[eol.nombre == n, "k"] = next(k for k, q in extras.items() if q[0] == n)
    parques, anillos = [], []
    zonas = {R: [] for R in DISTANCIAS}
    for k, u in uniones.items():
        g = t[t.k == k]
        z = [shapely.union_all(g.geometry.buffer(R, quad_segs=12).values) for R in DISTANCIAS]
        for R, a in zip(DISTANCIAS, z, strict=True):
            zonas[R].append(a)
        p = eol[eol.k == k].sort_values("a")
        m = [[r.nombre, None if pd.isna(r.mw) else r.mw, int(r.a), r.com] for r in p.itertuples()]
        pr = [proceso(r) for _, r in viento.iterrows() if r.geometry is not None and u.distance(r.geometry) < 4000]
        centro = gpd.GeoSeries([u.centroid], crs=M).to_crs(4326).iloc[0]
        parques.append({"x": round(centro.x, 4), "y": round(centro.y, 4), "r": region(gpd.GeoSeries([u.centroid], crs=M))[0], "t": len(g), "m": m, "extra": None if m else extras.get(k), "v": [vecinos(a) for a in z], "s": pr, "g": [[round(q.x, 5), round(q.y, 5)] for q in g.to_crs(4326).geometry]})
        anillos.append(coordenadas(gpd.GeoSeries(z, crs=M), 15))
    orden = sorted(range(len(parques)), key=lambda i: -parques[i]["y"])
    parques, anillos = [parques[i] for i in orden], [anillos[i] for i in orden]
    suma = [vecinos(shapely.union_all(np.array(zonas[R]))) for R in DISTANCIAS]

    # Superficie con paneles y clase de suelo
    o = json.loads((e / "paneles.json").read_text(encoding="utf-8"))
    o = [q for q in o if q[3].get("plant:source") == "solar" or (q[3].get("generator:source") == "solar" and q[3].get("plant:source") != "wind")]
    g = gpd.GeoSeries([shapely.make_valid(shapely.from_wkb(q[2])) for q in o], crs=4326).to_crs(M)
    s = gpd.GeoDataFrame(geometry=[q for q in shapely.get_parts(shapely.union_all(g.values, grid_size=0.1)) if q.geom_type == "Polygon" and q.area > 1e4], crs=M)
    s["ha"] = s.area / 1e4
    s["r"] = region(s.representative_point())
    s["i"] = range(len(s))
    suelo = np.zeros((len(s), 5))
    w = s.to_crs(4326)
    for f in sorted((e / "suelos").glob("*.geojson")):
        d = pyogrio.read_dataframe(f, columns=["textcaus"])
        d["geometry"] = shapely.make_valid(d.geometry.values)
        d = d.iloc[np.unique(d.sindex.query(w.geometry.values, predicate="intersects")[1])].to_crs(M)
        x = gpd.overlay(s[["i", "geometry"]], d, keep_geom_type=True)
        for i, q, ha in zip(x.i, x.textcaus, x.area / 1e4, strict=True):
            suelo[i, GRUPO[q]] += ha
    exceso = suelo.sum(1) / s.ha.values
    suelo = np.where(exceso[:, None] > 1, suelo / np.maximum(exceso, 1)[:, None], suelo)
    suelo[:, 4] = np.maximum(0, s.ha.values - suelo.sum(1))
    fv = c[c.tipo == "Solares"].copy()
    fv["r"] = "Sin ubicar"
    fv.loc[fv.ok, "r"] = region(fv[fv.ok].geometry)
    # Cada proceso va a la central más cercana, si está a menos de 1,5 km
    del_sol: dict[int, list[list[str]]] = {}
    for _, z in sol.iterrows():
        d = fv[fv.ok].distance(z.geometry)
        if d.min() < 1500:
            del_sol.setdefault(int(d.idxmin()), []).append(proceso(z))
    lista = []
    for r in fv.itertuples():
        q = {"n": nombre(r.n), "mw": r.mw, "a": None if pd.isna(r.a) else int(r.a), "c": str(r.com).strip(), "r": r.r if r.ok else CORTAS.get(str(r.reg).strip(), str(r.reg).strip())}
        if r.ok:
            p = gpd.GeoSeries([r.geometry], crs=M).to_crs(4326).iloc[0]
            j = [int(i) for i in s.sindex.query(r.geometry.buffer(500), predicate="intersects")]
            pr = del_sol.get(r.Index)
            q |= {"x": round(p.x, 4), "y": round(p.y, 4), "p": j} | ({"s": pr} if pr else {})
        lista.append(q)
    lista.sort(key=lambda q: -(q.get("y") or -99))
    print("procesos cerca de parques", sum(len(p["s"]) for p in parques), "de", len(viento), "y de solares", len({z[0] for q in lista for z in q.get("s", [])}), "de", len(sol))
    datos = {
        "corte": "2026-12-05", "turbinas": total, "sueltas": total - len(t), "sin_lugar": sin_lugar, "distancias": DISTANCIAS, "suma": suma,
        "procesos": [len(viento), len(sol)], "parques": parques, "solares": lista,
        "paneles": [{"ha": round(h, 1), "r": r, "s": [round(float(v), 1) for v in q]} for h, r, q in zip(s.ha, s.r, suelo, strict=True)],
    }
    (AQUI / "datos.json").write_text(json.dumps(datos, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    formas = {"paneles": coordenadas(s.geometry, 6), "anillos": anillos}
    (AQUI / "formas.js").write_text("const FORMAS=" + json.dumps(formas, separators=(",", ":")) + ";\n", encoding="utf-8", newline="\n")
    print(len(parques), "conjuntos,", len(t), "aerogeneradores,", len(lista), "solares,", len(s), "paños,", round(s.ha.sum()), "ha", sin_lugar, "sin ubicar", suma, [q["n"] for q in lista if "x" not in q])


if __name__ == "__main__":
    principal(Path(sys.argv[1]))
