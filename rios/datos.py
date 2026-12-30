"""Prepara la base nacional de calidad de aguas de la DGA para el visor.

Entrada: calidad_agua_historico.zip, tal como se descarga de https://mapas2.mop.gob.cl/. Salida: datos.json.
Cada muestra guarda doce medidas, en ríos (0), pozos y vertientes (1) y lagos (2). Un valor negativo significa "menos de", con el límite de detección.
"""

from __future__ import annotations

import hashlib
import json
import re
import sys
import zipfile
from pathlib import Path
from typing import Any

import pandas as pd

AQUI = Path(__file__).resolve().parent
MEDIDAS = {"cu": 8145, "as": 8041, "b": 6100, "fe": 8203, "mn": 8281, "so4": 6341, "cl": 6182, "ce": 5020, "ph": 6020, "mo": 8320, "hg": 8303, "cd": 8103}
NORMA = {"cu": 0.2, "as": 0.1, "b": 0.75, "fe": 5, "mn": 0.2, "so4": 250, "cl": 200, "ce": 750, "mo": 0.01, "hg": 0.001, "cd": 0.01}
TIPOS = [
    (2, re.compile(r"^(LAGO|LAGUNA|EMBALSE|TRANQUE|PLAYA PAULA EN LAGO)\b", re.I)),
    (1, re.compile(r"\b(POZO|APR|A\.P\.|AP|NORIA|SONDAJE|VERTIENTE|TERMAS|BAÑOS|JICA)\b|^(LLUTA|CABUZA|VICUNA|ARIQUILDA|MULLAY|CANCHONES|CUMINALLA|TUCUCARO) ?[NV]?", re.I)),
    (0, re.compile(r"^(RIO|RÍO|R\.|ESTERO|EST\.|ARROYO|QUEBRADA|QDA|ZANJON|CANAL|DESAG[UÜ]E LAG|DESEMBOCADURA RIO|PRETIL DOH RIO)", re.I)),
]
INICIO = pd.Timestamp("1960-01-01")
MENORES = {"en", "antes", "de", "del", "junta", "despues", "después", "con", "la", "las", "los", "el", "y", "a", "al", "ante", "bajo", "entre", "desembocadura", "puente", "camino", "sector", "desde", "hasta", "arriba", "abajo", "aguas", "confluencia", "ruta", "faena", "minera", "canal", "bocatoma", "vertedero", "desagüe", "desague", "embalse", "salida", "entrada", "metros", "planta", "hidroeléctrica", "afluente", "descarga", "celulosa", "mineros", "minero"}
TILDES = {"Rio": "Río", "Rios": "Ríos", "Limite": "límite", "Region": "región", "Paicavi": "Paicaví", "Jose": "José", "desague": "desagüe", "Peru-Bolivia": "Perú-Bolivia", "Chungara": "Chungará", "Vitor": "Vítor", "Culebron": "Culebrón", "Jeronimo": "Jerónimo", "Atlanticas": "atlánticas", "Avendano": "Avendaño", "Bahia": "Bahía", "Vichuquen": "Vichuquén", "Calafquen": "Calafquén", "despues": "después", "Zanjon": "Zanjón", "Copiapo": "Copiapó", "Aysen": "Aysén", "Aisen": "Aisén", "Bio-Bio": "Biobío", "Biobio": "Biobío", "Maullin": "Maullín", "Tolten": "Toltén", "Cautin": "Cautín", "Limari": "Limarí", "Alhue": "Alhué", "Huatacondo": "Huatacondo", "Tarapaca": "Tarapacá", "Alvarez": "Álvarez", "Concon": "Concón", "Chillan": "Chillán", "Curacavi": "Curacaví", "Longavi": "Longaví", "Curico": "Curicó"}


