"""Prepara los datos del visor de lagos desde el registro histórico de calidad de aguas de la DGA.

Uso: python datos.py calidad_agua_historico.txt hidro_masas_lacustres.gpkg base_del_visor_de_fuentes.js
Salidas: datos.json y base.js
"""

from __future__ import annotations

import hashlib
import json
import re
import statistics
import sys
import unicodedata
from pathlib import Path

import pandas as pd
import pyogrio
import shapely

AQUI = Path(__file__).resolve().parent
TRANSPARENCIA, FOSFORO = "5180", "6311"
# Estaciones de ríos, esteros y desagües que llevan el nombre de un lago
FUERA = re.compile(r"AFLUENTE|EFLUENTE|\bRIO\b|ESTERO|DESEMBOCADURA|DESAGUE \d|CHAPITO|REGION BIOBIO EN")
NOMBRES = {
    "CONARIPE": "Coñaripe", "PETREL": "El Petrel", "ACULEO": "Aculeo", "ICALMA": "Icalma", "MAULE": "del Maule", "LA LAJA": "La Laja", "GRANDE DE SAN PEDRO": "Grande de San Pedro", "LO MENDEZ": "Lo Méndez",
    "LOS CISNES": "Los Cisnes", "LOS LOBOS": "Los Lobos", "LOS BATROS": "Los Batros", "EL PERRO": "El Perro", "EL ANCHO": "El Ancho", "EL BARRO": "El Barro", "EL PETREL": "El Petrel", "LA POSADA": "La Posada", "LAS PERDICES": "Las Perdices", "LAS TORRES": "Las Torres",
    "GENERAL CARRERA": "General Carrera", "TODOS LOS SANTOS": "Todos los Santos", "TAGUA TAGUA": "Tagua Tagua", "LA PALOMA": "La Paloma", "SAN ANTONIO": "San Antonio", "EL CAMINO": "El Camino", "PUYEHUE REGION BIOBIO": "Puyehue (Biobío)", "VERDE REGION BIOBIO": "Verde (Biobío)",
    "AVENDANO": "Avendaño", "CHUNGARA": "Chungará", "CALAFQUEN": "Calafquén", "COLICO": "Colico", "RINIHUE": "Riñihue", "VICHUQUEN": "Vichuquén", "CAHUIL": "Cáhuil", "GALLETUE": "Galletué", "HUILIPILUN": "Huilipilún", "ESPOLON": "Espolón", "RISOPATRON": "Risopatrón", "LLEULLEU": "Lleu Lleu", "LENCAN": "Lencán", "BUTACO": "Butaco", "ANTIQUINA": "Antiquina", "QUINENCO": "Quiñenco", "TARAHUIN": "Tarahuín", "CABURGA": "Caburgua",
}
# Coordenadas del registro que caen en otro lugar. Se usa la de otra estación de la misma laguna
CORRIGE = {"08810011-5": ("08230004-K", None), "08823010-8": ("08823009-4", None), "08810009-3": ("08810008-5", None)}


def llano(s: str) -> str:
    s = s.upper().replace("Ñ", "\x01")
    return re.sub(r"\s+", " ", "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn").replace("\x01", "N")).strip()


