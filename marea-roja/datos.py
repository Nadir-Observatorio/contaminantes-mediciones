"""Prepara las muestras de microalgas de la Subsecretaría de Pesca y Acuicultura para el visor.

Entrada: mmr_nac_shp.zip, tal como se descarga del geoportal. Salida: datos.json.
"""

from __future__ import annotations

import hashlib
import json
import sys
import tempfile
import warnings
import zipfile
from collections import defaultdict
from datetime import date
from pathlib import Path

import shapefile
from pyproj import Transformer

AQUI = Path(__file__).resolve().parent
CAMPOS = ("ARALEXCATE", "ARALEXOSTE", "ARDINOACUM", "ARDINOACUT", "ARPROTRETI", "ARPSEUAUST", "ARPSEUPSEU")
INICIO = date(2006, 1, 1)
COMPARABLES = range(2009, 2025)
MESES_MINIMOS = 5
SIN_DATO = 99


def leer(origen: Path) -> tuple[dict[str, dict], dict[str, int]]:
    """Agrupa por estación y día. Si hay dos muestras el mismo día queda la mayor de cada especie."""
    a_grados = Transformer.from_crs(32718, 4326, always_xy=True)
    estaciones: dict[str, dict] = {}
    cuenta = {"registros": 0, "anteriores": 0, "repetidos": 0, "nivel_10": 0, "nivel_10_catenella": 0}
    with tempfile.TemporaryDirectory() as carpeta, zipfile.ZipFile(origen) as z:
        for parte in ("shp", "shx", "dbf"):
            nombre = next(n for n in z.namelist() if n.lower().endswith("." + parte))
            (Path(carpeta) / f"capa.{parte}").write_bytes(z.read(nombre))
        with warnings.catch_warnings(), shapefile.Reader(str(Path(carpeta) / "capa"), encoding="utf-8") as r:
            for f in r.iterShapeRecords():
                a = f.record.as_dict()
                cuenta["registros"] += 1
                dia = (date.fromisoformat(str(a["F_MUESTREO"]).replace("/", "-")) - INICIO).days
                if dia < 0:
                    cuenta["anteriores"] += 1
                    continue
                lon, lat = a_grados.transform(*f.shape.points[0])
                e = estaciones.setdefault(a["ESTACIONID"], {"x": round(lon, 4), "y": round(lat, 4), "r": int(a["C_REGION"]), "dias": {}})
                niveles = [-1 if a[c] == SIN_DATO else int(a[c]) for c in CAMPOS]
                if any(n > 10 for n in niveles):
                    raise ValueError(f"Nivel fuera de escala en {a['ESTACIONID']}")
                # Desde 2020 hay un nivel 10 que la ficha de la capa no define. Se muestra como 9 o más.
                cuenta["nivel_10"] += sum(n == 10 for n in niveles)
                cuenta["nivel_10_catenella"] += niveles[0] == 10
                niveles = [min(n, 9) for n in niveles]
                if dia in e["dias"]:
                    cuenta["repetidos"] += 1
                    niveles = [max(p, q) for p, q in zip(e["dias"][dia], niveles, strict=True)]
                e["dias"][dia] = niveles
    return estaciones, cuenta


def comparable(dias: dict[int, list[int]]) -> bool:
    meses: dict[int, set[int]] = defaultdict(set)
    for d in dias:
        f = date.fromordinal(INICIO.toordinal() + d)
        meses[f.year].add(f.month)
    return all(len(meses[a]) >= MESES_MINIMOS for a in COMPARABLES)


def principal(origen: Path) -> None:
    estaciones, cuenta = leer(origen)
    lista = []
    for nombre, e in sorted(estaciones.items(), key=lambda p: -p[1]["y"]):
        dias = sorted(e["dias"])
        saltos = [b - a for a, b in zip([0, *dias], dias, strict=False)]
        niveles = "".join("-" if n < 0 else str(n) for d in dias for n in e["dias"][d])
        lista.append({"n": nombre, "x": e["x"], "y": e["y"], "r": e["r"], "k": int(comparable(e["dias"])), "d": saltos, "v": niveles})
    salida = {
        **cuenta,
        "comparables": [COMPARABLES[0], COMPARABLES[-1], MESES_MINIMOS],
        "sha256": hashlib.sha256(origen.read_bytes()).hexdigest(),
        "estaciones": lista,
    }
    (AQUI / "datos.json").write_text(json.dumps(salida, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(cuenta, len(lista), "estaciones,", sum(q["k"] for q in lista), "comparables")


if __name__ == "__main__":
    principal(Path(sys.argv[1]))