ABREVIADAS = [
    (r"\bDESP\.(?=J)", "DESPUÉS "), (r"\bEMB\. ?", "EMBALSE "), (r"BOCATOMA C\. ", "BOCATOMA CANAL "), (r"CAM\.PTO\.VARAS-ENSENA|CAMINO PTO\. VARAS-ENSE", "CAMINO PUERTO VARAS-ENSENADA"), (r"(\d+) M\. ?", r"\1 METROS "), (r"O\.MONDACA", "O. MONDACA"), (r"COYHA(IQ)?$", "COYHAIQUE"), (r"PTA\. HIDROELECTRIC$", "PLANTA HIDROELÉCTRICA"), (r"\s*\((REC\.LAJA|O EN EL LIMITE)\)", ""),
    (r"\s*\((CA|BNA|DCPRH|FQ|DOH|EFLUENTE|AFLUENT|AFLUEN|QUETE=QUETE)\)\s*", " "), (r"\s*\([^)]*$", ""), (r"\bRIO TORO A(?=\s*ANTES|ANTES)", "RIO TORO "), (r"\bAANTES\b", "ANTES"), (r"\bANTESD\b", "ANTES"),
    (r"\bA\.? ?AR+R?\.?(?=[ .])|\bAG\. ?ARR\.?|\bA\. ARRIBA|\bAARR\b|\bA,ARRIBA", "AGUAS ARRIBA"), (r"\bAG\. ?AB\.?|\bA\. ?ABAJO|\bA\. ?AB\.? ?", "AGUAS ABAJO "),
    (r"\bA\. ?J\.?(?=\s|$)", "ANTES JUNTA"), (r"\bD\. ?J\.?(?=\s|$)|\bD/JUNTA\b", "DESPUÉS JUNTA"), (r"\bDESP\.?(?=\s|$)", "DESPUÉS"), (r"\bJTA\.?(?=\s|$)", "JUNTA"), (r"\bEN ANTES\b", "ANTES"), (r"\bANTES DE JUNTA\b", "ANTES JUNTA"), (r"\bDESPU[EÉ]S DE JUNTA\b", "DESPUÉS JUNTA"),
    (r"\bPTE\. ?", "PUENTE "), (r"\bPTO\. ?", "PUERTO "), (r"\bDESEMB\. ?", "DESEMBOCADURA "), (r"\bB\.?T\.? (FCAB|SENDOS|ESMAG)", "BOCATOMA"), (r"\bB\.?T\. ?", "BOCATOMA "), (r"\bR\. ?(?=CHORR|VERDE)", "RIO "), (r"\bE\.(?=[A-Z])", "ESTERO "), (r"\bQ\. ?(?=[A-Z])|\bQDA\.? ", "QUEBRADA "), (r"\(M\. ELENA\)", "MARIA ELENA"), (r"CASA/PIEDRA", "CASA DE PIEDRA"), (r"BIO[ -]BIO", "BIOBÍO"), (r"SAN VICENTE DE T-T", "SAN VICENTE DE TAGUA TAGUA"), (r"\s*-\s*(?=MARIA ELENA)", " "),    (r"BOCATOMA C.LCO$", "BOCATOMA DE LA PLANTA DE CELULOSA"), (r" LTDA\.(?=POZO)", " "),
]


def nombre(crudo: str) -> str:
    s = crudo.upper()
    for patron, cambio in ABREVIADAS:
        s = re.sub(patron, cambio, s)
    palabras = s.split()
    piezas = []
    for i, p in enumerate(palabras):
        baja = p.lower()
        propio = baja in {"el", "la", "los", "las"} and i + 1 < len(palabras) and palabras[i - 1].lower() not in {"de"} and palabras[i + 1].lower() not in MENORES and palabras[i + 1].lower() not in {"rio", "río", "estero", "confluencia", "laguna."}
        t = baja if i and baja in MENORES and not propio else "-".join(q[:1] + q[1:2].upper() + q[2:] if q[:1] == "(" else q[:1].upper() + q[1:] for q in baja.split("-"))
        piezas.append(TILDES.get(t, t))
    return " ".join(piezas)


