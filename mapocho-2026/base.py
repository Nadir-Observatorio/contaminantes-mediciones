"""Relieve sombreado del valle y trazado de los ríos del Mapocho alto.

Entradas: carpeta del visor de fuentes (funciones de sombreado), cuadro S34 W071 del Copernicus DEM de 30 m y red
hidrográfica de la BCN (hidro_red.gpkg). Salidas: relieve.js y base.js.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

import networkx as nx
import numpy as np
import pyogrio
import shapely
from scipy.spatial import cKDTree

AQUI = Path(__file__).resolve().parent
ZONA = (-70.72, -33.54, -70.06, -33.005)
CAUCE = [("9-12", -70.33665, -33.18258), ("9-87", -70.34492, -33.2492), ("9-22", -70.36411, -33.3409), ("9-28", -70.39812, -33.37389), ("9-268", -70.4735, -33.36263)]
LOMA = (-70.36407, -33.34459)


def mercator(lat: float) -> float:
    return float(np.log(np.tan(np.pi / 4 + np.radians(lat) / 2)))


def grafo(lineas: list[Any]) -> nx.Graph:
    """Une los vértices de la red. Los cortes entre tramos se salvan por el par de vértices más cercano, hasta 1,3 km.
    El corte mayor corresponde al tramo en que el San Francisco va por túnel."""
    g = nx.Graph()
    for m in lineas:
        for parte in shapely.get_parts(m):
            c = [(round(float(x), 5), round(float(y), 5)) for x, y in shapely.get_coordinates(parte)]
            for a, b in zip(c, c[1:], strict=False):
                g.add_edge(a, b, w=distancia(a, b))
    while True:
        grupos = [np.array(list(c)) for c in nx.connected_components(g)]
        mejor: tuple[float, Any, Any] = (1.3, None, None)
        for i, a in enumerate(grupos):
            arbol = cKDTree(a * (92.9, 110.9))
            for b in grupos[i + 1 :]:
                d, k = arbol.query(b * (92.9, 110.9))
                j = int(np.argmin(d))
                if d[j] < mejor[0]:
                    mejor = (float(d[j]), tuple(a[k[j]].tolist()), tuple(b[j].tolist()))
        if mejor[1] is None:
            return g
        g.add_edge(mejor[1], mejor[2], w=mejor[0] * 3)


def distancia(a: tuple[float, float], b: tuple[float, float]) -> float:
    return float(np.hypot((a[0] - b[0]) * 92.9, (a[1] - b[1]) * 110.9))


def camino(g: nx.Graph, a: tuple[float, float], b: tuple[float, float]) -> list[list[float]]:
    n = list(g.nodes)
    cerca = lambda p: min(n, key=lambda q: distancia(p, q))  # noqa: E731
    ruta = nx.shortest_path(g, cerca(a), cerca(b), weight="w")
    return shapely.get_coordinates(shapely.simplify(shapely.LineString(ruta), 0.00006)).round(5).tolist()


def principal(visor: Path, dem: Path, red: Path) -> None:
    sys.path.insert(0, str(visor))
    import base as comun  # noqa: PLC0415

    comun.TIERRA = [(600, "#E3E9E4"), (1500, "#E9EDE8"), (2600, "#F0F2EE"), (3600, "#F7F8F6"), (5200, "#FFFFFF")]
    img = comun.pintar(dem, ZONA, 2300, 0.16)
    y0, y1, partes, imagenes = mercator(ZONA[3]), mercator(ZONA[1]), 2, []
    for i in range(partes):
        a, z = round(img.height * i / partes), round(img.height * (i + 1) / partes)
        lat = [float(np.degrees(2 * np.arctan(np.exp(y0 + (y1 - y0) * p / img.height)) - np.pi / 2)) for p in (a, z)]
        imagenes.append({"url": comun.codigo(img.crop((0, a, img.width, z)), 72), "c": comun.esquinas(ZONA[0], lat[1], ZONA[2], lat[0])})
    (AQUI / "relieve.js").write_text("const RELIEVE=" + json.dumps(imagenes, separators=(",", ":")) + ";\n", encoding="utf-8")

    capa = pyogrio.read_dataframe(red, bbox=ZONA)
    nombre = capa.Nombre.fillna("")
    eje = capa[nombre.str.contains("Dolores|San Francisco|Mapocho")].geometry
    g = grafo(list(eje))
    tramos = [{"p": a[0], "c": camino(g, a[1:], b[1:])} for a, b in zip(CAUCE, CAUCE[1:], strict=False)]
    inicio = max((q for q in g.nodes if q[1] > -33.18 and q[0] > -70.345), key=lambda q: q[1])
    tramos.append({"p": "arriba", "c": camino(g, inicio, CAUCE[0][1:])})
    ultimo = min((q for q in g.nodes if q[0] < -70.47 and q[0] > ZONA[0] and q[1] > ZONA[1]), key=lambda q: q[0])
    tramos.append({"p": "abajo", "c": camino(g, CAUCE[-1][1:], ultimo)})
    for clave, patron, a, b in (("9-23", "Yerba Loca|San Francisco", (-70.2310, -33.2080), LOMA), ("mol", "Molina|Mapocho", (-70.2650, -33.3830), CAUCE[3][1:])):
        h = grafo(list(capa[nombre.str.contains(patron)].geometry))
        tramos.append({"p": clave, "c": camino(h, a, b)})
    otros = capa[capa.Dren_Tipo.isin(["Estero", "Río"]) & ~nombre.str.contains("Dolores|San Francisco|Mapocho|Yerba Loca|Molina")].geometry
    fondo = [shapely.get_coordinates(shapely.simplify(p, 0.0002)).round(4).tolist() for m in otros for p in shapely.get_parts(shapely.intersection(m, shapely.box(*ZONA)))]
    (AQUI / "base.js").write_text("const BASE=" + json.dumps({"tramos": tramos, "otros": [c for c in fondo if len(c) > 1]}, separators=(",", ":")) + ";\n", encoding="utf-8")
    for t in tramos:
        print(t["p"], len(t["c"]), round(sum(distancia(tuple(a), tuple(b)) for a, b in zip(t["c"], t["c"][1:], strict=False)), 1), "km", t["c"][0], t["c"][-1])
    for n in ("relieve.js", "base.js"):
        print(n, (AQUI / n).stat().st_size)


if __name__ == "__main__":
    principal(*(Path(a) for a in sys.argv[1:4]))
