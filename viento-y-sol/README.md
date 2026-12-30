# Viento y sol en Chile

Mapa en https://nadir-observatorio.github.io/contaminantes-mediciones/viento-y-sol/

Parques eólicos y centrales solares de Chile, el año en que partieron, cuánta gente vive cerca de los aerogeneradores y en qué clase de suelo están los paneles. Se abre con `index.html`, sin instalar nada y sin conexión.

## Qué contiene

- `index.html`, `estilo.css`, `comun.js`, `textos.js` y `app.js`: el visor.
- `datos.js`, `formas.js`, `base.js` y `relieve.js`: los datos ya preparados.
- `datos.py`: lee la lista de centrales, reúne los aerogeneradores en conjuntos, cruza con el censo, los estudios de suelo y los procesos sancionatorios.
- `construir.py`: arma `index.html` y `datos.js`.
- `vendor/`: MapLibre GL JS y la tipografía Jost, con sus licencias.

## Cómo se rehacen los datos

```
pip install -r requirements.txt
python datos.py entradas
python construir.py
```

La carpeta `entradas` lleva:

- `reporte_centrales.xlsx`, del [Coordinador Eléctrico Nacional](https://infotecnica.coordinador.cl/).
- `aerogeneradores.json` y `paneles.json`, extraídos de [OpenStreetMap](https://download.geofabrik.de/south-america/chile.html) por sus etiquetas `generator:source` y `plant:source`.
- `censo.pkl`, manzanas y entidades rurales del [Censo 2024](https://censo2024.ine.gob.cl/) en una sola tabla.
- `suelos/`, la capacidad de uso de [Ciren](https://www.ciren.cl/) de Coquimbo al Maule.
- `Sancionatorios.csv`, de los datos abiertos de [SNIFA](https://snifa.sma.gob.cl/DatosAbiertos).

## Límites

- La población rural se publica por entidades grandes. Por eso se da un mínimo, un máximo y una estimación por superficie.
- Las distancias son referencias y no un límite legal.
- La superficie de paneles es la que está dibujada en OpenStreetMap.
- La clase describe el suelo según estudios de escala regional. No indica si se cultivaba.
- Un proceso sancionatorio reúne cargos y no prueba una infracción.

## Licencia

Código con licencia MIT. `formas.js` y la posición de los aerogeneradores derivan de OpenStreetMap, © colaboradores de OpenStreetMap, y se publican con licencia ODbL. La población viene del Censo 2024 del INE, CC BY-SA 4.0. Los demás datos conservan la condición de su fuente.

Camilo López Barra, geógrafo.
