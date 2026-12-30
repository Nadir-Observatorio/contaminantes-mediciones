"""Calcula los promedios de cada estacion de ruido y escribe datos.json, diario.csv y por_hora.csv.

Uso: python datos.py ruido_horas.csv ruido_marzo_2024.csv
Los decibeles no se promedian como numeros comunes. Se pasan a energia, se promedian y se vuelven a decibeles.
"""
from __future__ import annotations

import csv
import json
import math
import sys
from collections import defaultdict
from datetime import date, datetime, timedelta
from pathlib import Path

AQUI = Path(__file__).resolve().parent
DIA, NOCHE = range(7, 23), (23, 0, 1, 2, 3, 4, 5, 6)  # los tramos que usa el Ministerio
RM = {"Las Condes", "Ñuñoa", "Santiago", "San Miguel", "San Joaquín", "El Bosque", "San Bernardo"}
REGION = {**dict.fromkeys(RM, "Metropolitana"), "La Serena": "Coquimbo", "Coquimbo": "Coquimbo", "Viña del Mar": "Valparaíso", "Valparaíso": "Valparaíso", "Rancagua": "O'Higgins", "Concepción": "Biobío", "San Pedro de La Paz": "Biobío", "Temuco": "La Araucanía"}
NOMBRE = {"Álvarez": "Avenida Álvarez", "Alonso de Ercilla": "Alonso de Ercilla", "Barrio Norte": "Barrio Norte", "INFOCAP": "Infocap"}
MARZO = {"Alvarez Viña del Mar": "Álvarez", "INFOCAP Concepción": "INFOCAP", "San Pedro de La Paz": "San Pedro de La Paz"}
# Marzo de 2024 da a Barrio Norte 74 de noche y 71 de dia. El Ministerio informo 61 de dia en 2022 y 2023. No se usa.
DUDOSAS = {"Concepción Barrio Norte"}


def energia(v: list[float]) -> float:
    return 10 * math.log10(sum(10 ** (x / 10) for x in v) / len(v))


def main(horas: Path, marzo: Path) -> None:
    with horas.open(encoding="utf-8-sig", newline="") as f:
        filas = list(csv.DictReader(f))
    lugar, serie = {}, defaultdict(dict)
    for r in filas:
        i = int(r["id"])
        lugar[i] = r
        serie[i][datetime.fromisoformat(r["hora"])] = float(r["dba"])
    with marzo.open(encoding="utf-8-sig", newline="") as f:
        antes = {MARZO.get(r["estacion_nombre"], r["estacion_nombre"]): [int(r["Ld"]), int(r["Ln"])] for r in csv.DictReader(f) if r["estacion_nombre"] not in DUDOSAS}
    d0, d1 = min(min(s) for s in serie.values()).date(), max(max(s) for s in serie.values()).date()
    dias = [d0 + timedelta(days=k) for k in range((d1 - d0).days + 1)]

    def tramo(s: dict[datetime, float], d: date, noche: bool) -> float | None:
        """Entra si tiene al menos tres de cada cuatro horas. La noche lleva la fecha del dia en que empieza."""
        hs = [datetime(d.year, d.month, d.day, h) + timedelta(days=int(noche and h < 23)) for h in (NOCHE if noche else DIA)]
        v = [s[h] for h in hs if h in s]
        return round(energia(v), 1) if len(v) >= .75 * len(hs) else None

    nuevas = {r["comuna"] for r in lugar.values()} - REGION.keys()
    if nuevas:
        raise SystemExit(f"Hay estaciones nuevas en {nuevas}. Falta indicar su region antes de seguir.")
    salida = []
    for i, s in serie.items():
        r = lugar[i]
        ld, ln = ([tramo(s, d, q) for d in dias] for q in (False, True))
        completos = [d for d, v in zip(dias, ld) if v is not None]
        por = [round(energia([v for h, v in s.items() if h.hour == k and h.date() in completos]), 1) for k in range(24)]
        horas_dia = [v for h, v in s.items() if h.hour in DIA and h.date() in completos]
        noches = [d for d, v in zip(dias, ln) if v is not None]
        horas_noche = [v for h, v in s.items() if h.hour in NOCHE and (h.date() if h.hour == 23 else h.date() - timedelta(days=1)) in noches]
        salida.append({"id": str(i), "n": NOMBRE.get(r["estacion"], r["estacion"]), "c": r["comuna"], "r": REGION[r["comuna"]], "x": round(float(r["longitud"]), 5), "y": round(float(r["latitud"]), 5), "m": por, "s": [[[k, v, 0, 1] for k, v in enumerate(q) if v is not None] for q in (ln, ld)], "p": [round(energia(horas_noche), 1), round(energia(horas_dia), 1)], "z": antes.get(r["estacion"])})
    salida.sort(key=lambda o: -o["y"])
    usados = sorted({q[0] for o in salida for v in o["s"] for q in v})
    corre = {k: j for j, k in enumerate(range(usados[0], usados[-1] + 1))}
    for o in salida:
        o["s"] = [[[corre[q[0]], *q[1:]] for q in v] for v in o["s"]]
    fechas = [dias[k].isoformat() for k in corre]
    d = {"fechas": fechas, "corte": max(max(s) for s in serie.values()).isoformat(timespec="minutes"), "horas": len(filas), "estaciones": salida}
    (AQUI / "datos.json").write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    with (AQUI / "diario.csv").open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(["estacion", "comuna", "region", "latitud", "longitud", "fecha", "noche_dba", "dia_dba"])
        for o in salida:
            n, q = ({x[0]: x[1] for x in v} for v in o["s"])
            w.writerows([o["n"], o["c"], o["r"], o["y"], o["x"], fe, n.get(k, ""), q.get(k, "")] for k, fe in enumerate(fechas))
    with (AQUI / "por_hora.csv").open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(["estacion", "comuna", *[f"h{k:02d}" for k in range(24)]])
        w.writerows([o["n"], o["c"], *o["m"]] for o in salida)
    print(len(salida), "estaciones,", len(filas), "horas,", fechas[0], "a", fechas[-1])
    for o in sorted(salida, key=lambda o: -o["p"][0]):
        print(f'{o["n"]:22} noche {o["p"][0]} día {o["p"][1]} marzo {o["z"]} noches {len(o["s"][0])} días {len(o["s"][1])} mínima a las {o["m"].index(min(o["m"]))}')


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
