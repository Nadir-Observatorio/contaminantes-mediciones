"""Asigna cada punto leído en los mapas oficiales a la concesión que le corresponde.

Entradas: puntos.csv (posición en pixeles de cada punto y su color) y la capa de concesiones de la
Subsecretaría de Pesca y Acuicultura en JSON. Salida: lectura.csv.

Los mapas están en UTM 18 S. Para cada uno se busca la escala y el traslado con más coincidencias, se
afina con un ajuste afín y se reparten los puntos con asignación óptima, uno por concesión. Un punto se
descarta si queda a más de 4,5 pixeles o si hay otra concesión casi a la misma distancia.
"""

from __future__ import annotations

import csv
import json
import sys
from collections import defaultdict
from pathlib import Path

import numpy as np
import shapely
from pyproj import Transformer
from scipy.optimize import linear_sum_assignment
from scipy.spatial import cKDTree

AQUI = Path(__file__).resolve().parent
UTM = Transformer.from_crs(4326, 32718, always_xy=True)
ESCALAS = (100.0, 215.0)  # metros por pixel posibles en láminas carta a 300 puntos por pulgada
TOPE = 4.5
SIN_MOLUSCOS = {"2017", "2021"}  # años en que ningún informe evaluado fue de moluscos


def concesiones(origen: Path) -> list[dict]:
    salida = []
    for f in json.loads(origen.read_text(encoding="utf-8"))["acuicultura"]:
        a = f["attributes"]
        if a["ESTADO"] == 1 and a["N_CODIGOCENTRO"] and a["CODREG"] in (10, 11, 12, 14):
            p = shapely.Polygon(f["geometry"]["rings"][0]).buffer(0).centroid
            salida.append({"c": a["N_CODIGOCENTRO"], "xy": UTM.transform(p.x, p.y), "r": a["CODREG"], "s": bool(a["GP_SALMONES"]), "m": bool(a["GP_MITILIDOS"])})
    return salida


def ajustar(p: np.ndarray, c: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    mejor = (0, 0.0, np.zeros(2))
    for s in np.geomspace(1 / ESCALAS[1], 1 / ESCALAS[0], 140):
        d = (p[:, None] - (c * [s, -s])[None]).reshape(-1, 2)
        celda = np.floor(d / 8).astype(np.int64)
        u, n = np.unique(celda[:, 0] * 100003 + celda[:, 1], return_counts=True)
        i = n.argmax()
        if n[i] > mejor[0]:
            uno = celda[(celda[:, 0] * 100003 + celda[:, 1]) == u[i]][0]
            mejor = (int(n[i]), float(s), uno * 8.0 + 4)
    a, b = np.array([[mejor[1], 0], [0, -mejor[1]]]), mejor[2]
    for tope in (16, 12, 9, 7, 6, 6, 6):
        d, i = cKDTree(c @ a.T + b).query(p)
        ok = d < tope
        w = np.linalg.lstsq(np.c_[c[i[ok]], np.ones(ok.sum())], p[ok], rcond=None)[0]
        a, b = w[:2].T, w[2]
    return a, b


def principal(origen: Path) -> None:
    todas, mapas = concesiones(origen), defaultdict(list)
    with (AQUI / "puntos.csv").open(encoding="utf-8") as f:
        for r in csv.DictReader(f):
            mapas[r["periodo"], int(r["region"])].append((float(r["x"]), float(r["y"]), int(r["anaerobica"])))
    filas = []
    for (periodo, region), puntos in sorted(mapas.items()):
        q = np.array(puntos)
        moluscos = region == 10 and periodo not in SIN_MOLUSCOS
        zona = [c for c in todas if (c["r"] == region or (region == 10 and c["r"] == 14)) and (c["s"] or (moluscos and c["m"]))]
        xy = np.array([c["xy"] for c in zona])
        o = xy.mean(0)
        a, b = ajustar(q[:, :2], xy - o)
        d = np.linalg.norm(q[:, None, :2] - ((xy - o) @ a.T + b)[None], axis=2)
        i, j = linear_sum_assignment(np.minimum(d, 40))
        cerca = d[i, j]
        segundo = np.partition(d[i], 1, axis=1)[:, 1]
        metros = 1 / np.sqrt(abs(np.linalg.det(a)))
        calza = cerca < TOPE
        claro = calza & (segundo >= 2 * cerca + 3)
        usados = [(periodo, region, zona[t]["c"], int(q[k, 2]), round(e * metros)) for k, t, e, si in zip(i, j, cerca, claro) if si and zona[t]["s"]]
        filas += usados
        print(periodo, region, f"puntos {len(q)}, calzan {calza.sum()}, de salmones y sin duda {len(usados)}, error mediano {np.median(cerca[calza]) * metros:.0f} m", flush=True)
    with (AQUI / "lectura.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["periodo", "region", "centro", "anaerobica", "error_m"])
        w.writerows(filas)
    print(len(filas), "lecturas de", len({f[2] for f in filas}), "centros")


if __name__ == "__main__":
    principal(Path(sys.argv[1]))
