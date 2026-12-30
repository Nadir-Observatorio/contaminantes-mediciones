"""Arma index.html, la portada, con los datos de cada mapa.

Uso: python portada.py [carpeta donde están los mapas]
Lee el datos.js de cada mapa, vuelve a contar lo que dice cada título y se detiene si algo no calza.
"""
from __future__ import annotations

import json
import re
import sys
from collections import defaultdict
from datetime import date, timedelta
from pathlib import Path
from statistics import median

AQUI = Path(__file__).resolve().parent
MESES = ("enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre")


def buscar(raiz: Path, *nombres: str) -> dict:
    for n in nombres:
        p = raiz / n / "datos.js"
        if p.is_file():
            t = p.read_text(encoding="utf-8")
            return json.JSONDecoder().raw_decode(t[t.index("{"):])[0]
    raise SystemExit(f"Falta datos.js de {nombres[0]}")


def comprobar(nombre: str, valor: object, esperado: object) -> None:
    if valor != esperado:
        raise SystemExit(f"{nombre}: el título dice {esperado} y los datos dan {valor}")
    print(f"  {nombre}: {valor}")


# Grupos de regiones de los pozos, de norte a sur
ZONA = {r: i for i, g in enumerate((("Arica y Parinacota", "Tarapacá", "Antofagasta"), ("Atacama", "Coquimbo", "Valparaíso"), ("Metropolitana", "O'Higgins", "Maule"), ("Ñuble", "Biobío", "La Araucanía", "Los Ríos", "Los Lagos", "Aysén", "Magallanes"))) for r in g}


def mitad(v: float) -> float:
    return -v / 2 if v < 0 else v


