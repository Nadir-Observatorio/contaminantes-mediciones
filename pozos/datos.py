"""Prepara el arsénico y el nitrato de los pozos de la base nacional de calidad de aguas de la DGA.

Uso: python datos.py calidad_agua_historico.zip [agua-potable-rural.zip]
Escribe datos.json. Después hay que correr comunas.py, que revisa la comuna de cada pozo. Los nombres se arman con datos.py del mapa de ríos, que trabaja sobre la misma base.

El nitrato mezcla unidades. Los códigos 6241 y 6250 traen nitrógeno aunque el rótulo diga NO3, y el 6240 también, salvo 2021 y
los primeros meses de 2022 en el Maule. El 6280 dice nitrógeno amoniacal y trae nitrato como NO3. Todo queda en miligramos de NO3 por litro.
"""

from __future__ import annotations

import difflib
import hashlib
import importlib.util
import json
import math
import re
import sys
import unicodedata
import zipfile
from pathlib import Path
from typing import Any

import pandas as pd
from shapely.geometry import Point, shape

AQUI = Path(__file__).resolve().parent
RIOS = AQUI.parent / "rios" / "datos.py"
DESDE = 2022
N_A_NO3 = 62.0049 / 14.0067
MAXIMO = {"as": 0.01, "no3": 50}
COMUNAS = {"Cagnete": "Cañete", "Chepica": "Chépica", "Colbun": "Colbún", "Combarbala": "Combarbalá", "Concepcion": "Concepción", "Constitucion": "Constitución", "Dognihue": "Doñihue", "Gniquen": "Ñiquén", "Hualagne": "Hualañé", "La Union": "La Unión", "Licanten": "Licantén", "Llay-Llay": "Llay Llay", "Los Angeles": "Los Ángeles", "Machali": "Machalí", "Maipu": "Maipú", "Marchihue": "Marchigüe", "Maria Pinto": "María Pinto", "Montepatria": "Monte Patria", "Mulchen": "Mulchén", "Nueva Toltén": "Toltén", "Olmue": "Olmué", "Osorno\\": "Osorno", "Paihuano": "Paiguano", "Pegnaflor": "Peñaflor", "Pitrufquen": "Pitrufquén", "Puchuncavi": "Puchuncaví", "Puqueldon": "Puqueldón", "Qta. de Tilcoco": "Quinta de Tilcoco", "Quillon": "Quillón", "Quilpue": "Quilpué", "Ranquil": "Ránquil", "Requinoa": "Requínoa", "San Nicolas": "San Nicolás", "Santa Barbara": "Santa Bárbara", "Til-Til": "Tiltil", "Tirua": "Tirúa", "Valparaiso": "Valparaíso", "Vicugna": "Vicuña"}
REGIONES = {"Metropolitana de Santiago": "Metropolitana", "Libertador General Bernardo O'Higgins": "O'Higgins"}
# Lotes en que el 6280 viene en otra unidad, sin forma segura de llevarlo a la común. Región de la base y mes
LOTES_MALOS = {("X Region", "2024-08"), ("VII Region", "2024-09"), ("VIII Region", "2024-09")}
AJUSTES = [
    (re.compile(r"^APR Captacion El Peñon aguas del Valle Ferro(?:nor)? (\d+)$", re.I), r"APR El Peñón, captación \1"),
    (re.compile(r"^APR Captacion El Peñon aguas del Valle Pozo (\d+)$", re.I), r"APR El Peñón, pozo \1"),
    (re.compile(r"Rofriguez- "), "Rodríguez-"), (re.compile(r"\bplanta N1$"), "planta 1"), (re.compile(r"\s*-\s*"), "-"),
]


def modulo_rios() -> Any:
    s = importlib.util.spec_from_file_location("rios_datos", RIOS)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def llano(s: str) -> str:
    s = unicodedata.normalize("NFD", s.lower())
    return re.sub(r"[^a-z0-9]+", " ", "".join(c for c in s if unicodedata.category(c) != "Mn")).strip()


def en_no3(cp: int, anio: int, mes: str, region: str, v: float) -> float | None:
    if cp in (6241, 6250):
        return v * N_A_NO3
    if cp == 6240:
        dudoso = anio == 2021 or (region == "VII Region" and mes < "2022-06" and anio == 2022)
        return None if dudoso else v * N_A_NO3
    if cp == 6280 and anio >= 2022 and (region, mes) not in LOTES_MALOS:
        return v
    return None


def distancia(a: Any, x: float, y: float) -> float:
    return math.hypot((a[0] - x) * 111.32 * math.cos(math.radians(y)), (a[1] - y) * 110.57)


