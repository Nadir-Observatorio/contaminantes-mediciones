"""Prepara las mediciones de agua de mar y las descargas al mar para el visor.

Entradas: el CSV de calidad de aguas, sedimentos y biota del portal Líneas de Base Públicas, la planilla de
residuos industriales líquidos 2024 del RETC y la capa de emisarios de la SMA. Salida: datos.json.
No copia el nombre de ningún establecimiento ni empresa.
"""

from __future__ import annotations

import hashlib
import json
import re
import sys
from pathlib import Path

import numpy as np
import pandas as pd

AQUI = Path(__file__).resolve().parent
MEDIDAS = {"Coliformes Fecales": 0, "Amonio": 1, "Cobre Disuelto": 2}
CUERPOS = {
    "CHANARAL": "Chañaral", "CHAÑARAL": "Chañaral", "SENO RELONCAVI": "Seno Reloncaví", "SENO DE RELONCAVI": "Seno Reloncaví", "CONCON": "Concón",
    "VALPARAISO": "Valparaíso", "RIO LOA": "Desembocadura del Loa", "ITATA": "Desembocadura del Itata", "BAHIA INGLESA": "Bahía Inglesa", "QUEILEN": "Queilén",
    "BAHIA LA HERRADURA": "Bahía La Herradura", "BAHIA PORVENIR": "Bahía Porvenir", "BAHIA FILDES": "Bahía Fildes", "CHAITEN": "Chaitén",
}
# Nombres propios que no se publican. excluir.txt guarda una expresión regular y no viene en el repositorio
EXCLUIR = AQUI / "excluir.txt"
EMPRESA = re.compile(EXCLUIR.read_text(encoding="utf-8").strip() if EXCLUIR.exists() else r"(?!)")
# Dos estaciones de Valparaíso vienen con una longitud en la cordillera
MAL_UBICADAS = {"130-A-Vp", "150-A-Vp"}
GRUPOS = ["Termoeléctricas", "Pescados y mariscos", "Acuicultura", "Celulosa", "Minería del cobre", "Combustibles y química", "Otros"]
CARGAS = {"Sólidos Suspendidos Totales": "Sólidos suspendidos", "Aceites y Grasas": "Aceites y grasas", "Nitrógeno Total Kjeldahl": "Nitrógeno Kjeldahl", "Fósforo": "Fósforo", "Hidrocarburos Totales": "Hidrocarburos totales", "Cobre": "Cobre", "Zinc": "Zinc"}


def grupo(rubro: str, ciiu: str) -> int:
    if rubro == "Termoeléctricas":
        return 0
    if ciiu.startswith(("Elaboración y conservación de pescado", "Pesca marítima", "Elaboración de aceites y grasas")):
        return 1
    if ciiu.startswith("Acuicultura"):
        return 2
    if rubro == "Industria del papel y celulosa":
        return 3
    if ciiu.startswith("Extracción y procesamiento de cobre"):
        return 4
    if "gas" in ciiu.lower().split() or "combustibles" in ciiu or "petróleo" in ciiu or "químic" in ciiu:
        return 5
    return 6


def factor(f: pd.Series) -> float:
    """Amonio en mg/L y cobre en ug/L. En 2019 y 2020 la unidad del archivo no calza con los límites del laboratorio."""
    if f.parametro == "Amonio":
        return 0.001 if f.unidad == "ug/L" or f.y in (2019, 2020) else 1.0
    if f.parametro == "Cobre Disuelto":
        return 1000.0 if f.unidad == "mg/L" or f.y in (2019, 2020) else 1.0
    return 1.0


