# El ruido de las calles de Chile

Mapa en https://nadir-observatorio.github.io/contaminantes-mediciones/ruido/

Ruido hora a hora, de noche y de día en 17 estaciones de la Red de Monitoreo de Ruido Ambiental, en seis zonas urbanas. Se abre con `index.html`, sin instalar nada y sin conexión.

## Qué contiene

- `index.html`, `estilo.css`, `comun.js`, `textos.js`, `riesgo.js` y `app.js`: el visor.
- `datos.js`, `base.js` y `relieve.js`: los datos ya preparados.
- `diario.csv` y `por_hora.csv`: promedios calculados desde los datos por hora de la red.
- `cosechar.py`: junta las horas que la red ha ido publicando.
- `datos.py`: calcula los promedios. `recalculo.py` los rehace por otro camino y los compara.
- `construir.py`: arma `index.html` y `datos.js`.
- `vendor/`: MapLibre GL JS y la tipografía Jost, con sus licencias.

## Cómo se calcula

El promedio usa la energía del sonido y no los decibeles. La noche va de 23 a 7 horas y el día de 7 a 23. Una noche o un día entra con tres de cada cuatro horas o más. Los datos son de la [Red de Monitoreo de Ruido Ambiental](https://ruido.mma.gob.cl/red-de-monitoreo-de-ruido-ambiental/), Ministerio del Medio Ambiente.

## Límites

- La serie parte el 14 de diciembre de 2026, en época de fiestas, y todavía no cubre un año. La guía de la OMS, 45 decibeles de noche, es para el promedio del año.
- Las estaciones están junto a calles. Dentro de una casa el nivel es otro.
- Son seis zonas urbanas y no todo el país.
- La red no indica si los datos ya fueron revisados.
- Chile no tiene todavía una norma para el ruido de la calle.

## Licencia

Código con licencia MIT. La red no declara licencia para sus datos. Aquí se publican promedios y se cita la fuente.

Camilo López Barra, geógrafo.