def grados(v: float) -> float:
    e = int(v)
    return round(-(e // 10000 + e // 100 % 100 / 60 + e % 100 / 3600), 5)


def cuerpo(nombre: str) -> str | None:
    s = llano(nombre)
    m = re.match(r"(?:SECTOR BAHIA VICHUQUEN EN )?(LAGO|LAGUNA|EMBALSE) (?:DE |DEL )?(.+)", s)
    if not m or FUERA.search(s):
        return None
    resto = m[2]
    clave = next((k for k in sorted(NOMBRES, key=len, reverse=True) if resto.startswith(k)), resto.split(" ")[0].split("-")[0])
    return f"{ {'LAGO': 'Lago', 'LAGUNA': 'Laguna', 'EMBALSE': 'Embalse'}[m[1]] } {NOMBRES.get(clave, clave.capitalize())}"


def sector(nombre: str, lago: str) -> str:
    s = re.sub(r"\s+", " ", nombre).strip()
    s = re.sub(r"(?i)^(lago|laguna|embalse)\s+", "", s)
    n = len(llano(lago).split(" ", 1)[1].split(" "))
    if s.upper().startswith(("DE ", "DEL ")):
        s = s.split(" ", 1)[1]
    s = " ".join(re.sub(r"[-,]", " ", s).split(" ")[n:]).strip()
    s = re.sub(r"(?i)^(en sector|en|sector|region biobio|santos|carrera)\s+", "", s)
    s = re.sub(r"(?i)^sector\s+", "", s)
    s = re.sub(r"(?i)^biobio\s*", "", s)
    s = re.sub(r"(?i) en lago vichuquen$", "", s)
    s = {"": "Centro", "ZMAX": "Punto más profundo", "Z MAX": "Punto más profundo", "CENTRO DEL LAGO": "Centro"}.get(s.upper(), s)
    s = s.capitalize() if s.isupper() else s
    for a in ("Pucon", "Villarrica", "Ensenada", "Frutillar", "Octay", "Varas", "Coñaripe", "Conaripe", "Licanray", "Futrono", "Riñinahue", "Panguipulli", "Choshuenco", "Colico", "Fuy", "Caulle", "Gaviota", "Entre lagos", "Vichuquen", "Dominguez", "Poza", "Rinihue", "Riñihue", "Enco", "Molco", "Norte", "Sur", "Petrohue", "Margaritas", "Lloles", "Leon", "Machos", "Flaco", "Colorado", "Hosteria", "Peleco", "Manzano", "Vidal", "Guadal", "Fuy", "Nuevo", "Peulla", "Canutillar", "Alarcon", "Blanca", "Molco", "Lloles", "Llolles"):
        s = re.sub(rf"\b{a.lower()}\b", {"Conaripe": "Coñaripe", "Pucon": "Pucón", "Vichuquen": "Vichuquén", "Dominguez": "Domínguez", "Entre lagos": "Entre Lagos", "Rinihue": "Riñihue", "Norte": "norte", "Sur": "sur", "Petrohue": "Petrohué", "Leon": "León", "Hosteria": "hostería", "Machos": "Los Machos", "Flaco": "El Flaco", "Llolles": "Los Llolles", "Colorado": "Colorado"}.get(a, a), s)
    return re.sub(r" 2\b", " (punto nuevo)", s).replace("bahia", "bahía").replace("Bahia", "Bahía").replace("desague", "desagüe").replace("Desague", "Desagüe").replace("puerto", "Puerto").replace("poza", "Poza").replace("los Los", "Los").replace("Los Los", "Los").replace("el El", "El").replace("Pto Sanchez Pto Sanchez", "Puerto Sánchez").replace("Pto ", "Puerto ").replace("Alarcon", "Alarcón").replace("Punto Medio", "Centro").replace("Islas", "Isla").replace("Petrohue", "Petrohué").replace(" (punto nuevo) litoral", ", orilla").replace("Ensenada litoral", "Ensenada, orilla").replace("Entre lagos", "Entre Lagos").replace("Isla Margaritas", "Isla Margarita")


def principal(dga: Path, masas: Path, fuentes: Path) -> None:
    partes = []
    for t in pd.read_csv(dga, dtype=str, chunksize=400_000, encoding="utf-8", encoding_errors="replace", on_bad_lines="skip"):
        partes.append(t[t["COD. PARAMETRO"].str.strip().isin([TRANSPARENCIA, FOSFORO]) & t["ESTACIÓN"].str.contains("LAGO|LAGUNA|EMBALSE", case=False)])
    d = pd.concat(partes)
    d = d.assign(est=d["ESTACIÓN"].str.strip(), cod=d["COD. ESTACIÓN"].str.strip(), p=d["COD. PARAMETRO"].str.strip(), f=pd.to_datetime(d["FECHA MEDICION"].str.strip(), format="%d-%m-%Y"), v=pd.to_numeric(d["VALOR"].str.replace(",", "."), errors="coerce"), bajo=d["CALIDAD"].fillna("").str.strip().eq("<"), reg=d["REGIÓN"].str.split().str[0], x=d.LONGITUD.astype(float).map(grados), y=d.LATITUD.astype(float).map(grados))
    lugar = d.drop_duplicates("cod").set_index("cod")[["x", "y"]]
    d["lago"] = d.est.map({e: cuerpo(e) for e in d.est.unique()})
    d = d[d.lago.notna() & d.v.gt(0)]
    # El fósforo se informó en microgramos hasta 2013 y en miligramos desde 2014
    fos = d.p.eq(FOSFORO)
    viejo = fos & d.f.lt("2014-01-01")
    # Campañas en que el laboratorio no podía medir menos de 100 microgramos: no sirven para lagos
    ciegas = set(zip(d.lago[viejo & d.bajo & d.v.ge(100)], d.f[viejo & d.bajo & d.v.ge(100)], strict=True))
    descartes = viejo & (d.v.lt(0.5) | pd.Series([k in ciegas for k in zip(d.lago, d.f, strict=True)], index=d.index))
    print("descartadas", int(descartes.sum()), "de", int(fos.sum()))
    d = d[~descartes]
    d.loc[d.p.eq(FOSFORO) & d.f.ge("2014-01-01"), "v"] *= 1000
    lagos = []
    for nombre, q in d.groupby("lago"):
        est = []
        for cod, e in q.groupby("cod"):
            o = CORRIGE.get(cod, (cod, None))[0]
            s = {}
            for clave, p in (("t", TRANSPARENCIA), ("p", FOSFORO)):
                s[clave] = []
                for f, w in e[e.p.eq(p)].groupby("f"):
                    v = statistics.median(w.v)
                    s[clave].append([f"{f:%Y-%m-%d}", -round(v, 2) if w.bajo.mean() > 0.5 else round(v, 2)])
            est.append({"cod": cod, "n": sector(e.est.iloc[0], nombre), "x": lugar.x[o], "y": lugar.y[o], **s})
        nt, np_ = sum(len(e["t"]) for e in est), sum(v[0] >= "2014" for e in est for v in e["p"])
        if nt >= 2 or np_ >= 2:
            lagos.append({"n": nombre, "x": round(statistics.median(e["x"] for e in est), 4), "y": round(statistics.median(e["y"] for e in est), 4), "e": est})
    lagos.sort(key=lambda o: -o["y"])
    texto = fuentes.read_text(encoding="utf-8")
    base = json.loads(texto[texto.index("{") : texto.rindex("}") + 1])
    base = {k: base[k] for k in ("vecinos", "regiones", "ciudades", "rutas")}
    corto = {"Aysén del General Carlos Ibáñez del Campo": "Aysén", "Libertador General Bernardo O'Higgins": "O'Higgins", "Metropolitana de Santiago": "Metropolitana"}
    limites = [(f["properties"]["n"], shapely.from_geojson(json.dumps(f["geometry"]))) for f in base["regiones"]["features"]]
    for o in lagos:
        r = min(limites, key=lambda q: q[1].distance(shapely.Point(o["x"], o["y"])))[0]
        o["r"] = corto.get(r, r)
    m = pyogrio.read_dataframe(masas)
    m = m[m.Tipo.isin(["Lago", "Laguna", "Embalse", "Tranque"]) & m.st_area_sh.gt(4e4)].reset_index(drop=True)
    arbol, f = shapely.STRtree(m.geometry.values), []
    usados = set()
    for i, o in enumerate(lagos):
        votos: dict[int, int] = {}
        for e in o["e"]:
            pt = shapely.Point(e["x"], e["y"])
            for j in arbol.query(pt.buffer(0.02)):
                di = pt.distance(m.geometry[j])
                if di < 0.02:
                    votos[j] = votos.get(j, 0) + (3 if di == 0 else 1)
        if votos:
            j = max(votos, key=lambda k: (votos[k], m.st_area_sh[k]))
            usados.add(j)
            o["km2"] = None
            f.append({"type": "Feature", "properties": {"i": i}, "geometry": json.loads(shapely.to_geojson(shapely.set_precision(shapely.simplify(m.geometry[j], 0.0012), 1e-4)))})
        o.pop("km2", None)
    otros = m[(m.st_area_sh > 4e6) & ~m.index.isin(usados)]
    base["lagos"] = {"type": "FeatureCollection", "features": [{"type": "Feature", "properties": {}, "geometry": json.loads(shapely.to_geojson(shapely.set_precision(shapely.simplify(g, 0.003), 1e-3)))} for g in otros.geometry]}
    base["medidos"] = {"type": "FeatureCollection", "features": f}
    (AQUI / "base.js").write_text("const BASE=" + json.dumps(base, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    out = {"lagos": lagos, "descartes": int(descartes.sum()), "fosforo": int(fos.sum()), "sha256": {"dga": hashlib.sha256(dga.read_bytes()).hexdigest()}, "consulta": "2026-12-28"}
    (AQUI / "datos.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(lagos), "lagos", len(f), "con contorno", len(otros), "otros", (AQUI / "base.js").stat().st_size, (AQUI / "datos.json").stat().st_size)


if __name__ == "__main__":
    principal(*(Path(a) for a in sys.argv[1:4]))
