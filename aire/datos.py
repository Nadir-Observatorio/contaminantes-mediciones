"""Prepara los datos del visor de aire en el tiempo.

Uso: python datos.py base_del_visor_de_fuentes.js
Lee estaciones.csv, anual.csv, mensual_mp25.csv, febrero_mp25.csv, ozono_anual.csv y ozono_meses.csv. Escribe datos.json y base.js.
"""

from __future__ import annotations

import csv
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

import shapely
from pyproj import Transformer

AQUI = Path(__file__).resolve().parent
CONTAMINANTES = ("MP2,5", "MP10", "SO2")
# El decreto 104 de 2018 hace equivaler 23 ppbv a 60 microgramos por metro cúbico normal
PPB = 60 / 23
# El decreto 112 de 2002 hace equivaler 61 ppbv de ozono a 120 microgramos
PPB_O3 = 120 / 61
ROMANOS = {"XV": "Arica y Parinacota", "I": "Tarapacá", "II": "Antofagasta", "III": "Atacama", "IV": "Coquimbo", "V": "Valparaíso", "M": "Metropolitana", "VI": "O'Higgins", "VII": "Maule", "XVI": "Ñuble", "VIII": "Biobío", "IX": "La Araucanía", "XIV": "Los Ríos", "X": "Los Lagos", "XI": "Aysén", "XII": "Magallanes"}
ORDEN = list(ROMANOS.values())
# Nombres que en el registro llevan el de una empresa, y otros por ordenar
NOMBRES = {"13": "La Cruz", "14": "La Cruz 2", "140": "Concón Sur", "297": "Quilpué Gimnasio", "45": "Estación 45", "286": "Escuadrón 1", "283": "Escuadrón 2", "285": "Lagunillas", "105": "Hualpén Price", "104": "Estación 104", "209": "Estación 209", "275": "Centro", "282": "Nueva Chiu Chiu", "176": "Copiapó 2", "219": "Huasco 2", "287": "Cauquenes", "202": "Concón 2", "18": "Padre Las Casas", "169": "Tres Marías", "177": "Colmo", "257": "Cuncumén", "216": "Purén", "217": "Universidad de Talca", "298": "Universidad de Los Lagos", "155": "Quilpué", "174": "Valparaíso", "180": "La Unión", "236": "21 de Mayo", "148": "Urmeneta", "245": "Club de Empleados", "184": "Nueva Aldea", "241": "San Vicente", "114": "Doña Inés"}
COMUNAS = {"Padre las Casas": "Padre Las Casas", "Los Angeles": "Los Ángeles", "Calera": "La Calera"}
# Años en que la serie trae otra unidad con el mismo rótulo. Se descartan
DESCARTES = {(e, a) for e in ("165", "253", "132", "210") for a in range(2010, 2015)}
SIN_UNIDAD = {"114"}
# UTM con un dígito errado en el registro, corregidos a mano y comprobados con la comuna
UTM = {"Estación Rural 1": ("295815", "6371858"), "Estación Ventanas": ("267547", "6374609"), "Estación La Palma": ("293330", "6358631")}


def numero(r: dict[str, str]) -> str:
    return r["url"].rstrip("/").split("/")[-1]


def ubicar(r: dict[str, str], region: shapely.Geometry) -> tuple[float, float]:
    """Usa la coordenada publicada si cae en su región. Si no, la rehace desde el UTM."""
    pruebas = [(float(r["longitud"]), float(r["latitud"]))]
    e, n = (re.sub(r"\D", "", x) for x in r["utm"].split("N")[0].split("E"))
    e, n = UTM.get(r["estacion"], (e, n))
    pares = [(e, n), (n, e), (e, n[:7]), (n[:6], e[:7])]
    for huso in (r["huso"], "19", "18"):
        t = Transformer.from_crs(f"EPSG:327{huso}", "EPSG:4326", always_xy=True)
        pruebas += [t.transform(float(a), float(b)) for a, b in pares]
    if len(e) == 8:
        pruebas.append((-float(n) / 1e6, -float(e) / 1e6))
    for x, y in pruebas:
        if abs(x) < 180 and region.distance(shapely.Point(x, y)) < 0.03:
            return round(x, 4), round(y, 4)
    raise ValueError(r["estacion"])


