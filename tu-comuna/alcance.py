"""Calcula hasta quién alcanza cada medición y guarda alcance.js.

Uso: python alcance.py <carpeta de los mapas> <censo por manzana.gpkg> <límites comunales.gpkg> <red de drenaje.gpkg> <sitios_rsd.xlsx>

El límite de la comuna no cuenta. Una medición vale igual a los dos lados. Lo que manda es la distancia, y es distinta
para cada riesgo. Aire, 2 y 4 kilómetros. Basura, 2. Ríos, 2 kilómetros desde el tramo que sigue aguas abajo del punto.
Ruido, 500 metros. Pozos, el pozo mismo, así que aquí solo se cuentan los que están a 2 kilómetros.
"""

import json
import re
import sys
from collections import Counter
from pathlib import Path

import geopandas as gpd
import numpy as np
import pandas as pd
import pyogrio
import shapely
from scipy.spatial import cKDTree

from cauces import UTM, a_grados, seguir
from datos import Comunas

AQUI = Path(__file__).resolve().parent
RADIO = 6371.0088
CELDA = 0.005  # grados, cerca de medio kilómetro
MINIMO = 50  # una celda con menos personas no se dibuja


def leer(p: Path) -> dict:
    t = p.read_text(encoding="utf-8")
    return json.JSONDecoder().raw_decode(t[t.index("{"):])[0]


def xyz(a) -> np.ndarray:
    a = np.radians(np.asarray(a, float))
    c = np.cos(a[:, 1])
    return RADIO * np.c_[c * np.cos(a[:, 0]), c * np.sin(a[:, 0]), np.sin(a[:, 1])]


def deltas(v: list[int]) -> list[int]:
    return [v[0], *(b - a for a, b in zip(v, v[1:]))] if v else []


def contorno(g, metros: float) -> list[list[int]]:
    """Cada borde como diferencias en diezmilésimas de grado, x e y intercaladas."""
    sale = []
    partes = sorted(getattr(g.simplify(metros), "geoms", [g.simplify(metros)]), key=lambda q: -q.area)
    for p in [q for q in partes if not q.is_empty and q.area > max(1e6, partes[0].area / 400)][:12]:
        xy = np.round(shapely.get_coordinates(gpd.GeoSeries([p.exterior], crs=UTM).to_crs(4326).iloc[0]) * 1e4).astype(int)
        sale.append([int(v) for q in zip(deltas(xy[:, 0].tolist()), deltas(xy[:, 1].tolist())) for v in q])
    return sale


def sitios(ruta: Path, comuna: list[int], cod: list[str]) -> list[tuple[float, float]]:
    """Los sitios de basura del catastro, en el mismo orden que base.py. Sus coordenadas no se publican."""
    b = pd.read_excel(ruta, sheet_name="Sitios activos").dropna(subset=["NOMBRE DEL SITIO"])
    b = b[b["Clasificación"].isin(["Vertedero", "Relleno Sanitario", "Basural", "Relleno Manual"])]
    if [cod.index(str(int(c)).zfill(5)) for c in b.COD_COM] != comuna:
        raise ValueError("El catastro no calza con los sitios de datos.js")
    return [tuple(sorted((float(a), float(o)))) for a, o in zip(b.NORTE, b.ESTE)]


