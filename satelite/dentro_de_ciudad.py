"""Mide si las estimaciones satelitales distinguen dos estaciones cercanas entre si.

Uso: python dentro_de_ciudad.py [anual.csv]
Lee comparacion.csv, que escribe contraste.py. Con el anual.csv del mapa de aire repite la cuenta solo con anios validados.
Escribe pares.csv (una fila por par de estaciones) y dentro_de_ciudad.csv (el resumen). Solo usa la biblioteca estandar.
"""

from __future__ import annotations

import csv
import math
import statistics as st
import sys
from collections import defaultdict
from pathlib import Path

AQUI = Path(__file__).resolve().parent
SUR = (-42.0, -35.0)  # de Talca a Puerto Montt, igual que en contraste.py
GRAN_CONCEPCION = {"Concepción", "Coronel", "Hualpén", "Talcahuano", "Tomé", "Chiguayante", "San Pedro de la Paz", "Penco", "Lota", "Hualqui"}
PRODUCTOS = ("LGHAP v2", "SatPM V5.GL.07.02", "SatPM V6.GL.03")
Estacion = tuple[str, str, str, float, float]


def distancia(a: Estacion, b: Estacion) -> float:
    """Kilometros entre dos estaciones."""
    r = math.pi / 180
    h = math.sin((b[3] - a[3]) * r / 2) ** 2 + math.cos(a[3] * r) * math.cos(b[3] * r) * math.sin((b[4] - a[4]) * r / 2) ** 2
    return 12742 * math.asin(math.sqrt(h))


def correlacion(a: list[float], b: list[float]) -> float:
    ma, mb = st.mean(a), st.mean(b)
    return sum((x - ma) * (y - mb) for x, y in zip(a, b)) / math.sqrt(sum((x - ma) ** 2 for x in a) * sum((y - mb) ** 2 for y in b))


def ciudades(estaciones: list[Estacion], radio: float) -> list[list[Estacion]]:
    """Junta en un grupo las estaciones unidas por distancias de hasta radio kilometros."""
    grupos: list[list[Estacion]] = []
    for e in estaciones:
        cerca = [g for g in grupos if any(distancia(e, x) <= radio for x in g)]
        grupos = [g for g in grupos if g not in cerca] + [[e, *(x for g in cerca for x in g)]]
    return grupos


def analizar(series: dict[str, dict[Estacion, dict[int, tuple[float, float]]]], caso: str, radio: float) -> tuple[list[dict], list[dict]]:
    """Resumen por zona y producto, y lista de pares. Cada par usa solo los anios que tienen las dos estaciones."""
    resumen, pares = [], []
    for zona in ("Talca a Puerto Montt", "resto"):
        for producto, datos in series.items():
            ks = [k for k in datos if (SUR[0] <= k[3] < SUR[1]) == (zona != "resto")]
            medido = {k: st.mean(v[0] for v in datos[k].values()) for k in ks}
            satelite = {k: st.mean(v[1] for v in datos[k].values()) for k in ks}
            difs = []
            for i, a in enumerate(ks):
                for b in ks[i + 1:]:
                    comunes = sorted(datos[a].keys() & datos[b].keys())
                    km = distancia(a, b)
                    if km > radio or not comunes:
                        continue
                    va, vb = ([st.mean(datos[k][y][j] for y in comunes) for j in (0, 1)] for k in (a, b))
                    difs.append((abs(va[0] - vb[0]), abs(va[1] - vb[1])))
                    pares.append({"caso": caso, "zona": zona, "producto": producto, "estacion_a": a[1], "comuna_a": a[2], "estacion_b": b[1], "comuna_b": b[2], "km": round(km, 1), "anios": " ".join(map(str, comunes)), "medido_a": round(va[0], 1), "medido_b": round(vb[0], 1), "satelite_a": round(va[1], 1), "satelite_b": round(vb[1], 1), "diferencia_medida": round(difs[-1][0], 1), "diferencia_satelite": round(difs[-1][1], 1)})
            grupos = ciudades(ks, radio)
            media = st.mean(medido.values())
            dentro = sum((medido[k] - st.mean(medido[x] for x in g)) ** 2 for g in grupos for k in g)
            total = sum((v - media) ** 2 for v in medido.values())
            resumen.append({"caso": caso, "radio_km": radio, "zona": zona, "producto": producto, "estaciones": len(ks), "ciudades": len(grupos), "pares": len(difs), "diferencia_medida_mediana": round(st.median(d[0] for d in difs), 1), "diferencia_satelite_mediana": round(st.median(d[1] for d in difs), 1), "pares_medidos_10_o_mas": sum(d[0] >= 10 for d in difs), "pares_satelite_10_o_mas": sum(d[1] >= 10 for d in difs), "parte_dentro_de_ciudad": round(dentro / total, 2), "correlacion_estaciones": round(correlacion([medido[k] for k in ks], [satelite[k] for k in ks]), 2), "correlacion_ciudades": round(correlacion([st.mean(medido[k] for k in g) for g in grupos], [st.mean(satelite[k] for k in g) for g in grupos]), 2)})
    return resumen, pares


def escribir(nombre: str, filas: list[dict]) -> None:
    with (AQUI / nombre).open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, list(filas[0]))
        w.writeheader()
        w.writerows(filas)


def principal(anual: Path | None) -> None:
    with (AQUI / "comparacion.csv").open(encoding="utf-8-sig", newline="") as f:
        filas = list(csv.DictReader(f))
    validados: set[tuple[str, int]] = set()
    if anual is not None:
        with anual.open(encoding="utf-8-sig", newline="") as f:
            validados = {(r["estacion"], int(r["anio"])) for r in csv.DictReader(f) if r["contaminante"] == "MP2,5" and r["validado"] == "si"}

    def series(desde: int, hasta: int, filtro=lambda r: True) -> dict:
        s: dict = {p: defaultdict(dict) for p in PRODUCTOS}
        for r in filas:
            if desde <= int(r["anio"]) <= hasta and filtro(r):
                s[r["producto"]][(r["id"], r["estacion"], r["comuna"], float(r["latitud"]), float(r["longitud"]))][int(r["anio"])] = (float(r["medido"]), float(r["satelite"]))
        return {p: v for p, v in s.items() if v}

    casos = [("principal", series(2019, 2021), 10.0), ("radio 5 km", series(2019, 2021), 5.0), ("radio 15 km", series(2019, 2021), 15.0), ("2022 a 2024", series(2022, 2024), 10.0), ("sin Valdivia 2", series(2019, 2021, lambda r: r["estacion"] != "Valdivia 2"), 10.0), ("sin Gran Concepción", series(2019, 2021, lambda r: r["comuna"] not in GRAN_CONCEPCION), 10.0)]
    if validados:
        casos.append(("solo validados", series(2019, 2021, lambda r: (r["id"], int(r["anio"])) in validados), 10.0))
    resumen: list[dict] = []
    for nombre, s, radio in casos:
        r, p = analizar(s, nombre, radio)
        resumen += r
        if nombre == "principal":
            escribir("pares.csv", p)
    escribir("dentro_de_ciudad.csv", resumen)
    for r in resumen:
        print(*r.values(), sep=" | ")


if __name__ == "__main__":
    principal(Path(sys.argv[1]) if len(sys.argv) > 1 else None)
