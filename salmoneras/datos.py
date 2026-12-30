"""Junta concesiones, barrios y lecturas del fondo en datos.json para el visor.

Entrada: la capa de concesiones y de agrupaciones de la Subsecretaría de Pesca y Acuicultura en JSON,
más lectura.csv, oxigeno.csv y oficial.csv. No copia el nombre de ningún titular.
"""

from __future__ import annotations

import csv
import hashlib
import json
import sys
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path

import shapely

AQUI = Path(__file__).resolve().parent
PERIODOS = ["2015", "2016", "2017", "2018", "2019", "2020", "2021", "2022", "2023-2024"]
EPOCA = datetime(1970, 1, 1, tzinfo=timezone.utc)
COMUNA = {"AISEN": "Aysén", "RIO": "Río", "RÍO": "Río", "CURACO DE VELEZ": "Curaco de Vélez", "PUQUELDON": "Puqueldón", "QUEILEN": "Queilén", "QUELLON": "Quellón", "CHAITEN": "Chaitén", "HUALAIHUE": "Hualaihué", "COCHAMO": "Cochamó", "MAULLIN": "Maullín", "RIO VERDE": "Río Verde", "CABO DE HORNOS": "Cabo de Hornos", "PUERTO MONTT": "Puerto Montt"}


def tabla(nombre: str) -> list[dict[str, str]]:
    with (AQUI / nombre).open(encoding="utf-8") as f:
        return list(csv.DictReader(f))


def comuna(texto: str | None) -> str:
    t = " ".join((texto or "").split()).upper()
    return COMUNA.get(t, t.title().replace(" De ", " de ").replace(" Y ", " y ").replace(" Del ", " del "))


def principal(origen: Path) -> None:
    crudo = json.loads(origen.read_text(encoding="utf-8"))
    lecturas, errores = defaultdict(dict), []
    for r in tabla("lectura.csv"):
        lecturas[int(r["centro"])][PERIODOS.index(r["periodo"])] = r["anaerobica"]
        errores.append(int(r["error_m"]))
    oxigeno = {int(r["centro"]): int(r["clase"]) for r in tabla("oxigeno.csv")}
    centros: dict[int, dict] = {}
    for f in crudo["acuicultura"]:
        a = f["attributes"]
        if a["ESTADO"] != 1 or not a["GP_SALMONES"] or a["CODREG"] not in (10, 11, 12):
            continue
        g = shapely.Polygon(f["geometry"]["rings"][0]).buffer(0)
        # La fecha viene en milisegundos desde 1970
        anio = None if a["F_RESOLSSFFAA"] is None else (EPOCA + timedelta(milliseconds=a["F_RESOLSSFFAA"])).year
        c = a["N_CODIGOCENTRO"]
        if c in centros and centros[c]["area"] >= g.area:
            continue
        centros[c] = {"area": g.area, "x": round(g.centroid.x, 4), "y": round(g.centroid.y, 4), "r": a["CODREG"], "m": comuna(a["COMUNA"]), "b": a["AGRUPCONCESIONESID"].strip().upper() or None, "a": anio}
    comunas = sorted({c["m"] for c in centros.values()})
    barrios = defaultdict(list)
    for f in crudo["acs"]:
        barrios[f["attributes"]["AGRUPCONCESIONESID"].strip().upper()].append(shapely.Polygon(f["geometry"]["rings"][0]).buffer(0))
    con = Counter(c["b"] for c in centros.values())
    capas = []
    for k in sorted(barrios):
        g = shapely.set_precision(shapely.simplify(shapely.union_all(barrios[k]), 0.002), 0.0001)
        if con[k] and not g.is_empty:
            capas.append({"type": "Feature", "properties": {"b": k}, "geometry": json.loads(shapely.to_geojson(g))})
    filas = []
    for k, c in sorted(centros.items(), key=lambda q: -q[1]["y"]):
        v = "".join(lecturas.get(k, {}).get(i, "-") for i in range(len(PERIODOS)))
        filas.append([k, c["x"], c["y"], c["r"], comunas.index(c["m"]), c["b"], c["a"], v if v.strip("-") else "", oxigeno.get(k, -1)])
    oficial = [[int(r["anio"]), int(r["region"]), int(r["aerobica"]), int(r["anaerobica"])] for r in tabla("oficial.csv")]
    sobran = set(lecturas) - set(centros)
    errores.sort()
    salida = {"fecha": crudo["fecha"][:10], "sha256": hashlib.sha256(origen.read_bytes()).hexdigest(), "periodos": PERIODOS, "comunas": comunas, "centros": filas, "oficial": oficial, "error": errores[len(errores) // 2], "error95": errores[int(len(errores) * 0.95)], "barrios": {"type": "FeatureCollection", "features": capas}}
    (AQUI / "datos.json").write_text(json.dumps(salida, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(filas), "centros,", sum(1 for f in filas if f[7]), "con lectura,", len(capas), "barrios,", len(sobran), "lecturas fuera, sin año", sum(f[6] is None for f in filas))


if __name__ == "__main__":
    principal(Path(sys.argv[1]))
