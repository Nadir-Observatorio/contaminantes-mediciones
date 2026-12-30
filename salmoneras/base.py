"""Relieve sombreado, fondo marino y base cartográfica del sur de Chile.

Recorta la base del visor de fuentes (https://github.com/nadir-observatorio/contaminantes-fuentes) y dibuja
el relieve de la zona con las mismas funciones. Entradas: la carpeta de ese visor y la carpeta con GEBCO 2024.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
import shapely

AQUI = Path(__file__).resolve().parent


def mercator(lat: float) -> float:
    return float(np.log(np.tan(np.pi / 4 + np.radians(lat) / 2)))


def principal(visor: Path, gebco: Path) -> None:
    sys.path.insert(0, str(visor))
    from base import codigo, coleccion, esquinas, pintar  # noqa: PLC0415

    imagenes = []
    b = (-104.0, -64.0, -44.0, -28.0)
    imagenes.append({"url": codigo(pintar(gebco / "gebco_bajo.tif", b, 1500, 5.0), 72), "c": esquinas(*b)})
    o, e, sur, norte, partes = -77.2, -65.6, -56.4, -35.5, 3
    img = pintar(gebco / "gebco.tif", (o, sur, e, norte), 2100, 1.0)
    y0, y1 = mercator(norte), mercator(sur)
    for i in range(partes):
        a, z = round(img.height * i / partes), round(img.height * (i + 1) / partes)
        lat = [float(np.degrees(2 * np.arctan(np.exp(y0 + (y1 - y0) * p / img.height)) - np.pi / 2)) for p in (a, z)]
        imagenes.append({"url": codigo(img.crop((0, a, img.width, z)), 76), "c": esquinas(o, lat[1], e, lat[0])})
    (AQUI / "relieve.js").write_text("const RELIEVE=" + json.dumps(imagenes, separators=(",", ":")) + ";\n", encoding="utf-8")

    texto = (visor / "base.js").read_text(encoding="utf-8")
    todo = json.loads(texto[texto.index("{") : texto.rindex("}") + 1])
    zona = shapely.box(-82, -60, -57, -31)
    base = {}
    for nombre, capa in todo.items():
        pares = []
        for f in capa["features"]:
            g = shapely.intersection(shapely.make_valid(shapely.geometry.shape(f["geometry"])), zona)
            if not g.is_empty:
                pares.append((g, f["properties"]))
        base[nombre] = coleccion(pares)
    (AQUI / "base.js").write_text("const BASE=" + json.dumps(base, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    for n in ("relieve.js", "base.js"):
        print(n, (AQUI / n).stat().st_size)


if __name__ == "__main__":
    principal(Path(sys.argv[1]), Path(sys.argv[2]))
