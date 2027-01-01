"""Arma la base unica de Contaminantes. Un lugar, una fecha, un valor y su regla.

Uso: python base.py <carpeta de los mapas> <censo_manzanas_entidades.gpkg> <carpeta lo_que_no_se_mide> <sitios_rsd.xlsx> <decretos.shp> <denuncias_ruido.csv> <AAAA-MM-DD>
Parte de mapas.json, que arma datos.py y ya trae las reglas de cada mapa. Agrega poblacion, agua de la casa, basura, escasez y denuncias de ruido.
Del Censo se leen solo las personas y el origen del agua. El agua no se cruza con ningun contaminante.
"""
from __future__ import annotations

import csv
import json
import re
import sys
import unicodedata
from pathlib import Path
from statistics import median

import geopandas as gpd
import numpy as np
import pandas as pd
import pyogrio
from scipy.spatial import cKDTree
from shapely.geometry import MultiPolygon, Polygon

AQUI = Path(__file__).resolve().parent
TEMAS = ["aire", "ruido", "pozos", "rios", "lagos", "mar", "marea-roja", "salmoneras"]
FUENTES = ["publica", "pozo", "camion", "rio"]


def leer(p: Path) -> dict:
    t = p.read_text(encoding="utf-8")
    return json.JSONDecoder().raw_decode(t[t.index("{"):])[0]


def simple(s: str) -> str:
    s = unicodedata.normalize("NFD", s.lower())
    return re.sub(r"[^a-z0-9]+", "-", "".join(c for c in s if not unicodedata.combining(c)))


def xyz(a: np.ndarray) -> np.ndarray:
    a = np.radians(np.asarray(a, float))
    c = np.cos(a[:, 1])
    return 6371.0088 * np.c_[c * np.cos(a[:, 0]), c * np.sin(a[:, 0]), np.sin(a[:, 1])]


def lejos(gente: np.ndarray, puntos: list, tope: float) -> np.ndarray:
    d, _ = cKDTree(xyz(puntos)).query(xyz(gente))
    return 2 * 6371.0088 * np.arcsin(np.clip(d / 2 / 6371.0088, 0, 1)) > tope


