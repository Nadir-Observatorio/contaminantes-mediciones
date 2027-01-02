"""Sigue cada punto de río medido aguas abajo, por el mismo río, y guarda el tramo que le corresponde.

El tramo termina en el siguiente punto medido, donde el río se junta con otro, o a 20 kilómetros. No pasa al río que lo
recibe, porque ahí el agua se mezcla. La red de drenaje no trae el sentido del agua, así que se deduce en este orden.
1. La altura de las estaciones de la DGA que están sobre ese cauce.
2. Entre Arica y Chaitén los ríos bajan de la cordillera al mar. Contra la altura, esta regla acierta en 62 de 64 ríos.
3. La punta que toca un cauce más largo es la desembocadura.
Si nada de eso alcanza, el punto queda sin tramo y solo vale para el lugar donde se midió.
"""

import re
import unicodedata
from collections import defaultdict
from dataclasses import dataclass, field
from pathlib import Path

import geopandas as gpd
import networkx as nx
import numpy as np
import pyogrio
import shapely
from networkx.utils import UnionFind
from scipy.spatial import cKDTree
from scipy.spatial.distance import cdist
from shapely.geometry import LineString, MultiPoint, Point

UTM = 32719
TOPE = 20_000.0  # metros aguas abajo
LEJOS = 3_000.0  # entre el punto y su cauce
HUECO = 2_500.0  # cortes de la red dentro de un mismo río
DE_ESTE_A_OESTE = range(12, 109)  # códigos de cuenca de la DGA
CORTE = re.compile(
    r"\b(en|antes|ante|aab|entrada|despues|aguas|a|sobre|bajo|frente|desde|junta|camino|ruta|bt|bocatoma|desembocadura|afluente|pasado|sector|"
    r"puente|nacimiento|salida|abajo|arriba|entre|con|angostura)\b"
)


@dataclass
class Punto:
    i: int
    nombre: str
    estacion: str
    x: float
    y: float
    rio: str = ""
    lejos: float = 0.0
    nodo: tuple[float, float] | None = None
    tramo: list[tuple[float, float]] = field(default_factory=list)
    km: float = 0.0
    fin: str = ""
    sigue: int | None = None
    regla: str = ""