def principal(origen: Path, registro: Path | None) -> None:
    rd = modulo_rios()
    with zipfile.ZipFile(origen) as z, z.open(next(n for n in z.namelist() if n.lower().endswith(".txt"))) as f:
        d = pd.read_csv(f, usecols=[0, 1, 2, 4, 6, 10, 12, 13, 15, 16], low_memory=False)
    d.columns = ["est", "cod", "reg", "com", "cp", "f", "v", "q", "lat", "lon"]
    for c in ("est", "cod", "reg", "com", "f", "q"):
        d[c] = d[c].fillna("").astype(str).str.strip()
    tipos = {e: rd.tipo(e) for e in d.est.unique()}
    d = d[d.est.map(tipos).eq(1) & d.cp.isin([8041, 6240, 6241, 6250, 6280]) & d.v.gt(0) & d.q.isin(["=", "", "<"])].copy()
    d["dt"] = pd.to_datetime(d.f, format="%d-%m-%Y")
    d["rg"] = d.reg.str.split(" - ").str[0]
    d["mes"] = d.dt.dt.strftime("%Y-%m")
    cuenta: dict[str, int] = {}
    a = d[d.cp.eq(8041)].copy()
    ciego = a.q.eq("<") & a.v.gt(MAXIMO["as"])
    cuenta["as_ciegas"] = int((ciego & a.dt.dt.year.ge(DESDE)).sum())
    a = a[~ciego].assign(m="as", val=a.v)
    n = d[d.cp.ne(8041) & d.dt.dt.year.ge(2014)].copy()
    n["val"] = [en_no3(*r) for r in zip(n.cp, n.dt.dt.year, n.mes, n.rg, n.v, strict=True)]
    cuenta["no3_sin_unidad"] = int(n.val.isna().sum())
    cuenta["no3_leidas"] = len(n)
    n = n[n.val.notna() & ~(n.q.eq("<") & n.val.gt(MAXIMO["no3"]))].assign(m="no3")
    d = pd.concat([a, n])
    d["bajo"] = d.q.eq("<")
    d["y"], d["x"] = d.lat.map(rd.grados), d.lon.map(rd.grados)
    fuera = ~(d.y.between(-56, -17.4) & d.x.between(-76, -66.4))
    cuenta["sin_ubicacion"] = int(d[fuera].cod.nunique())
    d = d[~fuera]
    base = json.loads(re.search(r"const BASE\s*=\s*(\{.*\});?\s*$", (AQUI / "base.js").read_text(encoding="utf-8"), re.S)[1])
    regiones = [(f["properties"], shape(f["geometry"])) for f in base["regiones"]["features"]]
    pozos: list[dict[str, Any]] = []
    for cod, g in d.groupby("cod"):
        g = g.sort_values(["dt", "val"])
        p = g.iloc[-1]
        lugar = min(regiones, key=lambda r: r[1].distance(Point(p.x, p.y)))[0]["n"]
        comuna = rd.lugar(p.com.title())
        comuna = COMUNAS.get(comuna, comuna)
        nombre = rd.bautizar(type("P", (), {"t": 1, "est": p.est, "com": p.com}))
        nombre = re.sub(r"^Pozo en .*$", f"Pozo en {comuna}", nombre)
        for patron, cambio in AJUSTES:
            nombre = patron.sub(cambio, nombre)
        s = {}
        for m, h in g.groupby("m"):
            # Una medición por día. Si hay varias, la mediana
            h = h.groupby("dt").agg(val=("val", "median"), bajo=("bajo", "all"))
            s[m] = [[str(t.date()), float(f"{r.val:.3g}"), int(r.bajo)] for t, r in h.iterrows()]
        pozos.append({"id": cod, "n": nombre, "c": comuna, "r": REGIONES.get(lugar, lugar), "x": round(p.x, 4), "y": round(p.y, 4), "apr": int(bool(re.search(r"\bA\.?P\.?R\b|\bAP\b|AGUA POTABLE", p.est, re.I))), "as": s.get("as", []), "no3": s.get("no3", []), "_e": p.est})
    # Los pozos sin nombre público se numeran de norte a sur en su comuna
    pozos.sort(key=lambda p: -p["y"])
    grupos: dict[str, list[dict[str, Any]]] = {}
    for p in pozos:
        grupos.setdefault((p["n"], p["c"]), []).append(p)
    for (nom, _), v in grupos.items():
        if len(v) > 1:
            for i, p in enumerate(v, 1):
                p["n"] = f"{nom}, {i}"
    if registro:
        with zipfile.ZipFile(registro) as z:
            reg = json.loads(z.read(z.namelist()[0]))["features"]
            reg = [f for f in reg if f["geometry"] and f["geometry"]["coordinates"]]
        for p in pozos:
            if not p["apr"]:
                continue
            quiere = llano(re.sub(r"^(APR|POZO)\s*(A\.P\.R\.)?", "", p["_e"]))
            cerca = [(difflib.SequenceMatcher(None, quiere, llano(f["properties"]["Nombre"] or "")).ratio(), f) for f in reg if distancia(f["geometry"]["coordinates"], p["x"], p["y"]) < 8]
            if cerca:
                r, f = max(cerca, key=lambda t: t[0])
                if r >= 0.85:
                    p["_q"] = [f["properties"]["OBJECTID"], f["properties"]["Arranques"], f["properties"]["Ben_est"]]
    salida = {"desde": DESDE, "ultima": str(d.dt.max().date()), "sha256": hashlib.sha256(origen.read_bytes()).hexdigest(), "cuenta": cuenta, "maximo": MAXIMO}
    if registro:
        def sobre(p: dict[str, Any], m: str) -> bool:
            v = [0 if b else x for t, x, b in p[m] if int(t[:4]) >= DESDE]
            return bool(v) and float(pd.Series(v).median()) > MAXIMO[m]
        salida["registro"] = {}
        for m in ("as", "no3"):
            q = [p for p in pozos if p["apr"] and sobre(p, m)]
            unico = {p["_q"][0]: p["_q"][1:] for p in q if "_q" in p}
            salida["registro"][m] = {"apr": len(q), "hallados": sum("_q" in p for p in q), "sistemas": len(unico), "arranques": sum(v[0] or 0 for v in unico.values()), "personas": sum(v[1] or 0 for v in unico.values())}
            for p in q:
                print(m, p["n"], p["c"], p.get("_q"))
    for p in pozos:
        p.pop("_e")
        p.pop("_q", None)
    salida["pozos"] = pozos
    (AQUI / "datos.json").write_text(json.dumps(salida, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(pozos), cuenta, salida["ultima"], salida.get("registro"), (AQUI / "datos.json").stat().st_size)


if __name__ == "__main__":
    principal(Path(sys.argv[1]), Path(sys.argv[2]) if len(sys.argv) > 2 else None)
