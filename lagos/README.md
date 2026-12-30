# Los lagos de Chile

Mapa en https://nadir-observatorio.github.io/contaminantes-mediciones/lagos/

Transparencia del agua y fósforo total en lagos y lagunas de Chile, con mediciones de la Dirección General de Aguas. Se abre con `index.html`, sin instalar nada y sin conexión.

## Qué contiene

- `index.html`, `estilo.css`, `comun.js`, `textos.js` y `app.js`: el visor.
- `datos.js`, `base.js` y `relieve.js`: los datos ya preparados.
- `datos.py`: lee el registro, reúne las estaciones de cada lago, corrige unidades y asigna el contorno.
- `construir.py`: arma `index.html` y `datos.js`.
- `vendor/`: MapLibre GL JS y la tipografía Jost, con sus licencias.

## Cómo se rehacen los datos

```
pip install -r requirements.txt
python datos.py calidad_agua_historico.txt hidro_masas_lacustres.gpkg base.js
python construir.py
```

- El registro de calidad de aguas se descarga de la [Dirección General de Aguas](https://snia.mop.gob.cl/).
- Los contornos, de la [mapoteca de la Biblioteca del Congreso Nacional](https://www.bcn.cl/siit/mapas_vectoriales), base de 2008.
- `base.js` es la base de límites del visor de fuentes de la serie.

## Límites

- La mayoría se mide pocas veces al año. Los colores no clasifican los lagos.
- El fósforo se informaba en microgramos hasta 2013 y en miligramos desde 2014, con el mismo rótulo. Se llevó todo a microgramos.
- En los lagos del sur muchas mediciones de fósforo quedan bajo lo que el laboratorio puede medir.
- El registro no trae clorofila.

## Licencia

Código con licencia MIT. Los datos conservan la condición de su fuente.

Camilo López Barra, geógrafo.
