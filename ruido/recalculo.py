"""Vuelve a calcular los promedios sin usar datos.py y los compara con datos.json.

Uso: python recalculo.py ruido_horas.csv
"""
import collections
import csv
import json
import math
import sys
from datetime import date
from pathlib import Path

d = json.loads((Path(__file__).resolve().parent / "datos.json").read_text(encoding="utf-8"))
caja = collections.defaultdict(list)
for r in csv.DictReader(open(sys.argv[1], encoding="utf-8-sig", newline="")):
    f, h = r["hora"].split("T")
    h, dia = int(h[:2]), date.fromisoformat(f).toordinal()
    e = 10 ** (float(r["dba"]) / 10)
    if 7 <= h <= 22:
        caja[r["id"], 1, dia].append(e)
    else:
        caja[r["id"], 0, dia if h == 23 else dia - 1].append(e)
malas = total = 0
base = date.fromisoformat(d["fechas"][0]).toordinal()
for o in d["estaciones"]:
    for t, minimo in ((0, 6), (1, 12)):
        bien = {k[2]: v for k, v in caja.items() if k[0] == o["id"] and k[1] == t and len(v) >= minimo}
        mio = {k: 10 * math.log10(sum(v) / len(v)) for k, v in bien.items()}
        suyo = {q[0] + base: q[1] for q in o["s"][t]}
        todo = [x for v in bien.values() for x in v]
        total += len(suyo) + 1
        malas += set(mio) != set(suyo) or any(abs(mio[k] - suyo[k]) > .06 for k in suyo)
        malas += abs(10 * math.log10(sum(todo) / len(todo)) - o["p"][t]) > .06
print(total, "promedios revisados,", malas, "diferencias")
sys.exit(bool(malas))
