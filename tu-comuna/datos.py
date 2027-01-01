"""Junta los doce mapas por comuna y guarda mapas.json.

Uso: python datos.py <carpeta de los mapas> <division_comunas.gpkg>
Cada mapa conserva su propia regla. Un punto en tierra va a la comuna que lo contiene. Un punto en el
mar o en un lago fuera de todo limite va a la mas cercana, hasta 60 km.
"""
from __future__ import annotations

import json
import math
import re
import sys
import unicodedata
from datetime import date, timedelta
from decimal import ROUND_HALF_UP, Decimal
from pathlib import Path
from statistics import median

import geopandas as gpd
from shapely import STRtree
from shapely.geometry import MultiPolygon, Point, Polygon, shape
from shapely.ops import nearest_points, unary_union

AQUI = Path(__file__).resolve().parent
NOMBRES = {"CL06204": "Marchihue", "CL04105": "Paihuano", "CL01401": "Pozo Almonte", "CL05502": "La Calera", "CL08301": "Los Ángeles", "CL08206": "Los Álamos", "CL16206": "Ránquil"}
REGIONES = {"01": "Tarapacá", "02": "Antofagasta", "03": "Atacama", "04": "Coquimbo", "05": "Valparaíso", "06": "O'Higgins", "07": "Maule", "08": "Biobío", "09": "La Araucanía", "10": "Los Lagos", "11": "Aysén", "12": "Magallanes", "13": "Metropolitana", "14": "Los Ríos", "15": "Arica y Parinacota", "16": "Ñuble"}
MESES = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split()
TEMAS = ["aire", "ruido", "viento-y-sol", "relaves", "pozos", "rios", "mapocho-2026", "celulosa", "lagos", "mar", "marea-roja", "salmoneras"]
ESCALA = ["ausente", "rara", "escasa", "regular", "abundante", "muy abundante", "extremadamente abundante", "hiperabundante", "ultraabundante", "megaabundante"]


def simple(s: str) -> str:
    s = unicodedata.normalize("NFD", s.lower())
    return re.sub(r"[^a-z0-9]+", "-", "".join(c for c in s if not unicodedata.combining(c)))


def leer(raiz: Path, *nombres: str, archivo: str = "datos.js") -> dict:
    for n in nombres:
        p = raiz / n / archivo
        if p.is_file():
            t = p.read_text(encoding="utf-8")
            return json.JSONDecoder().raw_decode(t[t.index("{"):])[0]
    raise SystemExit(f"Falta {archivo} de {nombres[0]}")


def num(v: float, n: int = 0) -> str:
    # El 5 final sube, como en los mapas. Python redondea 46,5 a 46
    v = Decimal(str(v)).quantize(Decimal(1).scaleb(-int(n)), ROUND_HALF_UP)
    return f"{v:,.{int(n)}f}".replace(",", "_").replace(".", ",").replace("_", ".")


def cta(n: int, uno: str, mas: str) -> str:
    return f"{num(n)} {uno if n == 1 else mas}"


def lista(v: list[str]) -> str:
    return v[0] if len(v) == 1 else ", ".join(v[:-1]) + (" e " if re.match(r"h?i[^aeo]", v[-1].lower()) else " y ") + v[-1]


def km(a: tuple[float, float], b: tuple[float, float]) -> float:
    q = math.pi / 180
    h = math.sin((b[1] - a[1]) * q / 2) ** 2 + math.cos(a[1] * q) * math.cos(b[1] * q) * math.sin((b[0] - a[0]) * q / 2) ** 2
    return 12742 * math.asin(math.sqrt(h))


