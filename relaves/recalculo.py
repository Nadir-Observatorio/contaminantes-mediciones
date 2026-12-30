"""Rehace las cifras por otro camino y las compara con datos.json.

Uso: python recalculo.py entradas
Metales y depósitos: lectura directa del GeoJSON, sin pandas ni numpy.
Personas: puntos repartidos dentro de cada manzana o entidad y su distancia al depósito más cercano, en otra proyección y sin dibujar zonas.
"""

import json
import sys
from collections import Counter, defaultdict
from pathlib import Path

import geopandas as gpd
import numpy as np
import shapely

from datos import AQUI, DISTANCIAS, FUERA, GUIA, METALES, METRICO, REGIONES, censo, limites, plano, red


def pct(v: list[float], p: float) -> float:
    o = sorted(v)
    k = (len(o) - 1) * p
    i = int(k)
    return o[i] if i + 1 >= len(o) else o[i] + (o[i + 1] - o[i]) * (k - i)


def main(entradas: Path) -> int:
    datos = json.loads((AQUI / "datos.json").read_text(encoding="utf-8"))
    raiz = entradas / "bruto" / "sernageomin"
    fallas = 0

    dep = [f for f in json.loads((raiz / "relaves-2026/relaves-2026.geojson").read_text(encoding="utf-8"))["features"]]
    estados = defaultdict(Counter)
    for f in dep:
        estados[int(f["properties"]["CUT_COM"])][f["properties"]["ESTADO_INSTALACION_2026"]] += 1
    for c in datos["comunas"]:
        e = estados[c["c"]]
        fallas += c["e"] != [e[k] for k in ("ACTIVO", "INACTIVO", "ABANDONADO", "EN REVISION")]
    fallas += datos["total"] != len(dep) or datos["vigentes"] != sum(sum(c["e"]) for c in datos["comunas"])
    print("Depósitos", len(dep), datos["vigentes"], "fallas", fallas)

    grupos = defaultdict(list)
    for f in json.loads((raiz / "relaves-2026-geoquimica-capa-2/geoquimica-capa-2.geojson").read_text(encoding="utf-8"))["features"]:
        p = f["properties"]
        if any(p[k] is not None for k in METALES.values()):
            tipo = "sed" if p["ORIGEN"].strip().upper().startswith("SEDIMENTO") else "rel"
            grupos[(plano(p["COMUNA"]), tipo)].append(p)
            grupos[("", tipo)].append(p)
    vistas = 0
    for nombre, m in [("", datos["nac"])] + [(plano(c["n"]), c["m"]) for c in datos["comunas"]]:
        for tipo in ("rel", "sed"):
            g = grupos.get((nombre, tipo), [])
            if not g:
                fallas += tipo in m
                continue
            fallas += m[tipo]["k"] != len(g)
            for k, col in METALES.items():
                v = [q[col] for q in g if q[col] is not None]
                fallas += len(v) != len(g)
                nuevo = [red(pct(v, q)) for q in (0.5, 0.1, 0.9)] + [sum(x > GUIA[k] for x in v)]
                vistas += 4
                if any(abs(a - b) > 0.006 * max(abs(a), 1e-9) for a, b in zip(nuevo, m[tipo][k])):
                    fallas += 1
                    print("Distinto", nombre, tipo, k, nuevo, m[tipo][k])
    print("Metales", vistas, "cifras, fallas", fallas)

    plano_local = "+proj=laea +lat_0=-31 +lon_0=-70.7 +units=m +datum=WGS84"
    d = gpd.read_file(raiz / "relaves-2026/relaves-2026.geojson")
    d = d[~d["ESTADO_INSTALACION_2026"].isin(FUERA)].to_crs(plano_local)
    arbol = shapely.STRtree(shapely.make_valid(d.geometry.values))
    c = censo(entradas / "bruto/ine-censo2024").to_crs(plano_local)
    azar = np.random.default_rng(7)
    cerca = np.unique(arbol.query(c.geometry.values, predicate="dwithin", distance=2100)[0])
    esc = gpd.read_file(entradas / "bruto/ide-chile/instalaciones-wfs/establecimientos_educacion_escolar.geojson").to_crs(plano_local)
    gm = arbol.geometries
    casas = shapely.STRtree(c.geometry.values[(c["urbano"] & (c["n"] > 0)).to_numpy()])
    todas = shapely.STRtree(c.geometry.values[(c["n"] > 0).to_numpy()])
    da = np.array([casas.geometries[casas.query_nearest(g)[0]].distance(g) for g in gm])
    dt = np.array([todas.geometries[todas.query_nearest(g)[0]].distance(g) for g in gm])
    lim = limites(entradas)
    nuevo = [int((da <= 100).sum()), int((da <= 500).sum()), int(((da <= 100) & (d["ESTADO_INSTALACION_2026"] == "ABANDONADO").to_numpy()).sum())]
    colegios = sum(arbol.query_nearest(p, return_distance=True, all_matches=False)[1][0] <= 500 for p in esc.geometry.values)
    limite_local = gpd.GeoSeries([lim], crs=METRICO).segmentize(200).to_crs(plano_local).make_valid().iloc[0]
    tocan = sum(limite_local.distance(g) == 0 for g in gm)
    print("Cerca  visor", datos["cerca"], " recálculo", [*nuevo, tocan, colegios, int((dt <= 2000).sum())])
    fallas += any(abs(a - b) > 1 for a, b in zip(datos["cerca"], [*nuevo, tocan, colegios, int((dt <= 2000).sum())]))
    c = c.iloc[cerca]
    suma = np.zeros((3, 3))
    por = {r: defaultdict(lambda: np.zeros(3)) for r in DISTANCIAS}
    for geo, n, cut in zip(c.geometry.values, c["n"], c["cut"]):
        if not n:
            continue
        x0, y0, x1, y1 = geo.bounds
        meta = 600 if (x1 - x0) * (y1 - y0) < 1e6 else 4000
        pts = []
        while sum(map(len, pts)) < meta:
            p = shapely.points(azar.uniform(x0, x1, meta), azar.uniform(y0, y1, meta))
            pts.append(p[shapely.contains_properly(geo, p)])
            if len(pts) > 200:
                break
        q = np.concatenate(pts)
        borde = shapely.points(shapely.get_coordinates(geo))
        _, dist = arbol.query_nearest(q, return_distance=True, all_matches=False)
        _, db = arbol.query_nearest(borde, return_distance=True, all_matches=False)
        toca = arbol.query_nearest(geo, return_distance=True, all_matches=False)[1][0]
        for i, r in enumerate(DISTANCIAS):
            f = float((dist < r).mean())
            v = np.array([n if f > 0.99 and (db < r * 1.02).all() else 0, n * f, n if toca < r else 0])
            suma[i] += v
            por[r][cut] += v
    for i, r in enumerate(DISTANCIAS):
        print(r, "m  visor", datos["suma"][i], " recálculo", suma[i].round().astype(int).tolist(), " diferencia %", ((suma[i] / datos["suma"][i] - 1) * 100).round(2).tolist())
        peor = max(((abs(por[r][q["c"]][1] - q["v"][i][1]), q["n"], round(por[r][q["c"]][1]), q["v"][i][1]) for q in datos["comunas"] if q["v"][i][1]))
        print("    mayor diferencia en una comuna", peor)
        for k, n in REGIONES.items():
            nuevo = sum((v for c, v in por[r].items() if c // 1000 == k), np.zeros(3))
            fallas += bool((np.abs(nuevo - datos["regiones"][n][i]) > 60 + 0.03 * nuevo).any())
        fallas += bool((np.abs(suma[i] / datos["suma"][i] - 1) > 0.02).any())
    print("Fallas en total", fallas)
    return fallas


if __name__ == "__main__":
    sys.exit(bool(main(Path(sys.argv[1]))))
