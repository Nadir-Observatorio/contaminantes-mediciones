"""Compara tres estimaciones satelitales de MP2,5 con las estaciones de monitoreo de Chile.

Uso: python contraste.py carpeta_satelite datos.json
carpeta_satelite trae lghap-v2, satpm-v6gl03 y satpm-v5gl0702 con los NetCDF anuales. datos.json es el del mapa de aire.
Escribe comparacion.csv (una fila por estación, año y producto) y resumen.csv.
"""

from __future__ import annotations

import csv
import json
import sys
from collections import defaultdict
from pathlib import Path

import h5py
import numpy as np

AQUI = Path(__file__).resolve().parent
PRODUCTOS = {"lghap-v2": "LGHAP v2", "satpm-v6gl03": "SatPM V6.GL.03", "satpm-v5gl0702": "SatPM V5.GL.07.02"}
SUR = (-42.0, -35.0)  # de Talca a Puerto Montt
NORMA = 20.0


def leer(ruta: Path) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Recorta Chile. Devuelve la grilla en microgramos por metro cúbico, con latitud y longitud."""
    with h5py.File(ruta) as f:
        lat = f[next(k for k in f if k.lower().startswith("lat"))][:].ravel()
        lon = f[next(k for k in f if k.lower().startswith("lon"))][:].ravel()
        d = f[next(k for k in f if f[k].ndim == 2)]
        i = np.where((lat > -56.5) & (lat < -17))[0]
        j = np.where((lon > -76.5) & (lon < -66))[0]
        fi, co = slice(i[0], i[-1] + 1), slice(j[0], j[-1] + 1)
        z = (d[fi, co] if d.shape[0] == lat.size else d[co, fi].T).astype(float)
    z[(z <= 0) | (z > 1000)] = np.nan
    return z, lat[i], lon[j]


def anio(ruta: Path) -> int:
    parte = ruta.stem.split(".")[-1]
    return int(parte.lstrip("A")[:4])


def resumen(pares: list[tuple[float, float]]) -> dict[str, float]:
    m, s = np.array(pares).T
    alto = m > NORMA
    return {"estaciones": len(m), "medido": round(m.mean(), 1), "satelite": round(s.mean(), 1), "error_medio": round(np.abs(s - m).mean(), 1), "correlacion": round(float(np.corrcoef(m, s)[0, 1]), 2), "sobre_norma": int(alto.sum()), "sobre_norma_acertadas": int((alto & (s > NORMA)).sum()), "falsas_alarmas": int((~alto & (s > NORMA)).sum())}


def principal(satelite: Path, datos: Path) -> None:
    estaciones = json.loads(datos.read_text(encoding="utf-8"))["estaciones"]
    filas = []
    for carpeta, producto in PRODUCTOS.items():
        for ruta in sorted((satelite / carpeta).glob("*.nc")):
            a = anio(ruta)
            z, lat, lon = leer(ruta)
            for e in estaciones:
                v = next((q[1] for q in e["s"][0] if q[0] == a), None)
                if v is None:
                    continue
                s = float(z[np.abs(lat - e["y"]).argmin(), np.abs(lon - e["x"]).argmin()])
                if np.isnan(s):
                    raise ValueError(f"sin dato en {e['n']} {producto} {a}")
                filas.append([producto, a, e["id"], e["n"], e["c"], e["r"], e["y"], e["x"], v, round(s, 1)])
    with (AQUI / "comparacion.csv").open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow("producto anio id estacion comuna region latitud longitud medido satelite".split())
        w.writerows(filas)
    salida = []
    for producto in PRODUCTOS.values():
        for desde, hasta in ((2019, 2021), (2022, 2024)):
            g = defaultdict(list)
            for r in filas:
                if r[0] == producto and desde <= r[1] <= hasta:
                    g[r[2], r[6]].append((r[8], r[9]))
            if not g:
                continue
            medias = {k: tuple(np.mean(v, axis=0)) for k, v in g.items()}
            zonas = {"todo": lambda y: True, "Talca a Puerto Montt": lambda y: SUR[0] <= y < SUR[1], "resto": lambda y: not SUR[0] <= y < SUR[1]}
            for zona, dentro in zonas.items():
                salida.append({"producto": producto, "anios": f"{desde} a {hasta}", "zona": zona, **resumen([v for (_, y), v in medias.items() if dentro(y)])})
    with (AQUI / "resumen.csv").open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, list(salida[0]))
        w.writeheader()
        w.writerows(salida)
    for r in salida:
        print(*r.values(), sep=" | ")


if __name__ == "__main__":
    principal(Path(sys.argv[1]), Path(sys.argv[2]))