class Comunas:
    def __init__(self, ruta: Path) -> None:
        g = gpd.read_file(ruta)
        self.cod = list(g.adm3_pcode)
        self.n = [NOMBRES.get(c, n) for c, n in zip(self.cod, g.adm3_name)]
        self.r = [REGIONES[c[2:4]] for c in self.cod]
        # El archivo trae astillas de una comuna dentro de otra. Se quitan las partes de menos de 5 hectareas
        self.geo = [MultiPolygon([p for p in getattr(q, "geoms", [q]) if p.area > 4.6e-6]) for q in (q if q.is_valid else q.buffer(0) for q in g.geometry)]
        self.lev = [q.simplify(.0008) for q in self.geo]  # para distancias y costa, unos 80 metros de detalle
        self.arbol, self.arbol_lev = STRtree(self.geo), STRtree(self.lev)
        self.por = {simple(n): i for i, n in enumerate(self.n)}
        for c, n in zip(self.cod, g.adm3_name):  # tambien el nombre sin corregir, salvo el de Pozo Almonte, que venia mal
            if c != "CL01401":
                self.por.setdefault(simple(n), self.cod.index(c))
        self.por |= {"llay-llay": self.por["llaillay"], "aysen": self.por["aysen"], "coihaique": self.por["coyhaique"], "aisen": self.por["aysen"], "paiguano": self.por["paihuano"], "marchigue": self.por["marchihue"]}

    def resolver(self, nombre: str, registro: str, x: float, y: float) -> int | None:
        """La comuna del registro y la de las coordenadas a veces no calzan. Si el nombre del punto trae una de las
        dos, se usa esa. Si son vecinas, manda el lugar. Si no, el punto queda fuera."""
        i, j = self.de(x, y), self.por.get(simple(registro)) if registro else None
        if j is None or i is None or i == j:
            return i if i is not None else j
        if not nombre.startswith("Pozo en"):  # esos nombres se armaron con la comuna del registro
            en = [k for k in (i, j) if re.search(rf"\b{re.escape(simple(self.n[k]))}\b", simple(nombre))]
            if len(en) == 1:
                return en[0]
        return i if self.lev[i].distance(self.lev[j]) < .02 else None

    def de(self, x: float, y: float, tope: float = 60) -> int | None:
        p = Point(x, y)
        d = self.arbol.query(p, predicate="within")
        if len(d):
            return int(d[0])
        i = int(self.arbol_lev.nearest(p))
        q = nearest_points(self.lev[i], p)[0]
        return i if km((q.x, q.y), (x, y)) <= tope else None


