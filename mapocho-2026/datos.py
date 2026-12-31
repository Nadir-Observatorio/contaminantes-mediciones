"""Reúne las mediciones del Mapocho alto para el visor.

Entradas, en una carpeta: mediciones.csv (laboratorio de la faena, entregado a la SMA), dga_laboratorio.csv
(informes de la DGA de 2026), dga_mapocho_alto.csv (base histórica de la DGA), los_almendros.csv (registro
continuo de la DGA) y descargas_declaradas.csv. Los días que se agregan después van en archivos con el mismo
nombre y su fecha al final, por ejemplo mediciones_23a28dic.csv. Salida: datos.json.
"""

from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path
from typing import Any

import pandas as pd

AQUI = Path(__file__).resolve().parent
T0 = pd.Timestamp("2026-01-01")
D0 = pd.Timestamp("1970-01-01")
PUNTOS: dict[str, tuple[str, str]] = {
    "9-12": ("", "RIO SAN FRANCISCO BAJO LA FAENA"),
    "9-87": ("", "PASO MARCHANT"),
    "9-22": (r"FRANCISCO.*(?:YERBA LOCA|EYL)|^FRA NSCA OBS", "RIO SAN FRANCISCO ANTES ESTERO YERBA LOCA"),
    "9-23": (r"^(?!.*P\d.*FRANCISCO ANTES).*YERBA LOCA.*(?:ANTES|JUNTA).*FRANCISCO", "ESTERO YERBA LOCA ANTES JUNTA SAN FRANCISCO"),
    "9-28": (r"MAPOCHO EN LOS ALMENDROS", "RIO MAPOCHO EN LOS ALMENDROS"),
    "9-268": ("", "SAN ENRIQUE"),
}
SUSTANCIAS = {
    "cu": ("Cobre", "Cobre (Cu)", "Cobre total"),
    "mn": ("Manganeso", "Manganeso (Mn)", "Manganeso total"),
    "as": ("Arsénico", "Arsénico (As)", "Arsenico total"),
    "ph": ("pH", "pH", "Ph"),
}


def minutos(s: Any) -> Any:
    return ((s - T0).dt.total_seconds() // 60).astype(int)


def numero(s: Any) -> Any:
    limpio = s.astype(str).str.replace("<", "").str.replace(".", "", regex=False).str.replace(",", ".").str.strip()
    return pd.to_numeric(limpio, errors="coerce")


def leer(carpeta: Path, nombre: str, **o: Any) -> Any:
    return pd.concat([pd.read_csv(f, **o) for f in sorted(carpeta.glob(f"{nombre}*.csv"))], ignore_index=True)


def filas(t: Any, v: Any, menor: Any) -> list[list[float]]:
    return [[int(a), round(float(b), 4), int(c)] for a, b, c in sorted(zip(t, v, menor, strict=True)) if b == b]


def principal(carpeta: Path) -> None:
    faena = leer(carpeta, "mediciones", low_memory=False)
    faena["t"] = pd.to_datetime(faena.fecha_hora_muestreo)
    lab = pd.read_csv(carpeta / "dga_laboratorio.csv")
    lab["t"] = pd.to_datetime(lab.fecha + " " + lab.hora)
    lab["v"], lab["m"], lab["l"] = numero(lab.resultado), lab.resultado.astype(str).str.contains("<"), lab.lugar.str.upper()
    lab = lab[~lab.grupo.str.contains("disueltos") & (lab.t >= T0)]  # antes de 2026 esta la base historica
    vieja = pd.read_csv(carpeta / "dga_mapocho_alto.csv")
    vieja["t"] = pd.to_datetime(vieja["FECHA MEDICION"].str.strip(), format="%d-%m-%Y")
    sal: dict[str, Any] = {"faena": {}, "dga": {}, "historia": {}, "fuera": 0}
    for clave, (nf, nl, nh) in SUSTANCIAS.items():
        a = faena[(faena.parametro == nf) & (faena.fraccion.eq("total") | faena.parametro.eq("pH"))]
        b = lab[lab.parametro.str.split(" ·").str[0].eq(nl)].drop_duplicates(["t", "lugar"])
        c = vieja[vieja.PARAMETRO == nh]
        if clave == "ph":
            sal["fuera"] += int((~c.VALOR.between(0, 14)).sum())
            c = c[c.VALOR.between(0, 14)]
        for p, (patron, estacion) in PUNTOS.items():
            q = a[a.codigo_punto == p].drop_duplicates(["t", "valor"])
            sal["faena"].setdefault(clave, {})[p] = filas(minutos(q.t), q.valor, q.bajo_limite.eq("si"))
            if patron:
                q = b[b.l.str.contains(patron)]
                sal["dga"].setdefault(clave, {})[p] = filas(minutos(q.t), q.v, q.m)
            q = c[c["ESTACIÓN"].str.strip() == estacion]
            if len(q):
                sal["historia"].setdefault(clave, {})[p] = filas((q.t - D0).dt.days, q.VALOR, q.CALIDAD.str.strip().eq("<"))
        q = c[c["ESTACIÓN"].str.strip() == "RIO MOLINA ANTES JUNTA SAN FRANCISCO"]
        sal["historia"][clave]["mol"] = filas((q.t - D0).dt.days, q.VALOR, q.CALIDAD.str.strip().eq("<"))
        q = b[b.l.str.contains("MOLINA ANTES")]
        sal["dga"][clave]["mol"] = filas(minutos(q.t), q.v, q.m)
    canales = lab[lab.l.str.contains("CANAL") & lab.fecha.isin(["2026-12-07", "2026-12-09"]) & lab.parametro.isin(["Cobre (Cu)", "Manganeso (Mn)"])]
    sal["canales"] = [[f, "cu" if "Cu" in s else "mn", v] for f, s, v in canales[["fecha", "parametro", "v"]].itertuples(index=False)]
    linea = pd.read_csv(carpeta / "los_almendros.csv", parse_dates=["fecha_hora"]).dropna(subset=["ph"])
    sal["continuo"] = [[int(t), float(v)] for t, v in zip(minutos(linea.fecha_hora), linea.ph, strict=True)]
    desc = leer(carpeta, "descargas_", parse_dates=["inicio", "fin"]).sort_values("inicio")
    sal["descargas"] = [[int(a), int(b), None if c != c else round(c), "" if v != v else str(v)] for a, b, c, v in zip(minutos(desc.inicio), minutos(desc.fin), desc.caudal_L_s, desc.volumen_m3, strict=True)]
    sal["sha256"] = {f.name: hashlib.sha256(f.read_bytes()).hexdigest() for f in sorted(carpeta.glob("*.csv"))}
    (AQUI / "datos.json").write_text(json.dumps(sal, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    for g in ("faena", "dga", "historia"):
        print(g, {s: {p: len(v) for p, v in d.items()} for s, d in sal[g].items()})
    print(len(sal["continuo"]), len(sal["descargas"]), sal["canales"], "pH fuera de escala", sal["fuera"])


if __name__ == "__main__":
    principal(Path(sys.argv[1]))
