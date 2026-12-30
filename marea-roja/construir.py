"""Arma el sitio (index.html y sus archivos) y una vista de un solo archivo."""

import base64
import re
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
datos = (AQUI / "datos.json").read_text(encoding="utf-8")
(AQUI / "datos.js").write_text(f"const DATA={datos};\n", encoding="utf-8", newline="\n")
html = (AQUI / "plantilla.html").read_text(encoding="utf-8")
(AQUI / "index.html").write_text(html, encoding="utf-8", newline="\n")


def fuente(m: re.Match[str]) -> str:
    return "url(data:font/woff2;base64," + base64.b64encode((AQUI / m[1]).read_bytes()).decode() + ")"


if len(sys.argv) > 1:
    html = re.sub(
        r'<link rel="stylesheet" href="([^"]+)">',
        lambda m: "<style>" + re.sub(r"url\((vendor/[^)]+)\)", fuente, (AQUI / m[1]).read_text(encoding="utf-8")) + "</style>",
        html,
    )
    html = re.sub(
        r'<script src="([^"]+)"></script>',
        lambda m: "<script>" + (AQUI / m[1]).read_text(encoding="utf-8").replace("</script", "<\\/script") + "</script>",
        html,
    )
    Path(sys.argv[1]).write_text(html, encoding="utf-8", newline="\n")
