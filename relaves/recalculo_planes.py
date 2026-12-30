"""Rehace las cifras de planes.js por otro camino.

Uso: python recalculo_planes.py entradas
Superficies: una malla de puntos y la distancia de cada uno al depósito más cercano, en otra proyección y sin dibujar zonas.
Personas: puntos al azar dentro de cada manzana.
"""

import json
import sys
from pathlib import Path

import geopandas as gpd
import numpy as np
import shapely

from datos import AQUI, GUIA, METALES
from planes import ORDEN, REGLAS, cargar

LOCAL = "+proj=laea +lat_0=-30 +lon_0=-70.8 +units=m +datum=WGS84"


def main(entradas: Path) -> int:
    texto = (AQUI / "planes.js").read_text(encoding="utf-8")
    planes = json.loads(texto.split(";\nconst MANZANAS=")[0].removeprefix("const PLANES="))
    k = {n: v.to_crs(LOCAL) for n, v in cargar(entradas).items() if n != "lim"}
    limites = cargar(entradas)["lim"]
    azar = np.random.default_rng(11)
    dep = shapely.make_valid(k["dep"].geometry.values)
    arbol = shapely.STRtree(dep)
    fallas = 0

    for cut, (nombre, region, reglas) in REGLAS.items():
        p = planes[str(cut)]
        z = k["zonas"][k["zonas"]["COM"] == nombre]
        z = z[z.geom_type.str.contains("Polygon")]
        tabla = {c: r for r, v in reglas.items() for c in v.split()}
        rango = np.array([ORDEN.index(tabla[c.replace(" ", "")]) for c in z["ZONA"]])
        zt = shapely.STRtree(z.geometry.values)

        def regla(q: np.ndarray) -> np.ndarray:
            """0 a 3 según ORDEN, 9 fuera del plan. Gana la más estricta."""
            i, j = zt.query(q, predicate="intersects")
            r = np.full(len(q), 9)
            np.minimum.at(r, i, rango[j])
            return r

        paso = 8 if nombre == "Copiapó" else 4
        x0, y0, x1, y1 = z.total_bounds
        gx, gy = np.meshgrid(np.arange(x0, x1, paso), np.arange(y0, y1, paso))
        q = shapely.points(gx.ravel(), gy.ravel())
        r = regla(q)
        q, r = q[r < 9], r[r < 9]
        celda = paso * paso / 1e4
        d = np.full(len(q), 9e9)
        i, dist = arbol.query_nearest(q, max_distance=520, return_distance=True, all_matches=False)
        d[i[0]] = dist
        nuevo = {c: round(float(((d == 0) & (r == ORDEN.index(c))).sum() * celda), 1) for c in "csnx"}
        casas = [round(float(((r == 3) & m).sum() * celda), 1) for m in (np.ones(len(r), bool), (d > 0) & (d <= 100), (d > 0) & (d <= 500))]
        malos = [c for c in "csnx" if abs(nuevo[c] - p["rel"][c]) > 0.25 + 0.03 * p["rel"][c]] + [j for j in range(3) if abs(casas[j] - p["casas"][j]) > 0.4 + 0.01 * p["casas"][j]]

        lim = limites[region]
        zona = shapely.union_all(lim[lim["COM"] == nombre].segmentize(200).to_crs(LOCAL).make_valid().values)
        toca = np.array([shapely.distance(zona, g) == 0 for g in dep])
        malos += ["dep"] * (int(toca.sum()) != p["dep"]) + ["ab"] * (int((toca & (k["dep"]["ESTADO_INSTALACION_2026"] == "ABANDONADO").to_numpy()).sum()) != p["ab"])
        de = arbol.query_nearest(k["esc"].geometry.values, max_distance=500, all_matches=False)[0]
        colegios = int((regla(k["esc"].geometry.values[de]) < 9).sum())
        malos += ["colegios"] * (colegios != p["colegios"])
        mias = shapely.STRtree(dep[toca])
        m = k["mue"].iloc[mias.query_nearest(k["mue"].geometry.values, max_distance=30, all_matches=False)[0]]
        malos += ["mue"] * ({"k": len(m), **{x: sum(v > GUIA[x] for v in m[c]) for x, c in METALES.items()}} != p["mue"])

        suma = np.zeros(5)
        c = k["censo"][k["censo"]["cut"] == cut]
        for g, n in zip(c.geometry.values, c["n"]):
            if arbol.query_nearest(g, return_distance=True, all_matches=False)[1][0] > 100:
                continue
            a, b, e, f = g.bounds
            pts = np.empty(0, object)
            while len(pts) < 3000:
                t = shapely.points(azar.uniform(a, e, 6000), azar.uniform(b, f, 6000))
                pts = np.concatenate([pts, t[shapely.contains_properly(g, t)]])
            rr, dd = regla(pts), arbol.query_nearest(pts, return_distance=True, all_matches=False)[1]
            for j in range(4):
                suma[j] += n * float(((rr == j) & (dd <= 100)).mean())
            suma[4] += n * float(((rr < 9) & (dd <= 100)).mean())
        personas = {c: round(float(suma[ORDEN.index(c)])) for c in "csnx"}
        for c, v in [*personas.items(), ("todos", round(float(suma[4])))]:
            visto = p["todos"][1] if c == "todos" else p["gente"][c][1]
            if (visto and abs(v - visto) > 8 + 0.02 * visto) or (not visto and v >= 53):
                malos.append(f"gente {c} {v} {visto}")
        fallas += len(malos)
        print(nombre, "relave", nuevo, p["rel"], "casas", casas, p["casas"], "personas", personas, round(float(suma[4])), {c: v[1] for c, v in p["gente"].items()}, "malos", malos)
    print("Fallas en total", fallas)
    return fallas


if __name__ == "__main__":
    sys.exit(bool(main(Path(sys.argv[1]))))
