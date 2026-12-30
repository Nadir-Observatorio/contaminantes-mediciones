"""Recorta la base cartográfica: límites del visor de fuentes, y cauces y cuerpos de agua de la BCN en torno al río Cruces.

Uso: python base.py base_del_visor_de_fuentes.js hidro_red.gpkg hidro_masas_lacustres.gpkg
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import pyogrio
import shapely

AQUI = Path(__file__).resolve().parent
ZONA = (-73.55, -40.0, -72.3, -39.15)
GRANDES = {"Río Cruces", "Río Mataquito", "Río Itata", "Río Biobio", "Río Laja", "Río Ñuble", "Río Vergara", "Río Renaico", "Río Maule", "Río Valdivia", "Río Calle Calle", "Río Malleco"}


def coleccion(geometrias: list, paso: float, nombres: list | None = None) -> dict:
    f = []
    for i, g in enumerate(geometrias):
        g = shapely.set_precision(shapely.simplify(g, paso), 1e-4)
        if not g.is_empty:
            f.append({"type": "Feature", "properties": {"n": nombres[i]} if nombres else {}, "geometry": json.loads(shapely.to_geojson(g))})
    return {"type": "FeatureCollection", "features": f}


def principal(fuentes: Path, red: Path, masas: Path) -> None:
    texto = fuentes.read_text(encoding="utf-8")
    base = json.loads(texto[texto.index("{") : texto.rindex("}") + 1])
    base = {k: base[k] for k in ("vecinos", "regiones", "lagos", "ciudades", "rutas")}
    r = pyogrio.read_dataframe(red, bbox=ZONA)
    r = r[r.Dren_Tipo.isin(["Río", "Estero"])]
    r["n"] = r.Nombre.fillna("").str.strip()
    r = r[r.n.ne("")]
    lineas = r.dissolve("n").geometry
    largos = lineas[lineas.length > 0.06]
    base["cauces"] = coleccion([shapely.line_merge(g) if g.geom_type == "MultiLineString" else g for g in largos], 0.0006, list(largos.index))
    m = pyogrio.read_dataframe(masas, bbox=ZONA)
    base["agua"] = coleccion(list(m[m.st_area_sh > 4e4].geometry), 0.0004)
    n = pyogrio.read_dataframe(red, where="Dren_Tipo='Río'", bbox=(-73.8, -39.9, -70.8, -34.7))
    n["n"] = n.Nombre.fillna("").str.strip()
    g = n[n.n.isin(GRANDES)].dissolve("n").geometry
    base["grandes"] = coleccion([shapely.line_merge(x) if x.geom_type == "MultiLineString" else x for x in g], 0.004, list(g.index))
    (AQUI / "base.js").write_text("const BASE=" + json.dumps(base, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    print({k: len(v["features"]) for k, v in base.items()}, (AQUI / "base.js").stat().st_size)


if __name__ == "__main__":
    principal(*(Path(a) for a in sys.argv[1:4]))
