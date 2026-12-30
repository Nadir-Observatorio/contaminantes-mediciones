# El aire de Chile en el tiempo

Mapa en https://nadir-observatorio.github.io/contaminantes-mediciones/aire/

Promedios anuales de MP2,5, MP10 y dióxido de azufre en las estaciones de monitoreo de Chile, promedio de MP2,5 en cada mes y los días con más ozono de cada año. Se abre con `index.html`, sin instalar nada y sin conexión.

## Qué contiene

- `index.html`, `estilo.css`, `comun.js`, `textos.js` y `app.js`: el visor.
- `datos.js`, `base.js` y `relieve.js`: los datos ya preparados.
- `anual.csv`, `mensual_mp25.csv` y `febrero_mp25.csv`: promedios calculados desde las series diarias del sistema oficial, leídas el 28 de diciembre de 2026.
- `ozono_anual.csv` y `ozono_meses.csv`: calculados desde los datos por hora leídos el 29 de diciembre de 2026. El valor del año es el percentil 99 del máximo diario de 8 horas, como en la norma. `ozono_sinca.js` es el código que los calculó en la página del sistema oficial.
- `estaciones.csv`: ubicación de las estaciones, reunida por el proyecto [SINCA-scraper-Chile](https://github.com/NicolasTorresSSNA/SINCA-scraper-Chile) (licencia MIT).
- `datos.py`: une los promedios con las estaciones, lleva todo a microgramos, corrige coordenadas y descarta los años que no sirven.
- `construir.py`: arma `index.html` y `datos.js`.
- `vendor/`: MapLibre GL JS y la tipografía Jost, con sus licencias.

## Cómo se rehacen los datos

```
pip install -r requirements.txt
python datos.py base.js
python construir.py
```

Los promedios vienen de las series diarias de cada estación, que publica el [Sistema de Información Nacional de Calidad del Aire](https://sinca.mma.gob.cl/). Un año entra con 274 días o más. Se prefiere el dato validado, luego el preliminar y al final el no validado.

## Límites

- El ozono se muestra solo en las estaciones que lo informan en partes por mil millones. Las otras tienen la unidad en duda. Se descartaron 11 años con picos sueltos.
- Comparar un año con el valor anual de la norma no equivale a declarar un incumplimiento. La ley usa tres años seguidos y estaciones calificadas.
- Las estaciones cambian de un año a otro.
- Parte de los promedios tiene la mayoría de sus días sin validar. El archivo lo indica.
- Una estación mide lo que hay en el aire y no quién lo emitió.

## Licencia

Código con licencia MIT. Los datos conservan la condición de su fuente.

Camilo López Barra, geógrafo.
