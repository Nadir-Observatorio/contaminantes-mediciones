"""Prepara los datos del visor de celulosa y río Cruces.

Entradas: calidad_agua_historico.txt (DGA), cisnes.csv y descargas.csv. Salida: datos.json
Uso: python datos.py calidad_agua_historico.txt
"""

from __future__ import annotations

import csv
import hashlib
import json
import sys
from pathlib import Path

import pandas as pd

AQUI = Path(__file__).resolve().parent
# Código DGA, nombre público y tramo (0 río arriba de la descarga, 1 río abajo, 2 en el humedal, con mareas)
ESTACIONES = [
    ("10130002-1", "Antes de Loncoche", 0),
    ("10134004-K", "Bocatoma de la planta", 0),
    ("10134001-5", "Rucaco", 1),
    ("10134006-6", "Aguas abajo de Rucaco", 1),
    ("10134003-1", "Cahuincura", 1),
    ("10135002-9", "San Luis de Alba", 1),
    ("10139000-4", "Punucapa", 2),
]
MEDIDAS = {"5020": "conductividad", "6341": "sulfato", "6182": "cloruro"}
CARGAS = ["sulfato", "cloruro", "solidos", "fosforo", "nitrogeno"]
# Identificador de ventanilla, planta, comuna, receptor, latitud, longitud
PLANTAS = [
    (85016, "Licancel", "Licantén", "Río Mataquito", -34.98793, -72.0203),
    (2396, "Constitución", "Constitución", "Mar", -35.32582, -72.41328),
    (85017, "Nueva Aldea", "Ránquil", "Mar", -36.65991, -72.47192),
    (2397, "Arauco", "Arauco", "Mar", -37.20621, -73.22433),
    (3216, "Laja", "Laja", "Río Biobío", -37.28573, -72.71245),
    (3522, "Santa Fe", "Nacimiento", "Río Biobío", -37.51416, -72.6506),
    (322488, "Pacífico", "Collipulli", "Cuenca del Biobío", -37.79135, -72.47882),
    (85018, "Valdivia", "Mariquina", "Río Cruces", -39.56067, -72.90274),
]


def grados(v: float) -> float:
    e = int(v)
    return round(-(e // 10000 + e // 100 % 100 / 60 + e % 100 / 3600), 5)


def principal(dga: Path) -> None:
    cods = {e[0] for e in ESTACIONES}
    partes = []
    for t in pd.read_csv(dga, dtype=str, chunksize=400_000, encoding="utf-8", encoding_errors="replace", on_bad_lines="skip"):
        partes.append(t[t["COD. ESTACIÓN"].str.strip().isin(cods) & t["COD. PARAMETRO"].str.strip().isin(MEDIDAS)])
    d = pd.concat(partes)
    d = d.assign(cod=d["COD. ESTACIÓN"].str.strip(), m=d["COD. PARAMETRO"].str.strip().map(MEDIDAS), f=pd.to_datetime(d["FECHA MEDICION"].str.strip(), format="%d-%m-%Y"), v=pd.to_numeric(d["VALOR"].str.replace(",", "."), errors="coerce"), bajo=d["CALIDAD"].fillna("").str.strip().eq("<"))
    d = d[d.v.notna() & (d.v > 0)].drop_duplicates(["cod", "m", "f"])
    est = []
    for cod, nombre, tramo in ESTACIONES:
        q = d[d.cod.eq(cod)]
        x, y = grados(float(q.LONGITUD.iloc[0])), grados(float(q.LATITUD.iloc[0]))
        s = {}
        for m in MEDIDAS.values():
            w = q[q.m.eq(m)].sort_values("f")
            s[m] = [[f"{f:%Y-%m-%d}", -v if b else v] for f, v, b in zip(w.f, w.v.round(3), w.bajo, strict=True)]
        est.append({"cod": cod, "n": nombre, "x": x, "y": y, "t": tramo, "s": s})
    cis = [int(v) for f in list(csv.reader((AQUI / "cisnes.csv").open(encoding="utf-8")))[1:] for v in f[1:13]]
    t = {}
    for f in csv.DictReader((AQUI / "descargas.csv").open(encoding="utf-8")):
        t[int(f["id_ventanilla"]), int(f["anio"]), f["contaminante"]] = float(f["toneladas"])
    plantas = [{"n": n, "com": c, "r": r, "x": x, "y": y, "t": {k: [t.get((i, a, k)) for a in range(2006, 2025)] for k in CARGAS}} for i, n, c, r, y, x in PLANTAS]
    out = {"estaciones": est, "cisnes": cis, "plantas": plantas, "sha256": {"dga": hashlib.sha256(dga.read_bytes()).hexdigest()}, "consulta": "2026-12-28"}
    (AQUI / "datos.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    for e in est:
        print(e["n"], e["x"], e["y"], {k: len(v) for k, v in e["s"].items()})


if __name__ == "__main__":
    principal(Path(sys.argv[1]))