def rios(d: dict) -> list[dict]:
    """Mediana de los ultimos cinco anios, con la misma regla del mapa de rios."""
    norma = {"cu": .2, "as": .1, "b": .75, "mo": .01, "hg": .001, "cd": .01, "fe": 5, "mn": .2, "so4": 250, "cl": 200, "ce": 750, "ph": 5.5}
    ciego = {m: set(d["ciego"].get(m, [])) for m in d["medidas"]}
    fin, sal = int(d["ultima"][:4]), []
    mitad = lambda v: -v / 2 if v < 0 else v

    def med(v: list[float], m: str) -> float | None:
        s = sorted(v, key=mitad)
        n = len(s)
        c = [s[n // 2]] if n % 2 else s[n // 2 - 1:n // 2 + 1]
        if m != "ph" and any(x < 0 and -x > norma[m] for x in c):
            return None
        return sum(map(mitad, c)) / len(c)

    for o in d["estaciones"]:
        if o["t"]:
            continue
        s, f = 0, []
        for q in o["d"]:
            s += q
            f.append(date(1960, 1, 1) + timedelta(days=s))
        r = {}
        for m, c in zip(d["medidas"], o["v"]):
            if not c:
                continue
            todo, bien = [], []
            for t, x in zip(f, c.split(",")):
                if x and fin - 4 <= t.year <= fin:
                    todo.append(float(x))
                    if t.year * 12 + t.month - 1 not in ciego[m]:
                        bien.append(float(x))
            u = bien if len(bien) >= 3 else todo if len(todo) >= 3 else None
            v = med(u, m) if u else None
            if v is not None:
                r[m] = (v, v < norma[m] if m == "ph" else v > norma[m])
        sal.append({**o, "r": r})
    return sal


def main() -> int:
    raiz, C = Path(sys.argv[1]), Comunas(Path(sys.argv[2]))
    N = len(C.n)
    # puntos por tema: [nombre, x, y, estado, detalle, enlace, comuna]. Estado 2 sobre la referencia, 1 bajo ella, 0 sin comparar
    P: dict[str, list[list]] = {t: [] for t in TEMAS}
    T: dict[int, dict[str, str]] = {i: {} for i in range(N)}

    def poner(t: str, nombre: str, x: float, y: float, est: int, det: str, enl: str, i: int | None = None) -> int | None:
        i = C.de(x, y) if i is None else i
        if i is None:
            print("sin comuna", t, nombre, x, y)
            return None
        P[t].append([nombre, round(x, 4), round(y, 4), est, det, enl, i])
        return i

    def por_comuna(t: str, extra: list) -> dict[int, list]:
        s: dict[int, list] = {}
        for p, e in zip(P[t], extra, strict=True):
            s.setdefault(p[6], []).append((p, e))
        return s

    # ---------- Aire
    d, ex = leer(raiz, "aire"), []
    ult = max(q[0] for o in d["estaciones"] for s in o["s"] for q in s)
    M = [("mp25", "partículas finas", 20, "µg/m³", 1), ("mp10", "MP10", 50, "µg/m³", 0), ("so2", "dióxido de azufre", 60, "µg/m³", 0), ("ozono", "ozono", 120, "µg/m³", 0)]
    for o in d["estaciones"]:
        v = {}
        for (k, n, lim, _, _), s in zip(M, o["s"]):
            if s:
                q = max(s, key=lambda z: z[0])
                v[k] = (q[0], q[1], q[1] >= lim if k == "ozono" else q[1] > lim)
        if not v:
            continue
        rec = {k: q for k, q in v.items() if q[0] >= ult - 2}
        k = "mp25" if "mp25" in rec else next(iter(rec or v))
        a, w, _ = (rec or v)[k]
        nom = next(m for m in M if m[0] == k)
        mal = [m[1] for m in M if m[0] in rec and rec[m[0]][2]]
        det = f"{nom[1][0].upper()}{nom[1][1:]}, {num(w, nom[4] if w < 100 else 0)} {nom[3]} en {a}" + ("" if rec else ". Sin datos después")
        g, j = C.de(o["x"], o["y"]), C.por[simple(o["c"])]
        i = g if g is not None and g != j and simple(C.n[g]) in simple(o["n"]) and simple(C.n[j]) not in simple(o["n"]) else j
        if poner("aire", o["n"], o["x"], o["y"], 2 if mal else 1 if rec else 0, det, f"#medida={k}&estacion={o['id']}" + ("" if a == ult else f"&anio={a}"), i) is not None:
            ex.append((rec, max(q[0] for q in v.values())))
    for i, s in por_comuna("aire", ex).items():
        r = [e[0] for _, e in s if e[0]]
        if not r:
            T[i]["aire"] = f"Se midió hasta {max(e[1] for _, e in s)}. Después no hay datos suficientes."
            continue
        f = []
        for k, n, *_ in M:
            q = [e[k] for e in r if k in e]
            mal = sum(z[2] for z in q)
            if q and (mal or k == "mp25"):
                pasa = "pasaron" if k == "mp25" else "pasó"
                f.append(f"{'Las' if k == 'mp25' else 'El'} {n} {pasa} la norma en " + (f"{mal} de {cta(len(q), 'estación', 'estaciones')}" if len(q) > 1 else "la única estación que las mide" if k == "mp25" else "la única estación que lo mide") if mal else f"Las {n} no pasaron la norma en " + (f"ninguna de las {len(q)} estaciones" if len(q) > 1 else "la única estación que las mide"))
        T[i]["aire"] = ". ".join(f or [f"Hay {cta(len(r), 'estación', 'estaciones')} y nada de lo que miden pasó la norma"]) + f". Se usa el último año de cada estación, desde {ult - 2}."

    # ---------- Ruido
    d, ex = leer(raiz, "ruido"), []
    for o in d["estaciones"]:
        noche = o["p"][0]
        if poner("ruido", o["n"], o["x"], o["y"], 2 if noche > 45 else 1, f"De noche, {num(noche)} dBA en promedio", f"#medida=noche&estacion={o['id']}") is not None:
            ex.append(noche)
    for i, s in por_comuna("ruido", ex).items():
        v = [e for _, e in s]
        T[i]["ruido"] = (f"De noche, la calle suena a {num(v[0])} decibeles en promedio" if len(v) == 1 else f"De noche, las {len(v)} calles medidas suenan entre {num(min(v))} y {num(max(v))} decibeles") + ". La OMS recomienda no pasar de 45. La serie parte en diciembre de 2026."

    # ---------- Viento y sol. La comuna viene en el registro
    d = leer(raiz, "viento_y_sol", "viento-y-sol")
    v: dict[int, list] = {}
    for o in d["parques"]:
        for q in o["m"]:
            i = C.por[simple(q[3])]
            v.setdefault(i, [[], []])[0].append(q[1])
            poner("viento-y-sol", f"Parque {q[0]}", o["x"], o["y"], 0, f"Viento, {num(q[1], q[1] < 10)} MW" if q[1] else "Viento", "", i)
    for k, o in enumerate(d["solares"]):
        i = C.por.get(simple(o["c"])) if o.get("c") else None
        if i is None:
            if o.get("x") is None:
                print("solar sin comuna", o["n"], o.get("c"))
                continue
            i = C.de(o["x"], o["y"])
        v.setdefault(i, [[], []])[1].append(o["mw"])
        if o.get("x") is not None:
            poner("viento-y-sol", o["n"], o["x"], o["y"], 0, f"Sol, {num(o['mw'], o['mw'] < 10)} MW" if o["mw"] else "Sol", "", i)
    for i, (a, b) in v.items():
        T[i]["viento-y-sol"] = "Hay " + lista([t for t in (a and cta(len(a), "parque eólico", "parques eólicos"), b and cta(len(b), "central solar", "centrales solares")) if t]) + "."

    # ---------- Relaves. Solo hay cifras por comuna
    d = leer(raiz, "relaves")
    for o in d["comunas"]:
        i, n = C.cod.index(f"CL{o['c']:05d}"), sum(o["e"])
        f = []
        if n:
            f.append(f"Hay {cta(n, 'depósito', 'depósitos')}" + (f", {cta(o['e'][2], 'abandonado', 'abandonados')}" if o["e"][2] else ", ninguno abandonado" if n > 1 else ""))
            if o["q"][0]:
                f.append(f"{cta(o['q'][0], 'tiene', 'tienen')} una manzana habitada a 100 metros o menos")
        m = o["m"].get("rel")
        if m and m["k"] >= 5:
            f.append(f"El arsénico pasa la guía canadiense en {m['as'][3]} de {m['k']} muestras y el plomo, en {m['pb'][3]}")
        if f:
            T[i]["relaves"] = ". ".join(f) + ("" if not (m and m["k"] >= 5) else ". Se midió el relave y no el suelo de las casas") + "."
            P["relaves"].append(["", o["x"], o["y"], 0, "", "", i])

    # ---------- Pozos
    d, ex, lejos = leer(raiz, "pozos"), [], []
    for o in d["pozos"]:
        r = {}
        for k, lim in d["maximo"].items():
            w = [0 if b else x for t, x, b in o[k] if t >= str(d["desde"])]
            if w:
                r[k] = (median(w), median(w) > lim)
        if not r:
            continue
        k = next((q for q in r if r[q][1]), next(iter(r)))
        val = r[k][0]
        det = f"{'Arsénico' if k == 'as' else 'Nitrato'}, " + ("bajo lo que el laboratorio puede medir" if val == 0 else f"{num(val, 3 if val < .1 else 2 if val < 1 else 1 if val < 10 else 0)} mg/L")
        # El mapa de pozos ya trae la comuna corregida. Los dudosos solo entran si su nombre confirma la del registro
        en_nombre = bool(o.get("d")) and not o["n"].startswith("Pozo en") and re.search(rf"\b{re.escape(simple(o['cr']))}\b", simple(o["n"]))
        i = None if o.get("d") and not en_nombre else C.por[simple(o["cr"] if en_nombre else o["c"])]
        if i is None:
            lejos.append(o["n"])
            continue
        if poner("pozos", o["n"], o["x"], o["y"], 2 if any(q[1] for q in r.values()) else 1, det, ("#medida=nitrato&" if k == "no3" else "#") + f"pozo={o['id']}", i) is not None:
            ex.append(r)
    print("pozos fuera porque registro y lugar no calzan", len(lejos), lejos)
    for i, s in por_comuna("pozos", ex).items():
        f = []
        n1, n2 = ([e[k][1] for _, e in s if k in e] for k in ("as", "no3"))
        if len(n1) == len(n2) and not any(n1 + n2):
            T[i]["pozos"] = ("El único pozo medido no pasa" if len(n1) == 1 else f"Ninguno de los {len(n1)} pozos pasa") + f" el máximo para beber de arsénico ni de nitrato. Mediciones desde {d['desde']}. Es agua del pozo y no de la llave."
            continue
        for k, n in (("as", "arsénico"), ("no3", "nitrato")):
            q = [e[k][1] for _, e in s if k in e]
            if q:
                f.append(f"{sum(q) or 'Ninguno'} de {cta(len(q), 'pozo', 'pozos')} {'tiene' if sum(q) < 2 else 'tienen'} {n} sobre el máximo para beber" if len(q) > 1 else f"El único pozo medido {'tiene' if q[0] else 'no tiene'} {n} sobre el máximo para beber")
        T[i]["pozos"] = ". ".join(f) + f". Mediciones desde {d['desde']}. Es agua del pozo y no de la llave."

    # ---------- Rios
    d, ex = leer(raiz, "rios"), []
    nom = {"cu": "cobre", "as": "arsénico", "b": "boro", "mo": "molibdeno", "hg": "mercurio", "cd": "cadmio", "fe": "fierro", "mn": "manganeso", "so4": "sulfato", "cl": "cloruro", "ce": "sales", "ph": "acidez"}
    fin = int(d["ultima"][:4])
    for o in rios(d):
        if not o["r"]:
            continue
        mal = [k for k in nom if o["r"].get(k, (0, False))[1]]
        k = next((q for q in ("as", "cu", "mn", *nom) if q in mal), "as" if "as" in o["r"] else next(iter(o["r"])))
        if poner("rios", o["n"], o["x"], o["y"], 2 if mal else 1, ("Pasa la norma de riego en " + lista([nom[q] for q in mal])) if mal else "Bajo la norma de riego en lo medido", f"#medida={k}&hasta={fin}&cuenca={o['k']}&estacion={o['c']}") is not None:
            ex.append(mal)
    for i, s in por_comuna("rios", ex).items():
        n, mal = len(s), sum(bool(e) for _, e in s)
        c = sorted(((sum(k in e for _, e in s), k) for k in nom), key=lambda q: -q[0])
        que = lista([nom[k] for q, k in c if q][:3]) if mal else ""
        mas = " y otros" if sum(q > 0 for q, _ in c) > 3 else ""
        if mas:
            que = ", ".join([nom[k] for q, k in c if q][:3])
        T[i]["rios"] = ((f"{mal} de {n} puntos pasan" if mal > 1 else f"1 de {n} puntos pasa") if n > 1 and mal else f"Ninguno de los {n} puntos pasa" if n > 1 else "El único punto medido pasa" if mal else "El único punto medido no pasa") + f" la norma de riego{' en ' + que + mas if mal else ''}. Mediciones de {fin - 4} a {fin}." + (" Parte puede ser natural." if mal else "")

    # ---------- Mapocho 2026. Los puntos estan en textos.js
    t = (raiz / ("mapocho_2026" if (raiz / "mapocho_2026").is_dir() else "mapocho-2026") / "textos.js").read_text(encoding="utf-8")
    for k, n, x, y in re.findall(r'\{k: "([^"]+)", n: "[^"]+", t: "([^"]+)".*?x: (-[\d.]+), y: (-[\d.]+)', t):
        poner("mapocho-2026", n, float(x), float(y), 0, "Punto de control", f"#punto={k}")
    for i in {p[6] for p in P["mapocho-2026"]}:
        n = sum(p[6] == i for p in P["mapocho-2026"])
        T[i]["mapocho-2026"] = f"Aquí están {'los' if n == 7 else f'{n} de los'} 7 puntos que siguen los derrames de noviembre y diciembre de 2026." if n > 1 else "Aquí está 1 de los 7 puntos que siguen los derrames de noviembre y diciembre de 2026."

    # ---------- Celulosa
    d = leer(raiz, "celulosa")
    for o in d["plantas"]:
        i = C.por[simple(o["com"])]
        poner("celulosa", f"Planta {o['n']}", o["x"], o["y"], 0, f"Descarga en {'el mar' if o['r'] == 'Mar' else ('la ' if o['r'].startswith('Cuenca') else 'el ') + o['r'][0].lower() + o['r'][1:]}", "#plantas=sulfato", i)
        T[i]["celulosa"] = f"Funciona la planta {o['n']}. El mapa muestra lo que declara descargar al agua."
    est: dict[int, int] = {}
    for o in d["estaciones"]:
        i = poner("celulosa", o["n"], o["x"], o["y"], 0, "Agua del río Cruces", "")
        est[i] = est.get(i, 0) + 1
    for i, n in est.items():
        T[i]["celulosa"] = (T[i].get("celulosa", "") + f" Hay {cta(n, 'punto', 'puntos')} donde se mide el agua del río Cruces.").strip()

    # ---------- Lagos
    d = leer(raiz, "lagos")
    v = {}
    for o in d["lagos"]:
        w = [abs(x) for e in o["e"] for f, x in e["t"] if f >= "2021"]
        if not w:
            continue
        m = median(w)
        for i in {C.de(e["x"], e["y"]) for e in o["e"]}:
            e = next(e for e in o["e"] if C.de(e["x"], e["y"]) == i)
            poner("lagos", o["n"], e["x"], e["y"], 0, f"Se ve hasta {num(m, 1)} metros", f"#lago={simple(o['n'])}", i)
            v.setdefault(i, []).append((o["n"], m))
    for i, s in v.items():
        s.sort(key=lambda q: q[1])
        T[i]["lagos"] = (f"En {'la' if s[0][0].startswith('Laguna') else 'el'} {s[0][0][0].lower() + s[0][0][1:]} se ve hasta {num(s[0][1], 1)} metros bajo el agua" if len(s) == 1 else f"Se miden {len(s)} lagos o lagunas. Se ve desde {num(s[0][1], 1)} hasta {num(s[-1][1], 1)} metros bajo el agua") + ". Es la mediana desde 2021."

    # ---------- Mar. Bacterias fecales, el unico dato con norma chilena
    d, ex = leer(raiz, "mar"), []
    for cod, n, x, y, b, r, s in d["estaciones"]:
        w = [(1993 + s[0][k] // 2, s[0][k + 1]) for k in range(0, len(s[0]), 2)]
        if x is None or not w:
            continue
        fuera = d["cuerpos"][b] == "Bahía Fildes"
        if fuera:
            continue
        a = max(q[0] for q in w)
        if poner("mar", f"{d['cuerpos'][b]}, {n}", x, y, 0, f"{sum(q[1] > 1000 for q in w)} de {cta(len(w), 'muestra', 'muestras')} sobre el máximo para bañarse", f"#estacion={cod}") is not None:
            ex.append((w, a))
            P["mar"][-1][3] = 2 if any(q[1] > 1000 for q in w) else 1
    for i, s in por_comuna("mar", ex).items():
        w = [q for _, e in s for q in e[0]]
        a0, a1, mal = min(q[0] for q in w), max(q[0] for q in w), sum(q[1] > 1000 for q in w)
        ul = [q for q in w if q[0] >= 2010]
        T[i]["mar"] = f"{num(mal) if mal else 'Ninguna'} de {cta(len(w), 'muestra', 'muestras')} {'tuvo' if mal < 2 else 'tuvieron'} más bacterias fecales que el máximo para bañarse, entre {a0} y {a1}" + (f". Desde 2010 fueron {sum(q[1] > 1000 for q in ul)} de {num(len(ul))}" if ul and len(ul) < len(w) else "") + "."

    # ---------- Marea roja, Alexandrium catenella
    d, ex = leer(raiz, "marea_roja", "marea-roja"), []
    for o in d["estaciones"]:
        s, w = 0, []
        for j, q in enumerate(o["d"]):
            s += q
            c = o["v"][j * 7]
            if c != "-":
                w.append((date(2006, 1, 1) + timedelta(days=s), int(c)))
        if not w:
            continue
        m = max(q[1] for q in w)
        if poner("marea-roja", f"Estación {o['n']}", o["x"], o["y"], 2 if m >= 5 else 1, f"Lo más alto, {ESCALA[m]}", f"#estacion={o['n']}") is not None:
            ex.append(w)
    for i, s in por_comuna("marea-roja", ex).items():
        w = [q for _, e in s for q in e]
        alto = [q[0] for q in w if q[1] >= 5]
        T[i]["marea-roja"] = f"Se vigila en {cta(len(s), 'estación', 'estaciones')}. La microalga " + (f"estuvo muy abundante o más en {cta(len({q.year for q in alto}), 'año', 'años')}. La última vez fue en {MESES[max(alto).month - 1]} de {max(alto).year}" if alto else f"no ha llegado a muy abundante desde {min(q[0] for q in w).year}") + "."

    # ---------- Salmoneras. La comuna viene en el registro
    d, ex = leer(raiz, "salmoneras"), []
    for c, x, y, r, m, b, a, s, o in d["centros"]:
        v = [int(q) for q in s if q != "-"] if s else []
        if poner("salmoneras", f"Centro {c}", x, y, (2 if sum(v) else 1) if v else 0, f"Fondo anaeróbico en {sum(v)} de {cta(len(v), 'resultado', 'resultados')}" if v else "Sin resultados del fondo", f"#centro={c}", C.por[simple(d["comunas"][m])]) is not None:
            ex.append(v)
    for i, s in por_comuna("salmoneras", ex).items():
        n, mal = sum(bool(e) for _, e in s), sum(sum(e) > 0 for _, e in s)
        T[i]["salmoneras"] = f"Hay {cta(len(s), 'concesión', 'concesiones')} de salmones. " + (f"De {cta(n, 'centro', 'centros')} con resultados entre 2015 y 2024, en {mal or 'ninguno'} el fondo salió anaeróbico alguna vez." if n > 1 else f"El único centro con resultados {'tuvo' if mal else 'no tuvo'} el fondo anaeróbico." if n else "Ninguna tiene resultados del fondo en los informes leídos.")

    # ---------- Suelo de Rancagua y alrededores, 2012 y 2013. Va aparte de los mapas, con el total y las que pasan del piso
    suelo: dict[int, list[int]] = {}
    d = leer(raiz, "relaves", archivo="suelo.js")
    for q in d["puntos"]:
        s = suelo.setdefault(C.por[simple(q["n"])], [0, 0])
        s[0] += 1
        s[1] += q["as"] > d["piso"]

    # ---------- Costa, para no decir que falta el mar tierra adentro
    vecinos = json.loads(re.search(r"\{.*\}", (raiz / "ruido" / "base.js").read_text(encoding="utf-8"), re.S)[0])["vecinos"]
    borde = unary_union([q.buffer(.002).simplify(.001) for q in C.lev]).boundary
    fuera = unary_union([shape(f["geometry"]).buffer(0) for f in vecinos["features"]]).buffer(.06).simplify(.01)
    costa = borde.difference(fuera)
    marina = [C.lev[i].buffer(.004).intersection(costa).length > .03 for i in range(N)]

    # ---------- Lo que falta y lo mas cercano
    F: dict[int, list] = {i: [] for i in range(N)}
    for t in ("aire", "ruido", "pozos", "rios", "mar"):
        v = [p for p in P[t] if not (t == "aire" and p[3] == 0)]
        arb = STRtree([Point(p[1], p[2]) for p in v])
        for i in range(N):
            if t in T[i] or t == "mar" and not marina[i]:
                continue
            j = int(arb.nearest(C.lev[i]))
            a, b = nearest_points(C.lev[i], Point(v[j][1], v[j][2]))
            F[i].append([t, round(km((a.x, a.y), (b.x, b.y))), v[j][0], C.n[v[j][6]], v[j][5]])

    # ---------- Dibujo. Contorno simplificado segun el tamano de cada comuna
    sal = []
    for i in range(N):
        g = C.geo[i].simplify(math.sqrt(C.geo[i].area) / 140)
        p = sorted((q for q in getattr(g, "geoms", [g]) if not q.is_empty), key=lambda q: -q.area)
        f = [[[round(x, 4), round(y, 4)] for x, y in q.exterior.coords] for q in p if q.area > p[0].area * .003][:20]
        sal.append({"c": C.cod[i][2:], "n": C.n[i], "r": C.r[i], "t": T[i], "f": F[i], "g": f} | ({"s": suelo[i]} if i in suelo else {}))
    puntos = {t: [p for p in P[t] if p[0]] for t in TEMAS}
    json.dump({"fuera": len(lejos), "comunas": sal, "puntos": puntos}, (AQUI / "mapas.json").open("w", encoding="utf-8", newline="\n"), ensure_ascii=False, separators=(",", ":"))
    for t in TEMAS:
        print(f"{t}: {len(puntos[t])} puntos, {sum(t in q for q in T.values())} comunas")
    print("con algo", sum(bool(q) for q in T.values()), "costeras", sum(marina))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