def simple(s: str) -> str:
    s = "".join(c for c in unicodedata.normalize("NFD", str(s).lower()) if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


def nombre_rio(s: str) -> str:
    p = simple(s).split(" ")
    resto = CORTE.split(" ".join(p[1:]))[0].strip()
    return f"{p[0]} {resto}" if resto else " ".join(p)


def igualar(k: str) -> str:
    """Junta las formas de escribir un mismo río, como Calle Calle y Callecalle, o Aysén y Aisén."""
    p = k.replace("y", "i").split(" ")
    return p[0] + " " + "".join(p[1:])


def leer_red(ruta: Path) -> gpd.GeoDataFrame:
    g = pyogrio.read_dataframe(ruta, columns=["Nombre", "Dren_Tipo"]).to_crs(UTM).explode(index_parts=False).reset_index(drop=True)
    g["k"] = g.Nombre.fillna("").map(simple)
    g = g[~g.Dren_Tipo.fillna("").str.lower().str.contains("canal") & (g.k != "") & (g.length > 0)].copy()
    g["geometry"] = shapely.force_2d(g.geometry.values)
    return g


def grafo(lineas: gpd.GeoSeries) -> nx.Graph:
    """La red de un río. Los cortes de hasta HUECO metros se unen por sus puntos más cercanos."""
    g = nx.Graph()
    for linea in lineas:
        c = [tuple(float(v) for v in np.round(q)) for q in linea.coords]
        g.add_edges_from((a, b, {"w": float(np.hypot(a[0] - b[0], a[1] - b[1]))}) for a, b in zip(c, c[1:]) if a != b)
    partes = [list(c) for c in nx.connected_components(g)]
    arboles = [cKDTree(np.array(c)) for c in partes]
    unir = []
    for i in range(len(partes)):
        for j in range(i + 1, len(partes)):
            if (arboles[i].mins - HUECO > arboles[j].maxes).any() or (arboles[j].mins - HUECO > arboles[i].maxes).any():
                continue
            d, k = arboles[j].query(np.array(partes[i]), distance_upper_bound=HUECO)
            m = int(np.argmin(d))
            if d[m] <= HUECO:
                unir.append((float(d[m]), i, j, partes[i][m], partes[j][int(k[m])]))
    juntas = UnionFind(range(len(partes)))
    for d, i, j, a, b in sorted(unir, key=lambda q: q[0]):
        if juntas[i] != juntas[j]:
            juntas.union(i, j)
            g.add_edge(a, b, w=max(d, 0.1))
    return g


def desembocadura(k: str, h: nx.Graph, arbol: cKDTree, aqui: list[Punto], cotas: list, red: gpd.GeoDataFrame, largo: dict[str, float]):
    """La punta del río por donde sale el agua, y la regla con que se supo."""
    nodos = arbol.data
    # Los ríos anchos vienen dibujados por sus dos orillas y forman un anillo. Las puntas son los dos nodos más separados en línea recta
    borde = np.array(shapely.get_coordinates(MultiPoint(nodos).convex_hull))
    a, b = (tuple(borde[i]) for i in np.unravel_index(np.argmax(cdist(borde, borde)), (len(borde), len(borde))))
    desde_a = nx.single_source_dijkstra_path_length(h, a, weight="w")
    total = desde_a[b]
    z = []
    for x, y, cota, rio in cotas:
        d, j = arbol.query((x, y))
        if d <= (1500 if rio == k else 250):
            z.append((desde_a[tuple(nodos[j])], cota))
    if len(z) > 1 and np.ptp([q[0] for q in z]) > 1500 and np.ptp([q[1] for q in z]) >= 8:
        c = np.corrcoef(np.array(z, float).T)[0, 1]
        if abs(c) > 0.5:
            return (b if c < 0 else a), "altura"
    recto = float(np.hypot(a[0] - b[0], a[1] - b[1]))
    if recto > 3000 and abs(a[0] - b[0]) > 0.5 * recto and int(np.median([int(q.estacion[:3]) for q in aqui])) in DE_ESTE_A_OESTE:
        return min(a, b), "oeste"
    f = []
    for p in (a, b):
        otros = {q for q in red.k.iloc[red.sindex.query(Point(p).buffer(400))] if q != k}
        f.append(max((largo[q] for q in otros), default=0.0))
    if max(f) > total and max(f) > 3 * min(f):
        return (a, b)[int(np.argmax(f))], "afluente"
    return None, ""


def seguir(ruta_red: Path, medidos: list[tuple[int, str, str, float, float]], cotas: list[tuple[str, float, float, float]]) -> list[Punto]:
    """medidos trae número, nombre, estación, longitud y latitud. cotas trae nombre, longitud, latitud y altura."""
    red = leer_red(ruta_red)
    red["k"] = red.k.map(igualar)
    por = {k: g.geometry for k, g in red.groupby("k")}
    largo = {k: float(g.length.sum()) for k, g in por.items()}
    pasar = lambda v: [(p.x, p.y) for p in gpd.GeoSeries(gpd.points_from_xy(*zip(*v)), crs=4326).to_crs(UTM)]
    puntos = [Punto(i, n, e, x, y) for (i, n, e, *_), (x, y) in zip(medidos, pasar([q[3:5] for q in medidos]))]
    alt = [(x, y, z, igualar(nombre_rio(n))) for (n, _, _, z), (x, y) in zip(cotas, pasar([q[1:3] for q in cotas]))]
    grupo: dict[str, list[Punto]] = defaultdict(list)
    for q in puntos:
        g, k = Point(q.x, q.y), nombre_rio(q.nombre)
        cola = k.split(" ", 1)[-1]
        k = igualar(k)
        for c in (k, *(igualar(f"{t} {cola}") for t in ("rio", "estero", "quebrada", "rio del", "rio de", "rio de la", "quebrada de"))):
            if c in por and (d := float(por[c].distance(g).min())) <= LEJOS:
                q.rio, q.lejos = c, d
                break
        if q.rio:
            grupo[q.rio].append(q)
    for k, qs in grupo.items():
        g = grafo(por[k])
        for parte in list(nx.connected_components(g)):
            arbol = cKDTree(np.array(list(parte)))
            aqui = []
            for q in qs:
                d, j = arbol.query((q.x, q.y))
                if q.nodo is None and d <= q.lejos + 700:
                    q.nodo = tuple(arbol.data[j])
                    aqui.append(q)
            if not aqui:
                continue
            h = g.subgraph(parte)
            boca, regla = desembocadura(k, h, arbol, aqui, alt, red, largo)
            if boca is None:
                continue
            otros = {q.nodo: q for q in aqui}
            for q in aqui:
                camino = nx.dijkstra_path(h, q.nodo, boca, weight="w")
                q.tramo, q.regla, q.fin, metros = [q.nodo], regla, "junta", 0.0
                for a, b in zip(camino, camino[1:]):
                    metros += h[a][b]["w"]
                    q.tramo.append(b)
                    if b in otros:
                        q.fin, q.sigue = "punto", otros[b].i
                        break
                    if metros >= TOPE:
                        q.fin = "tope"
                        break
                q.km = metros / 1000
    return puntos


def a_grados(q: Punto, tolerancia: float = 60.0) -> LineString | None:
    if len(q.tramo) < 2:
        return None
    return gpd.GeoSeries([LineString(q.tramo).simplify(tolerancia)], crs=UTM).to_crs(4326).iloc[0]