def principal(fuentes: Path) -> None:
    texto = fuentes.read_text(encoding="utf-8")
    base = json.loads(texto[texto.index("{") : texto.rindex("}") + 1])
    base = {k: base[k] for k in ("vecinos", "regiones", "lagos", "ciudades", "rutas")}
    poligonos = {f["properties"]["n"]: shapely.make_valid(shapely.from_geojson(json.dumps(f["geometry"]))) for f in base["regiones"]["features"]}
    (AQUI / "base.js").write_text("const BASE=" + json.dumps(base, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")

    series: dict[str, list[list[list[float]]]] = defaultdict(lambda: [[], [], [], []])
    descartes = 0
    for r in csv.DictReader((AQUI / "anual.csv").open(encoding="utf-8")):
        c, a = CONTAMINANTES.index(r["contaminante"]), int(r["anio"])
        if c == 2 and ((r["estacion"], a) in DESCARTES or r["estacion"] in SIN_UNIDAD):
            descartes += 1
            continue
        v = float(r["promedio"]) * (PPB if r["unidad"] == "ppb" else 1)
        series[r["estacion"]][c].append([a, round(v, 1), int(r["dias_sobre_limite_diario"] or 0), int(r["validado"] == "si")])
    # El MP2,5 es parte del MP10. Si lo supera en más de 10 %, o promedia menos de 1, el año no sirve
    imposibles = 0
    for v in series.values():
        gruesas = {q[0]: q[1] for q in v[1]}
        sirven = [q for q in v[0] if q[1] >= 1 and q[1] <= 1.1 * gruesas.get(q[0], 1e9)]
        imposibles += len(v[0]) - len(sirven)
        v[0] = sirven
    for r in csv.DictReader((AQUI / "ozono_anual.csv").open(encoding="utf-8")):
        series[r["estacion"]][3].append([int(r["anio"]), round(float(r["percentil_99_ppbv"]) * PPB_O3, 1), int(r["dias_desde_61_ppbv"]), int(r["validado"] == "si")])
    ozono: dict[str, list[float | None]] = defaultdict(lambda: [None] * 12)
    for r in csv.DictReader((AQUI / "ozono_meses.csv").open(encoding="utf-8")):
        ozono[r["estacion"]][int(r["mes"]) - 1] = round(float(r["promedio_2023_2025_ppbv"]) * PPB_O3)
    meses: dict[str, list[float | None]] = defaultdict(lambda: [None] * 12)
    for r in csv.DictReader((AQUI / "mensual_mp25.csv").open(encoding="utf-8")):
        meses[r["estacion"]][int(r["mes"]) - 1] = float(r["promedio_2023_2025"])
    febrero: dict[str, dict[str, int]] = defaultdict(dict)
    for r in csv.DictReader((AQUI / "febrero_mp25.csv").open(encoding="utf-8")):
        febrero[r["estacion"]][r["anio"]] = int(r["promedio"])

    salida = []
    movidas = 0
    for r in csv.DictReader((AQUI / "estaciones.csv").open(encoding="utf-8-sig")):
        i = numero(r)
        if i not in series:
            continue
        region = ROMANOS[r["region_codigo"]]
        x, y = ubicar(r, next(g for n, g in poligonos.items() if region.replace("Metropolitana", "Metropolitana de") in n))
        movidas += abs(x - float(r["longitud"])) > 0.01 or abs(y - float(r["latitud"])) > 0.01
        nombre = NOMBRES.get(i) or re.sub(r"^Estación |\s*\(.*\)", "", r["estacion"]).replace("ChiuChiu", "Chiu Chiu").strip()
        salida.append({"id": i, "n": nombre, "c": COMUNAS.get(r["comuna"], r["comuna"]), "r": region, "x": x, "y": y, "u": r["url"], "s": series[i], **({"m": meses[i]} if i in meses else {}), **({"f": febrero[i]} if i in febrero else {}), **({"o": ozono[i]} if i in ozono else {})})
    salida.sort(key=lambda o: (ORDEN.index(o["r"]), -o["y"]))
    datos = {"corte": "2026-12-28", "descartes": descartes, "movidas": int(movidas), "imposibles": imposibles, "estaciones": salida}
    (AQUI / "datos.json").write_text(json.dumps(datos, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(salida), "estaciones,", descartes, "y", imposibles, "años descartados,", movidas, "coordenadas rehechas")


if __name__ == "__main__":
    principal(Path(sys.argv[1]))
