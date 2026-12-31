"""Prepara la vista Graneros: lee las 109 muestras de suelo y escribe suelo.js.

Uso: python suelo.py
Fuente: Environmental Geochemistry and Health, 10.1007/s10653-021-01098-4, CC BY 4.0. La comuna y el límite urbano se agregaron por ubicación.
"""

import csv
import json
import math
from pathlib import Path

AQUI = Path(__file__).resolve().parent
PISO = 20  # Bajo este valor hay cifras repetidas, 10 y 20, y no se puede comparar con la guía


def a_grados(este: float, norte: float) -> tuple[float, float]:
    """UTM 19 sur en WGS84 a longitud y latitud. El artículo no declara el datum."""
    a, f, k0 = 6378137.0, 1 / 298.257223563, 0.9996
    e2 = f * (2 - f)
    ep2, e1 = e2 / (1 - e2), (1 - math.sqrt(1 - e2)) / (1 + math.sqrt(1 - e2))
    x, y = este - 500000.0, norte - 10000000.0
    mu = y / k0 / (a * (1 - e2 / 4 - 3 * e2**2 / 64 - 5 * e2**3 / 256))
    p = mu + (3 * e1 / 2 - 27 * e1**3 / 32) * math.sin(2 * mu) + (21 * e1**2 / 16 - 55 * e1**4 / 32) * math.sin(4 * mu) + 151 * e1**3 / 96 * math.sin(6 * mu)
    s, c, t = math.sin(p), math.cos(p), math.tan(p) ** 2
    n, r, q = a / math.sqrt(1 - e2 * s * s), a * (1 - e2) / (1 - e2 * s * s) ** 1.5, ep2 * c * c
    d = x / (n * k0)
    lat = p - n * math.tan(p) / r * (d**2 / 2 - (5 + 3 * t + 10 * q - 4 * q**2 - 9 * ep2) * d**4 / 24)
    lon = (d - (1 + 2 * t + q) * d**3 / 6) / c
    return round(-69 + math.degrees(lon), 5), round(math.degrees(lat), 5)


def main() -> None:
    ruta = AQUI / "suelo_rancagua_2012_2013.csv"
    try:
        with ruta.open(encoding="utf-8-sig", newline="") as f:
            filas = list(csv.DictReader(f))
    except OSError as e:
        raise SystemExit(f"No se pudo leer {ruta.name}: {e}") from e
    puntos = [
        {
            "p": int(q["punto"]),
            "xy": a_grados(float(q["utm_este_19s"]), float(q["utm_norte_19s"])),
            "n": q["comuna"],
            "u": int(q["en_limite_urbano"] == "True"),
            "as": float(q["arsenico"]),
            "pb": float(q["plomo"]),
            "cu": float(q["cobre"]),
        }
        for q in filas
    ]
    if len(puntos) != 109 or any(not q["n"] for q in puntos):
        raise SystemExit("La planilla no trae las 109 muestras con su comuna.")
    texto = json.dumps({"piso": PISO, "puntos": puntos}, ensure_ascii=False, separators=(",", ":"))
    (AQUI / "suelo.js").write_text(f"const SUELO={texto};\n", encoding="utf-8", newline="\n")
    print(f"suelo.js con {len(puntos)} puntos, {sum(q['as'] > PISO for q in puntos)} sobre {PISO}")


if __name__ == "__main__":
    main()