def main() -> int:
    if len(sys.argv) != 6:
        print(__doc__)
        return 2
    raiz, censo, limites, drenaje, rsd = map(Path, sys.argv[1:])
    d, rios = leer(AQUI / "datos.js"), leer(raiz / "rios" / "datos.js")
    cod = [o["c"] for o in d["comunas"]]

    g = pyogrio.read_dataframe(censo, columns=["CUT", "n_per"])
    g = g[g.n_per.fillna(0) > 0]
    p = g.geometry.representative_point()
    gente = np.c_[p.x, p.y]
    w, cut = g.n_per.to_numpy(float), g.CUT.astype(int).astype(str).str.zfill(5).to_numpy()
    arbol = cKDTree(xyz(gente))
    de = {c: np.flatnonzero(cut == c) for c in cod}
    hab = {c: float(w[k].sum()) for c, k in de.items()}

    def dentro(puntos: list, km: float) -> list[np.ndarray]:
        return [np.array(q, int) for q in arbol.query_ball_point(xyz(puntos), km)]

    def parte(c: str, m: np.ndarray) -> float:
        return round(100 * float(w[de[c]][m[de[c]]].sum()) / hab[c], 1)

    def marca(grupos: list[np.ndarray]) -> np.ndarray:
        m = np.zeros(len(w), bool)
        for q in grupos:
            m[q] = True
        return m

    def por_punto(grupos: list[np.ndarray]) -> dict[str, list]:
        """Para cada comuna, los puntos que alcanzan a su gente y a qué parte."""
        s: dict[str, list] = {c: [] for c in cod}
        for i, q in enumerate(grupos):
            suma: Counter = Counter()
            for c, v in zip(cut[q], w[q]):
                suma[c] += v
            for c, v in suma.items():
                if c in s:
                    s[c].append([i, round(100 * v / hab[c], 1)])
        return {c: sorted((q for q in v if q[1] > 0), key=lambda z: -z[1]) for c, v in s.items()}

    fina = [i for i, s in enumerate(d["aire"]) if any(q[0] >= 2024 for q in s["s"][0])]
    pf = [(d["aire"][i]["x"], d["aire"][i]["y"]) for i in fina]
    f2, f4 = dentro(pf, 2), dentro(pf, 4)
    m2, m4 = marca(f2), marca(f4)
    lugar = lambda t: [(q[1], q[2]) for q in d["puntos"][t]]
    ruido, pozos, basura = dentro(lugar("ruido"), 0.5), dentro(lugar("pozos"), 2), dentro(sitios(rsd, [q[6] for q in d["puntos"]["basura"]], cod), 2)

    medidos = [(i, q[0], re.search(r"estacion=([^&]+)", q[5])[1], q[1], q[2]) for i, q in enumerate(d["puntos"]["rios"])]
    cotas = [(e["n"], e["x"], e["y"], e["z"]) for e in rios["estaciones"] if e["t"] == 0 and e["z"]]
    cauces = seguir(drenaje, medidos, cotas)
    metros = gpd.GeoSeries(gpd.points_from_xy(*gente.T), crs=4326).to_crs(UTM)
    idx, rio, tramos = metros.sindex, [], []
    for q in cauces:
        linea = shapely.LineString(q.tramo) if len(q.tramo) > 1 else shapely.Point(q.x, q.y)
        rio.append(np.array(idx.query(linea, predicate="dwithin", distance=2000), int))
        s = a_grados(q)
        xy = np.round(shapely.get_coordinates(s) * 1e4).astype(int).tolist() if s is not None else []
        tramos.append([round(q.km, 1), q.fin, q.sigue, [v for z in zip(deltas([a for a, _ in xy]), deltas([b for _, b in xy])) for v in z]])

    x = {"aire": por_punto(f4), "cerca": por_punto(f2), "ruido": por_punto(ruido), "pozos": por_punto(pozos), "rios": por_punto(rio), "basura": por_punto(basura)}
    marcas = {"ruido": marca(ruido), "pozos": marca(pozos), "rios": marca(rio), "basura": marca(basura)}
    com, lim = [], Comunas(limites)
    borde = dict(zip((k.removeprefix("CL") for k in lim.cod), gpd.GeoSeries(lim.geo, crs=4326).to_crs(UTM)))
    for c in cod:
        k = de[c]
        o = k[np.argsort(gente[k, 0])], k[np.argsort(gente[k, 1])]
        corte = [np.interp([0.1, 0.9], w[q].cumsum() / hab[c], gente[q, e]) for e, q in enumerate(o)]
        com.append({"v": [round(float(v), 4) for v in (corte[0][0], corte[1][0], corte[0][1], corte[1][1])], "a": [parte(c, m2), parte(c, m4)],
                    "f": [[fina[i], next((r for j, r in x["cerca"][c] if j == i), 0), v] for i, v in x["aire"][c][:8]],
                    **{t: [parte(c, marcas[t]), x[t][c][: 60 if t == "pozos" else 12], len(x[t][c])] for t in marcas}, "l": contorno(borde[c], max(30.0, borde[c].area**0.5 / 220))})  # fmt: skip

    celda = Counter()
    for (a, b), v in zip(np.floor(gente / CELDA).astype(int).tolist(), w):
        celda[(b, a)] += v
    visible = sorted(q for q, v in celda.items() if v >= MINIMO)
    total = float(w.sum())
    pais = {"aire": [round(100 * float(w[m].sum()) / total, 1) for m in (m2, m4)], **{t: round(100 * float(w[m].sum()) / total, 1) for t, m in marcas.items()}, "gente": int(total), "celdas": round(float(100 * sum(celda[q] for q in visible) / total), 1)}
    sale = {"pais": pais, "celda": CELDA, "x": deltas([a for _, a in visible]), "y": deltas([b for b, _ in visible]), "p": [int(round(celda[q], -1)) for q in visible], "comunas": com, "tramos": tramos}
    (AQUI / "alcance.js").write_text(f"const ALCANCE={json.dumps(sale, ensure_ascii=False, separators=(',', ':'))};\n", encoding="utf-8", newline="\n")
    print(pais, "celdas", len(visible), "tramos", sum(bool(t[3]) for t in tramos))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
