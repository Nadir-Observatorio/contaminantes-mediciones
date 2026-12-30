"""Base del visor de ríos: relieve y límites del visor de fuentes, altura de cada estación y trazado de los ríos.

Entradas: carpeta del visor de fuentes, red hidrográfica de la BCN (hidro_red.gpkg) y relieve GEBCO 2024.
Salidas: relieve.js, base.js. Completa además en datos.json la altura de las estaciones que no la traen.
"""

from __future__ import annotations

import json
import shutil
import sys
from pathlib import Path

import pyogrio
import rasterio
import shapely

AQUI = Path(__file__).resolve().parent


def principal(visor: Path, red: Path, gebco: Path) -> None:
    shutil.copy(visor / "relieve.js", AQUI / "relieve.js")
    texto = (visor / "base.js").read_text(encoding="utf-8")
    base = json.loads(texto[texto.index("{") : texto.rindex("}") + 1])
    print({k: len(v["features"]) for k, v in base.items()})
    g = pyogrio.read_dataframe(red, where="Dren_Tipo='Río'").to_crs(4326)
    g = g[g.Nombre.fillna("").str.strip().ne("")]
    lineas = []
    for _, h in g.groupby("Nombre"):
        m = shapely.line_merge(shapely.union_all(h.geometry.values))
        for p in shapely.get_parts(m):
            if p.length > 0.2:
                c = shapely.get_coordinates(shapely.simplify(p, 0.006)).round(3).tolist()
                lineas.append(c)
    base["rios"] = {"type": "FeatureCollection", "features": [{"type": "Feature", "properties": {}, "geometry": {"type": "MultiLineString", "coordinates": lineas}}]}
    (AQUI / "base.js").write_text("const BASE=" + json.dumps(base, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(len(lineas), "tramos", sum(map(len, lineas)), "vértices", (AQUI / "base.js").stat().st_size)
    datos = json.loads((AQUI / "datos.json").read_text(encoding="utf-8"))
    with rasterio.open(gebco) as r:
        puntos = [(e["x"], e["y"]) for e in datos["estaciones"]]
        n = 0
        for e, (v,) in zip(datos["estaciones"], r.sample(puntos), strict=True):
            if e["z"] <= 0:
                e["z"], n = max(1, int(v)), n + 1
    (AQUI / "datos.json").write_text(json.dumps(datos, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(n, "alturas completadas")


if __name__ == "__main__":
    principal(*(Path(a) for a in sys.argv[1:4]))