def grados(v: float) -> float:
    v = abs(v)
    return -(v // 10000 + (v % 10000 // 100) / 60 + (v % 100) / 3600)


def lugar(crudo: str) -> str:
    """Nombre legible de una comuna, subcuenca o subsubcuenca."""
    s = re.sub(r"\bR\. *", "Rio ", crudo)
    s = re.sub(r"\bQ\. *", "Quebrada ", s)
    s = re.sub(r"\bE\. *", "Estero ", s)
    s = re.sub(r"\bL\. *(?=[A-Z])", "Lago ", s).replace("Bio-Bio", "Biobío").replace("Bio Bio", "Biobío")
    s = re.sub(r"\s*\((Incl|incl|Exc)\.[^)]*\)?", "", s).replace("(Rio", "(Río").replace("Emb.", "Embalse").replace("Qs.", "Quebradas")
    s = re.sub(r"(?<=[\w.] )(De|Del|La|Las|El|Los|Entre|Antes|Hasta|Junta|Despues|Desague)(?= )", lambda m: m[1] if m[1] in {"La", "Las", "El", "Los"} else m[1].lower(), s)
    return " ".join(TILDES.get(p, p) for p in s.split())


def tipo(est: str) -> int:
    return next((t for t, patron in TIPOS if patron.search(est)), -1)


def bautizar(p: Any) -> str:
    """Los pozos particulares no llevan el nombre de su dueño."""
    if p.t != 1:
        return nombre(p.est)
    if re.match(r"(APR|A\.P\.|VERTIENTE|TERMAS|BAÑOS) ", p.est, re.I):
        return re.sub(r"^(Apr|A\.p\.) ", "APR ", nombre(p.est))
    return "Pozo en " + lugar(p.com.title()) if p.com else "Pozo sin comuna registrada"


def leer(origen: Path) -> pd.DataFrame:
    with zipfile.ZipFile(origen) as z, z.open(next(n for n in z.namelist() if n.lower().endswith(".txt"))) as f:
        d = pd.read_csv(f, usecols=[0, 1, 4, 6, 8, 9, 10, 11, 12, 13, 15, 16, 17, 18], low_memory=False)
    d.columns = ["est", "cod", "com", "cp", "sub", "ssub", "f", "h", "v", "q", "lat", "lon", "alt", "prof"]
    for c in ("est", "cod", "com", "sub", "ssub", "f", "h", "q"):
        d[c] = d[c].fillna("").astype(str).str.strip()
    return d


def principal(origen: Path) -> None:
    d = leer(origen)
    total = len(d)
    tipos = {e: tipo(e) for e in d.est.unique()}
    d["t"] = d.est.map(tipos)
    cuenta: dict[str, int] = {"filas": total, "sin_tipo": int(d[d.t < 0].cod.nunique())}
    d = d[d.t >= 0].copy()
    inv = {c: k for k, c in MEDIDAS.items()}
    d["m"] = d.cp.map(inv)
    d = d[d.m.notna()].copy()
    cuenta["de_medidas"] = len(d)
    malo = ~d.q.isin(["=", "", "<", "nan"])
    cero = d.v.eq(0) | d.v.isna() | d.v.lt(0)
    ph = d.m.eq("ph") & ~d.v.between(0.5, 14)
    cuenta |= {"marca_dudosa": int(malo.sum()), "ceros": int((cero & ~malo).sum()), "ph_imposible": int((ph & ~cero & ~malo).sum())}
    d = d[~(malo | cero | ph)].copy()
    d["dia"] = (pd.to_datetime(d.f, format="%d-%m-%Y") - INICIO).dt.days
    d = d[d.dia >= 0]
    antes = len(d)
    d = d.drop_duplicates(["cod", "m", "dia", "h", "v"])
    cuenta["duplicados"] = antes - len(d)
    d["mes"] = d.dia.map(lambda n: (INICIO + pd.Timedelta(days=int(n))).year * 12 + (INICIO + pd.Timedelta(days=int(n))).month - 1)
    # Meses en que el laboratorio no podía medir bajo la norma
    c = d[d.q == "<"].assign(alto=lambda x: x.v > x.m.map(NORMA))
    g = c.groupby(["m", "mes"]).alto.mean()
    ciego = {m: sorted(int(i) for i in g[m].index[g[m] >= 0.05]) for m in NORMA if m in g.index.get_level_values(0)}
    d["v"] = d.v.where(d.q != "<", -d.v)
    # Con más de una muestra el mismo día queda la del mayor valor absoluto detectado
    # En los lagos, la más cercana a la superficie
    d["hondo"] = d.prof.fillna(0).where(d.t == 2, 0)
    d = d.sort_values(["hondo", "v"], ascending=[False, True]).drop_duplicates(["cod", "m", "dia"], keep="last")
    d["y"], d["x"] = d.lat.map(grados), d.lon.map(grados)
    fuera = ~(d.y.between(-56, -17.4) & d.x.between(-76, -66.4))
    cuenta["sin_ubicacion_valida"] = int(d[fuera].cod.nunique())
    d = d[~fuera]
    medidas = list(MEDIDAS)
    estaciones: list[dict[str, Any]] = []
    subs: list[list[str]] = []
    ssubs: list[list[Any]] = []
    for cod, g in d.groupby("cod"):
        t = g.pivot(index="dia", columns="m", values="v").reindex(columns=medidas).sort_index()
        p = g.iloc[-1]
        if len(t) < 5 and p.t != 1:
            continue
        sub = [cod[:3], lugar(p["sub"])]
        if sub not in subs:
            subs.append(sub)
        ssub = [subs.index(sub), lugar(p["ssub"])]
        if ssub not in ssubs:
            ssubs.append(ssub)
        dias = t.index.to_list()
        columnas = [",".join("" if v != v else f"{float(f'{v:.3g}'):g}" if abs(v) < 1e5 else str(int(v)) for v in t[m]) if t[m].notna().any() else "" for m in medidas]
        estaciones.append({"c": cod, "n": bautizar(p), "t": int(p.t), "q": ssubs.index(ssub), "k": cod[:3], "x": round(p.x, 3), "y": round(p.y, 3), "z": int(p.alt) if p.alt == p.alt else 0, "d": [b - a for a, b in zip([0, *dias], dias, strict=False)], "v": columnas})
    cuenta |= {k: sum(e["t"] == i for e in estaciones) for i, k in enumerate(("rios", "pozos", "lagos"))}
    cuenta["estaciones"] = len(estaciones)
    cuenta["mediciones"] = sum(v != "" for e in estaciones for c in e["v"] for v in c.split(","))
    salida = {"cuenta": cuenta, "ultima": str((INICIO + pd.Timedelta(days=int(d.dia.max()))).date()), "sha256": hashlib.sha256(origen.read_bytes()).hexdigest(), "medidas": medidas, "ciego": ciego, "sub": subs, "ssub": ssubs, "estaciones": estaciones}
    (AQUI / "datos.json").write_text(json.dumps(salida, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(cuenta, salida["ultima"], (AQUI / "datos.json").stat().st_size)


if __name__ == "__main__":
    principal(Path(sys.argv[1]))