def main() -> int:
    raiz = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else (AQUI.parent if (AQUI.parent / "rios").is_dir() else AQUI)
    P: dict[str, list] = {}

    d = buscar(raiz, "aire")
    v = [(o, q) for o in d["estaciones"] for q in o["s"][0] if q[0] == 2026]
    P["aire"] = sorted(([o["n"] if o["n"].startswith(o["c"]) else f'{o["c"]}, {o["n"]}', round(o["y"], 2), q[1]] for o, q in v), key=lambda q: -q[1])
    comprobar("aire", (sum(q[2] > 20 for q in P["aire"]), len(P["aire"])), (29, 91))

    d = ruido = buscar(raiz, "ruido")
    P["ruido"] = [[o["n"] if o["n"] == o["c"] else f'{o["c"]}, {o["n"]}', *o["p"]] for o in d["estaciones"]]
    comprobar("ruido", (sum(q[1] > 45 for q in P["ruido"]), len(P["ruido"])), (17, 17))

    d = buscar(raiz, "viento_y_sol", "viento-y-sol")
    P["sol"] = [[o["n"], o["mw"]] for o in sorted(d["solares"], key=lambda o: -(o.get("y") or -99))]
    P["viento"] = [[m[0], m[1]] for o in sorted(d["parques"], key=lambda o: -o["y"]) for m in o["m"]]
    comprobar("viento y sol", (len(P["sol"]), len(P["viento"])), (764, 68))

    d = buscar(raiz, "relaves")
    P["relaves"] = [[c["n"], *c["e"], c["r"]] for c in sorted(d["comunas"], key=lambda c: -c["y"]) if sum(c["e"])]
    comprobar("relaves", (sum(sum(c[1:5]) for c in P["relaves"]), sum(c[3] for c in P["relaves"])), (811, 348))

    d = buscar(raiz, "pozos")
    P["pozos"] = []
    for o in d["pozos"]:
        w = [0 if b else x for t, x, b in o["as"] if t >= "2022"]
        if w:
            P["pozos"].append([o["n"], o["y"], round(median(w), 5), ZONA[o["r"]]])
    P["pozos"].sort(key=lambda q: -q[1])
    for q in P["pozos"]:
        q[1] = round(q[1], 2)
    comprobar("pozos", (sum(q[2] > .01 for q in P["pozos"]), len(P["pozos"])), (57, 839))

    d = buscar(raiz, "rios")
    k, P["rios"] = d["medidas"].index("as"), []
    for o in d["estaciones"]:
        if o["t"] or not o["v"][k]:
            continue
        s, w = 0, []
        for paso, x in zip(o["d"], o["v"][k].split(",")):
            s += paso
            if x and 2021 <= (date(1960, 1, 1) + timedelta(days=s)).year <= 2025:
                w.append(float(x))
        if len(w) >= 3:
            w.sort(key=mitad)
            n = len(w)
            c = [w[n // 2]] if n % 2 else w[n // 2 - 1:n // 2 + 1]
            if not any(x < 0 and -x > .1 for x in c):
                P["rios"].append([o["n"], round(o["y"], 2), round(sum(map(mitad, c)) / len(c), 4)])
    P["rios"].sort(key=lambda q: -q[1])
    comprobar("rios", (sum(q[2] > .1 for q in P["rios"]), len(P["rios"])), (40, 368))

    d = buscar(raiz, "mapocho_2026", "mapocho-2026")
    comprobar("mapocho", max(q[1] for q in d["faena"]["cu"]["9-28"]), 180)

    d = buscar(raiz, "celulosa")
    P["cisnes"] = d["cisnes"]
    prom = lambda a: round(sum(d["cisnes"][(a - 2000) * 12:(a - 1999) * 12]) / 12)
    comprobar("cisnes", (prom(2003), prom(2005)), (5724, 553))

    d = buscar(raiz, "lagos")
    P["lagos"] = []
    for o in d["lagos"]:
        w = [abs(x) for e in o["e"] for f, x in e["t"] if f >= "2021"]
        if w:
            P["lagos"].append([o["n"], round(o["y"], 2), round(median(w), 2)])
    P["lagos"].sort(key=lambda q: -q[1])
    comprobar("lagos", (sum(q[2] < 1.5 for q in P["lagos"]), len(P["lagos"])), (18, 64))

    d = buscar(raiz, "mar")
    def bacterias(a0: int, a1: int) -> tuple[int, int]:
        w = [s[0][i + 1] for *_, s in d["estaciones"] for i in range(0, len(s[0]), 2) if a0 <= 1993 + s[0][i] // 2 <= a1]
        return sum(x > 1000 for x in w), len(w)
    P["mar"] = [[a, *bacterias(a, a + 2)] for a in (1993, 2015)]
    comprobar("mar", [round(100 * s / n) for _, s, n in P["mar"]], [10, 1])

    d = buscar(raiz, "marea_roja", "marea-roja")
    celda: dict[tuple[int, int], int] = defaultdict(lambda: -1)
    norte = set()
    for o in d["estaciones"]:
        s = 0
        for j, paso in enumerate(o["d"]):
            s += paso
            x = o["v"][j * 7]
            if x == "-":
                continue
            a = (date(2006, 1, 1) + timedelta(days=s)).year
            f = (a, round(-o["y"] * 4))
            celda[f] = max(celda[f], int(x))
            if int(x) >= 5 and o["y"] > -43:
                norte.add(a)
    P["marea"] = [[a, f / 4, x] for (a, f), x in sorted(celda.items())]
    comprobar("marea roja", sorted(norte), [2016])

    d = buscar(raiz, "salmoneras")
    P["fondo"] = []
    for c in d["centros"]:
        s = [x for x in (c[7] or "") if x != "-"]
        if len(s) >= 4:
            P["fondo"].append([d["comunas"][c[4]], c[1], c[2], s.count("1"), len(s)])
    P["fondo"].sort(key=lambda q: -q[2])
    P["fondo"] = [[n, a, k] for n, _, _, a, k in P["fondo"]]
    comprobar("salmoneras", (sum(q[1] >= 2 for q in P["fondo"]), len(P["fondo"])), (57, 261))

    t = (AQUI / "portada_plantilla.html").read_text(encoding="utf-8")
    noches = sorted({q[0] for o in ruido["estaciones"] for q in o["s"][0]})
    a, b = (date.fromisoformat(ruido["fechas"][k]) for k in (noches[0], noches[-1]))
    meses = MESES[a.month - 1] if a.month == b.month else f"{MESES[a.month - 1]} a {MESES[b.month - 1]}"
    if "<!--NOCHES-->" not in t:
        raise SystemExit("La plantilla no tiene la marca de las noches de ruido")
    t = t.replace("<!--NOCHES-->", f"{len(noches)} noches, de {meses}")
    datos = json.dumps(P, ensure_ascii=False, separators=(",", ":"))
    if "/*DATOS*/" not in t:
        raise SystemExit("La plantilla no tiene la marca de los datos")
    (AQUI / "index.html").write_text(t.replace("/*DATOS*/", datos.replace("</", "<\\/")), encoding="utf-8", newline="\n")
    print(f"  Portada lista, {(AQUI / 'index.html').stat().st_size // 1024} KB")
    return 0


if __name__ == "__main__":
    sys.exit(main())