def main() -> int:
    raiz, censo, agua, rsd, shp, den, hoy = Path(sys.argv[1]), sys.argv[2], Path(sys.argv[3]), *sys.argv[4:8]
    tc = leer(AQUI / "mapas.json")
    aire, ruido = leer(raiz / "aire" / "datos.js"), leer(raiz / "ruido" / "datos.js")
    cod = [o["c"] for o in tc["comunas"]]
    pos = {c: i for i, c in enumerate(cod)}

    # ---------- Gente. El punto de partida es una manzana o entidad habitada, la mas cercana a la mediana de la poblacion
    g = pyogrio.read_dataframe(censo, columns=["CUT", "n_per"])
    g = g[g.n_per.fillna(0) > 0].reset_index(drop=True)
    p = g.geometry.representative_point()
    X, w, cut = np.c_[p.x, p.y], g.n_per.to_numpy(float), g.CUT.astype(int).astype(str).str.zfill(5).to_numpy()
    pm = [(o["x"], o["y"]) for o in aire["estaciones"] if any(q[0] >= 2024 for q in o["s"][0])]
    la, lr = lejos(X, pm, 20), lejos(X, [(o["x"], o["y"]) for o in ruido["estaciones"]], 20)
    z = gpd.read_file(shp).to_crs(4326)
    z = z[pd.to_datetime(z.FECHA_CADU) >= hoy]
    z["geometry"] = z.buffer(0)
    j = gpd.sjoin(gpd.GeoDataFrame(geometry=p, crs=4326), z[["NOM_TERRIT", "FECHA_CADU", "geometry"]], predicate="within")
    j = j[~j.index.duplicated()]
    zona = np.array([""] * len(w), dtype=object)
    zona[j.index] = j.NOM_TERRIT
    vence = {n: str(pd.to_datetime(f).date()) for n, f in zip(z.NOM_TERRIT, z.FECHA_CADU)}

    a = pd.read_pickle(agua / "comunal.pkl")
    a["c"] = a.CUT.astype(int).astype(str).str.zfill(5)
    a = a.set_index("c")
    # Denuncias de ruido recibidas por la Superintendencia, 2013 a 2024
    D = {simple(q["comuna"]): int(q["ingresadas"]) for q in csv.DictReader(open(den, encoding="utf-8-sig"), delimiter=";")}
    otro = {"llaillay": "llay-llay", "la-calera": "calera", "tiltil": "til-til", "treguaco": "trehuaco"}
    com = []
    for i, o in enumerate(tc["comunas"]):
        k = np.flatnonzero(cut == o["c"])
        med = []
        for e in (0, 1):
            q = k[np.argsort(X[k, e])]
            med.append(X[q[np.searchsorted(w[q].cumsum(), w[k].sum() / 2)], e])
        f = np.cos(np.radians(med[1]))
        r = k[w[k] >= min(50, w[k].max())]
        m = r[np.argmin(((X[r, 0] - med[0]) * f) ** 2 + (X[r, 1] - med[1]) ** 2)]
        n = w[k].sum()
        pct = lambda v: round(100 * float(w[k][v[k]].sum()) / n, 1)
        s = {q: float(w[k][zona[k] == q].sum()) for q in set(zona[k]) if q}
        e = max(s, key=s.get) if s else None
        geo = MultiPolygon([Polygon(q) for q in o["g"] if len(q) > 3]).buffer(0).simplify(.008)
        cont = [[[round(x, 3), round(y, 3)] for x, y in q.exterior.coords] for q in getattr(geo, "geoms", [geo]) if not q.is_empty]
        com.append({"c": o["c"], "n": o["n"], "r": o["r"], "p": int(n), "x": round(float(X[m, 0]), 4), "y": round(float(X[m, 1]), 4),
                    "la": pct(la), "lr": pct(lr), "a": [int(a.loc[o["c"], f"n_fuente_agua_{q}" if q != "rio" else "n_fuente_agua_rio"]) for q in FUENTES],
                    "e": [e, vence[e], round(100 * s[e] / n)] if e else None, "d": next(D[q] for q in (simple(o["n"]), otro.get(simple(o["n"]), "")) if q in D), "s": o.get("s"), "z": {q: o["t"][q] for q in ("relaves", "celulosa", "mapocho-2026", "viento-y-sol") if q in o["t"]}, "g": cont})  # fmt: skip

    # ---------- Puntos de los mapas, con la regla de cada uno
    P = {t: [q for q in tc["puntos"][t] if not (t == "aire" and q[3] == 0)] for t in TEMAS}

    # En el aire se dice que medida pasa la norma, porque puede ser otra que la del detalle
    M = [("partículas finas", 20), ("MP10", 50), ("dióxido de azufre", 60), ("ozono", 120)]
    E = {o["id"]: o for o in aire["estaciones"]}
    ult = max(q[0] for o in aire["estaciones"] for v in o["s"] for q in v)
    for q in P["aire"]:
        o = E[q[5].split("estacion=")[1].split("&")[0]]
        rec = [max(v, key=lambda z: z[0]) if v else None for v in o["s"]]
        mal = [n for (n, lim), v in zip(M, rec) if v and v[0] >= ult - 2 and (v[1] >= lim if n == "ozono" else v[1] > lim)]
        assert bool(mal) == (q[3] == 2), q
        if mal:
            q[4] += ". Pasa la norma en " + (mal[0] if len(mal) == 1 else ", ".join(mal[:-1]) + " y " + mal[-1])

    # Cada pozo lleva la mediana de arsenico y nitrato desde 2022 y la fecha de la ultima muestra. Cero es bajo lo que el laboratorio mide
    pz = leer(raiz / "pozos" / "datos.js")
    Z = {o["id"]: o for o in pz["pozos"]}
    for q in P["pozos"]:
        o = Z[q[5].split("pozo=")[1]]
        v = [[0 if b else x for t, x, b in o[k] if t >= str(pz["desde"])] for k in ("as", "no3")]
        q.append([median(w) if w else None for w in v] + [max(t for k in ("as", "no3") for t, _, _ in o[k])])
    # A tres decimales, 0,0105 se lee igual que el maximo de 0,01. Ahi va un decimal mas. Y lo que no llega a 0,001 se dice asi
    for q in P["pozos"]:
        v = q[7][0]
        if q[4].startswith("Arsénico, 0,000"):
            q[4] = "Arsénico, menos de 0,001 mg/L"
        elif q[4] == "Arsénico, 0,010 mg/L" and round(v, 4) != .01:
            q[4] = f"Arsénico, {v + 1e-9:.4f} mg/L".replace(".", ",")
    for q in P["pozos"]:
        assert (q[3] == 2) == any(x is not None and x > pz["maximo"][k] for x, k in zip(q[7], ("as", "no3"))), q
    # En el mar solo se compara lo medido desde 2010. Un resultado de los noventa no dice nada de hoy
    mar = {str(e[0]): [(1993 + e[6][0][k] // 2, e[6][0][k + 1]) for k in range(0, len(e[6][0]), 2)] for e in leer(raiz / "mar" / "datos.js")["estaciones"]}
    for q in P["mar"]:
        v = mar[q[5].split("estacion=")[1]]
        w = [x for a, x in v if a >= 2010]
        m = sum(x > 1000 for x in w)
        q[3] = 0 if not w else 2 if m else 1
        q[4] = f"{m} de {len(w)} {'muestra' if len(w) == 1 else 'muestras'} sobre el máximo para bañarse desde 2010, la última en {max(a for a, _ in v)}" if w else f"Sin muestras desde {max(a for a, _ in v)}"

    # ---------- Basura, catastro de 2022
    b = pd.read_excel(rsd, sheet_name="Sitios activos").dropna(subset=["NOMBRE DEL SITIO"])
    b = b[b.Clasificación.isin(["Vertedero", "Relleno Sanitario", "Basural", "Relleno Manual"])]
    P["basura"] = []
    for _, q in b.iterrows():
        y, x = float(q["NORTE"]), float(q["ESTE"])
        if y < -60:  # Diego de Almagro trae latitud y longitud al reves
            x, y = y, x
        sin = str(q["N° Autorización Sanitaria"]).strip().upper() == "NO"
        cie = pd.to_numeric(q["Cierre"], errors="coerce")
        tipo = {"Relleno Sanitario": "Relleno sanitario", "Relleno Manual": "Relleno sanitario manual"}.get(q.Clasificación, q.Clasificación)
        det = ", ".join([*(["sin autorización sanitaria"] if sin else []), *([f"cierre previsto en {int(cie)}"] if 1900 < cie <= 2022 else [])]).capitalize()
        # El nombre oficial a veces trae una empresa. Se usa el tipo y la comuna
        i = pos[str(int(q.COD_COM)).zfill(5)]
        P["basura"].append([f"{tipo} en {com[i]['n']}", round(x, 4), round(y, 4), 0, det, "", i])

    # El catastro no declara licencia. No se entregan sus coordenadas, solo la distancia desde cada comuna
    bx = np.radians(np.array([[q[1], q[2]] for q in P["basura"]]))
    for o in com:
        x, y = np.radians(o["x"]), np.radians(o["y"])
        h = np.sin((bx[:, 1] - y) / 2) ** 2 + np.cos(y) * np.cos(bx[:, 1]) * np.sin((bx[:, 0] - x) / 2) ** 2
        k = 12742 * np.arcsin(np.sqrt(h))
        o["b"] = [[int(j), round(float(k[j]), 1)] for n, j in enumerate(np.argsort(k)) if n == 0 or k[j] <= 200]
    for q in P["basura"]:
        q[1] = q[2] = None

    # ---------- Series. Aire por anio y por mes, ruido por hora
    S = [{"n": o["n"], "c": o["c"], "x": o["x"], "y": o["y"], "s": [[[q[0], q[1], q[3]] for q in v] for v in o["s"][:2]], "m": o.get("m"), "o": o.get("o"), "id": o["id"]} for o in aire["estaciones"]]
    R = [{"n": o["n"], "c": o["c"], "x": o["x"], "y": o["y"], "m": o["m"], "id": o["id"]} for o in ruido["estaciones"]]
    sal = {"hoy": hoy, "ruido_entre": [ruido["fechas"][0], ruido["fechas"][-1]], "fuera": tc["fuera"], "comunas": com, "puntos": P, "aire": S, "ruido": R}
    json.dump(sal, (AQUI / "datos.json").open("w", encoding="utf-8", newline="\n"), ensure_ascii=False, separators=(",", ":"))

    # ---------- La misma base en tablas, para quien quiera usarla
    def tabla(n: str, cab: list, filas: list) -> None:
        with (AQUI / n).open("w", encoding="utf-8-sig", newline="") as f:
            csv.writer(f).writerows([cab, *filas])

    est = {2: "sobre su norma o guia", 1: "bajo su norma o guia", 0: "sin comparar"}
    alerta = {"marea-roja": "microalga muy abundante alguna vez", "salmoneras": "fondo anaerobico alguna vez"}
    res = lambda t, e: (f"con {alerta[t]}" if e == 2 else f"nunca {alerta[t]}".replace(" alguna vez", "")) if e and t in alerta else est[e]
    # La estacion La Serena figura en el registro como de Coquimbo. Se usa la comuna ya revisada de cada punto
    rev = {q[5].split("estacion=")[1].split("&")[0]: com[q[6]]["n"] for q in P["aire"]}
    cut = {simple(o["n"]): o["c"] for o in com}
    # Coordenadas solo donde la fuente declara sus condiciones. Aire, ruido, pozos, rios, lagos y basura van con su comuna
    tabla("lugares.csv", ["tema", "lugar", "comuna", "cut", "longitud", "latitud", "resultado", "detalle"],
          [[t, q[0], com[q[6]]["n"], com[q[6]]["c"], *(("", "") if t not in ("mar", "marea-roja", "salmoneras") else q[1:3]), res(t, q[3]), q[4]] for t, v in P.items() for q in v])
    tabla("aire_por_anio.csv", ["estacion", "comuna", "cut", "medida", "anio", "ug_m3", "validado"],
          [[o["n"], rev.get(o["id"], o["c"]), cut[simple(rev.get(o["id"], o["c"]))], m, *q] for o in S for m, v in zip(("MP2,5", "MP10"), o["s"]) for q in v])
    tabla("comunas.csv", ["cut", "comuna", "region", "personas", "pct_lejos_de_estacion_de_particulas_finas", "pct_lejos_de_estacion_de_ruido", *(f"viviendas_agua_{q}" for q in FUENTES), "denuncias_ruido_2013_2024", "zona_de_escasez", "vence"],
          [[o["c"], o["n"], o["r"], o["p"], o["la"], o["lr"], *o["a"], o["d"], *(o["e"][:2] if o["e"] else ("", ""))] for o in com])
    print({t: len(v) for t, v in P.items()}, len(com), sum(o["p"] for o in com), sum(o["a"][2] for o in com), sum(1 for o in com if o["e"]))
    print("denuncias", sum(o["d"] for o in com), sum(D.values()), "con suelo", sum(bool(o["s"]) for o in com), "con otros mapas", sum(bool(o["z"]) for o in com))
    print("lejos aire", round(sum(o["p"] * o["la"] for o in com) / 100), "lejos ruido", round(sum(o["p"] * o["lr"] for o in com) / 100))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
