"""Junta las horas que publica la Red de Monitoreo de Ruido Ambiental.

Uso: python cosechar.py ruido_horas.csv [carpeta_del_repositorio]
La red publica solo las ultimas 48 horas de cada estacion y las reemplaza. La historia de su repositorio guarda las anteriores.
Este programa la lee y suma lo nuevo al archivo, sin borrar lo que ya estaba.
"""
from __future__ import annotations

import csv
import json
import subprocess
import sys
import tempfile
from pathlib import Path

REPO = "https://github.com/ppriede/DB-ruido-timescale-web_ruido.git"


def git(carpeta: Path, *orden: str) -> str:
    return subprocess.run(["git", "-C", str(carpeta), *orden], check=True, capture_output=True).stdout.decode("utf-8")


def main(destino: Path, carpeta: Path) -> None:
    if (carpeta / ".git").is_dir():
        git(carpeta, "pull", "-q")
    else:
        subprocess.run(["git", "clone", "-q", REPO, str(carpeta)], check=True)
    filas: dict[tuple[int, str], list] = {}
    if destino.exists():
        with destino.open(encoding="utf-8-sig", newline="") as f:
            filas = {(int(r["id"]), r["hora"]): [r[k] for k in ("estacion", "comuna", "latitud", "longitud", "dba")] for r in csv.DictReader(f)}
    antes = len(filas)
    versiones = git(carpeta, "rev-list", "--reverse", "HEAD").split()
    # Cada version trae 48 horas y sale cada media hora. Una de cada doce basta para no perder ninguna.
    for v in [*versiones[::12], versiones[-1]]:
        for ruta in git(carpeta, "ls-tree", "--name-only", v, "data/").split():
            if "site-" not in ruta:
                continue
            d = json.loads(git(carpeta, "show", f"{v}:{ruta}"))
            if not d.get("ok") or "chart48" not in d:
                continue
            s = d["site"]
            # La ultima hora puede estar a medias. Se toma en la version siguiente.
            for hora, valor in list(zip(d["chart48"]["x"], d["chart48"]["y"]))[:-1]:
                if valor is not None:
                    filas[(s["id"], hora[:16])] = [s["name"], s["comuna"], s["lat"], s["lon"], valor]
    with destino.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(["id", "hora", "estacion", "comuna", "latitud", "longitud", "dba"])
        w.writerows([i, h, *filas[(i, h)]] for i, h in sorted(filas))
    print(f"{len(filas)} horas, {len(filas) - antes} nuevas, hasta {max(h for _, h in filas)}")


if __name__ == "__main__":
    main(Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else Path(tempfile.gettempdir()) / "red-ruido")
