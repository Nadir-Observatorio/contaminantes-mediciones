"""Recuento del mapa de pozos por otra vía, sin pandas y sin usar datos.py.

Uso: python recalculo.py calidad_agua_historico.zip
Cada medición se redondea a tres cifras, como en el mapa. Con más cifras, APR El Trebal queda en 50,008 de nitrato y pasaría el máximo.
Lee la base línea por línea, vuelve a sacar las medianas y las compara con datos.js.
"""
import csv, io, json, re, sys, zipfile
from collections import Counter, defaultdict
from pathlib import Path
from statistics import median

D = json.loads(re.search(r"\{.*\}", Path(__file__).with_name("datos.js").read_text(encoding="utf-8"), re.S)[0])
MAX = {"as": .01, "no3": 50}
mapa = {p["id"]: p for p in D["pozos"]}
dias = {"as": defaultdict(lambda: defaultdict(list)), "no3": defaultdict(lambda: defaultdict(list))}
MALOS = {("X", 2024, 8), ("VII", 2024, 9), ("VIII", 2024, 9)}
with zipfile.ZipFile(sys.argv[1]) as z, z.open(z.namelist()[0]) as f:
    r = csv.reader(io.TextIOWrapper(f, encoding="utf-8", errors="replace"))
    next(r)
    for x in r:
        cp = x[6].split(".")[0]
        if cp not in ("8041", "6240", "6241", "6250", "6280") or x[1].strip() not in mapa:
            continue
        try:
            v = float(x[12])
        except ValueError:
            continue
        dd, mm, aa = map(int, x[10].strip().split("-"))
        q = x[13].strip()
        if v <= 0 or aa < 2022 or q not in ("=", "", "<"):
            continue
        bajo, reg = q == "<", x[2].strip().split(" ")[0]
        if cp == "8041":
            m = "as"
        else:
            m = "no3"
            if cp == "6280":
                if (reg, aa, mm) in MALOS: continue
            elif cp == "6240" and reg == "VII" and aa == 2022 and mm < 6: continue
            else: v *= 62.0049 / 14.0067
        if bajo and v > MAX[m]: continue
        dias[m][x[1].strip()][(aa, mm, dd)].append((v, bajo))
fallas = 0
for m in ("as", "no3"):
    mio = {}
    for c, d in dias[m].items():
        mio[c] = median(0 if all(b for _, b in l) else float(f"{median(v for v, _ in l):.3g}") for l in d.values())
    suyo = {c: median(0 if b else v for t, v, b in p[m] if int(t[:4]) >= 2022) for c, p in mapa.items() if any(int(t[:4]) >= 2022 for t, _, _ in p[m])}
    sobre = [c for c in mio if mio[c] > MAX[m]]
    dif = [c for c in set(mio) | set(suyo) if c not in mio or c not in suyo or abs(mio[c] - suyo[c]) > .001 * max(mio[c], 1e-9) or (mio[c] > MAX[m]) != (suyo[c] > MAX[m])]
    fallas += len(dif)
    print(m, "medidos", len(mio), "sobre el maximo", len(sobre), "rurales", sum(mapa[c]["apr"] for c in sobre), "una sola", sum(len(dias[m][c]) == 1 for c in sobre), "mediciones", sum(map(len, dias[m].values())), "distintos", len(dif), [(mapa.get(c,{}).get("n"), mio.get(c), suyo.get(c)) for c in dif[:8]])
    print("  ", dict(Counter(mapa[c]["r"] for c in sobre)))
sys.exit(bool(fallas))