def mediciones(origen: Path) -> tuple[list, list, dict]:
    d = pd.read_csv(origen, sep=";", encoding="utf-8-sig", dtype=str)
    mar = d[d.matriz == "Agua de Mar"].copy()
    mar["y"] = mar.fecha.str[:4].astype(int)
    m = mar[mar.parametro.isin(MEDIDAS)].copy()
    m["v"] = pd.to_numeric(m.valor_criterio)
    m["menor"] = m.valor_lab.str.startswith("<")
    m = m[(m.parametro != "Cobre Disuelto") | (m.y >= 2007)]
    fac = m.apply(factor, axis=1)
    # Bajo el límite del laboratorio se guarda el límite en negativo
    lim = pd.to_numeric(m.valor_lab.str.lstrip("<"), errors="coerce")
    m["g"] = np.where(m.menor, -lim * fac, m.v * fac)
    m["t"] = (m.y - 1993) * 2 + m.semestre.astype(int) - 1
    m["cuerpo"] = m.cuerpo_agua.map(lambda c: CUERPOS.get(c, c.title().replace(" De ", " de ")))
    cuerpos = sorted(m.cuerpo.unique())
    estaciones = []
    for cod, e in m.groupby("cod_estacion"):
        p = e.iloc[0]
        s = [[], [], []]
        for r in e.sort_values(["y", "t"]).itertuples():
            s[MEDIDAS[r.parametro]] += [int(r.t), float(f"{r.g:.4g}")]
        # Las estaciones bautizadas con el nombre de una empresa o de su instalación se muestran con su código
        nombre = "Estación " + cod if EMPRESA.search(p.nombre) else p.nombre.strip()
        lugar = [None, None] if cod in MAL_UBICADAS else [round(float(p.longitud), 4), round(float(p.latitud), 4)]
        estaciones.append([cod, nombre, *lugar, cuerpos.index(p.cuerpo), p.region, s])
    # Lo que casi nunca aparece desde 2013
    r = mar[(mar.y >= 2013) & mar.unidad.isin(["ug/L", "mg/L"])]
    det = lambda q: [len(q), int((~q.valor_lab.str.startswith("<")).sum())]
    hap = ["Benzo", "Acenaf", "Fluor", "Naftaleno", "Díbenzo", "Indeno", "Antraceno", "Fenantreno", "Criseno", "Pireno", "Hidrocarburo arom"]
    raros = {
        "Hidrocarburos aromáticos policíclicos": det(r[r.parametro.str.startswith(tuple(hap))]),
        "Mercurio disuelto": det(r[r.parametro == "Mercurio Disuelto"]),
        "Plomo disuelto": det(r[r.parametro == "Plomo Disuelto"]),
        "Cadmio disuelto": det(r[r.parametro == "Cadmio Disuelto"]),
        "Hidrocarburos fijos": det(r[r.parametro == "Hidrocarburos fijos"]),
    }
    return cuerpos, estaciones, {"raros": raros, "filas_mar": len(mar), "usadas": len(m)}


def principal(aguas: Path, riles: Path, emisarios: Path) -> None:
    cuerpos, estaciones, cuenta = mediciones(aguas)
    r = pd.read_excel(riles)
    r = r[r.tabla.isin(["Tabla 4", "Tabla 5"])]
    descargas, malas = [], 0
    for _, g in r.groupby("id_vu"):
        p = g.iloc[0]
        t = [float(f"{g[g.contaminante == c].emision_total.sum():.4g}") for c in CARGAS]
        x, y = round(float(p.longitud), 4), round(float(p.latitud), 4)
        if not (-76.5 < x < -66 and -56 < y < -17.5):
            x = y = None
            malas += 1
        descargas.append([x, y, p.region.replace("Aysén del General Carlos Ibáñez del Campo", "Aysén"), p.comuna, grupo(p.rubro, p.ciiu4), int(g.ducto.nunique()), t])
    dulce = ("LAGO", "RIO CALLE", "RÍO CALLE", "RÍO ANGA", "RIO BUENO")
    em = [f["attributes"] for f in json.loads(emisarios.read_text(encoding="utf-8"))["features"]]
    mar = [a for a in em if not a["Cuerpo_receptor"].strip().upper().startswith(dulce)]
    puntos = [[round(a["Longitud"], 4), round(a["Latitud"], 4), int(a["Funcionamiento"] == "Si")] for a in mar if -76.5 < a["Longitud"] < -66 and -56 < a["Latitud"] < -17.5]
    salida = {"cuerpos": cuerpos, "estaciones": estaciones, **cuenta, "grupos": GRUPOS, "cargas": list(CARGAS.values()), "descargas": descargas, "sin_lugar": malas, "emisarios": puntos, "emisarios_mar": len(mar), "emisarios_total": len(em), "sha256": {n.name: hashlib.sha256(n.read_bytes()).hexdigest() for n in (aguas, riles, emisarios)}}
    (AQUI / "datos.json").write_text(json.dumps(salida, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(cuerpos), "cuerpos,", len(estaciones), "estaciones,", cuenta, len(descargas), "establecimientos", malas, "sin lugar;", len(mar), "emisarios al mar de", len(em))


if __name__ == "__main__":
    principal(*(Path(a) for a in sys.argv[1:4]))
