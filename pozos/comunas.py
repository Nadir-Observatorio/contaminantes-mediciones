"""Revisa la comuna de cada pozo con sus coordenadas. Se corre después de datos.py y antes de construir.py.

Uso: python comunas.py division_comunas.gpkg

En el registro, la comuna y el lugar de algunos pozos no calzan. Todos quedan con la comuna donde cae su punto.
Es una corrección segura si las dos comunas son vecinas o si el nombre del pozo trae la del lugar.
Si no, o si el nombre trae la comuna del registro, la ubicación queda como dudosa.

Agrega a cada pozo `cr`, la comuna que traía el registro (vacía si no traía), cuando se cambia o hay duda, y `d` igual a 1 cuando hay duda.
Se puede correr más de una vez.
"""
from __future__ import annotations

import json
import re
import sys
import unicodedata
from pathlib import Path
from typing import Any

import geopandas as gpd
from shapely import STRtree
from shapely.geometry import MultiPolygon, Point

AQUI = Path(__file__).resolve().parent
# Nombres como los usa este mapa. El archivo de límites trae Pozo Almonte con el nombre de Tocopilla
POR_CODIGO = {"CL01401": "Pozo Almonte", "CL05502": "La Calera", "CL08301": "Los Ángeles", "CL08206": "Los Álamos", "CL16206": "Ránquil", "CL06204": "Marchigüe", "CL04105": "Paiguano"}
IGUALES = {"marchihue": "marchigue", "paihuano": "paiguano", "llaillay": "llay-llay", "calera": "la-calera", "coihaique": "coyhaique", "aisen": "aysen", "til-til": "tiltil", "treguaco": "trehuaco"}


def simple(s: str) -> str:
    s = "".join(c for c in unicodedata.normalize("NFD", s.lower()) if not unicodedata.combining(c))
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return IGUALES.get(s, s)


def principal(limites: Path) -> None:
    g = gpd.read_file(limites)
    nombre = [POR_CODIGO.get(c, n) for c, n in zip(g.adm3_pcode, g.adm3_name)]
    # El archivo trae astillas de una comuna dentro de otra. Se quitan las partes de menos de 5 hectáreas
    forma = [MultiPolygon([p for p in getattr(q, "geoms", [q]) if p.area > 4.6e-6]) for q in (q if q.is_valid else q.buffer(0) for q in g.geometry)]
    leve, arbol = [q.simplify(.0008) for q in forma], STRtree(forma)
    por = {simple(n): i for i, n in enumerate(nombre)}
    datos: dict[str, Any] = json.loads((AQUI / "datos.json").read_text(encoding="utf-8"))
    pozos = datos["pozos"]
    escrito = {simple(o.get("cr", o["c"])): o.get("cr", o["c"]) for o in pozos if o.get("cr", o["c"])}  # la misma forma de escribir de siempre

    cuenta = {"distintas": 0, "vacias": 0, "dudosas": 0}
    for o in pozos:
        registro = o.pop("cr", o["c"])
        o.pop("d", None)
        p = Point(o["x"], o["y"])
        dentro = arbol.query(p, predicate="within")
        i = int(dentro[0]) if len(dentro) else min(range(len(leve)), key=lambda k: leve[k].distance(p))
        lugar = escrito.get(simple(nombre[i]), nombre[i])
        if not registro:
            o["c"], o["cr"] = lugar, ""
            if o["n"] == "Pozo sin comuna registrada":
                o["n"] = "Pozo en"
            cuenta["vacias"] += 1
            continue
        if simple(registro) not in por:
            raise SystemExit(f"No se reconoce la comuna {registro}")
        j = por[simple(registro)]
        o["c"] = registro
        if i == j:
            continue
        cuenta["distintas"] += 1
        en = [k for k in (i, j) if re.search(rf"\b{re.escape(simple(nombre[k]))}\b", simple(o["n"]))]
        if o["n"].startswith("Pozo en"):  # ese nombre se armó con la comuna del registro y no prueba nada
            en = []
        duda = en == [j] or (en != [i] and leve[i].distance(leve[j]) >= .02)
        o["c"] = lugar
        o["cr"] = registro
        if duda:
            o["d"] = 1
        cuenta["dudosas"] += duda
        print(f"  {'DUDA' if duda else '    '} {o['n']}: {registro} -> {o['c']}")

    # Los pozos sin nombre público se vuelven a numerar de norte a sur en su comuna
    grupos: dict[str, list[dict[str, Any]]] = {}
    for o in pozos:
        if o["n"].startswith("Pozo en"):
            o["n"] = f"Pozo en {o['c']}"
            grupos.setdefault(o["n"], []).append(o)
    for v in grupos.values():
        for k, o in enumerate(sorted(v, key=lambda o: -o["y"]), 1):
            if len(v) > 1:
                o["n"] += f", {k}"
    datos["cuenta"]["comuna"] = cuenta
    (AQUI / "datos.json").write_text(json.dumps(datos, ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")
    print(cuenta)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    principal(Path(sys.argv[1]))
