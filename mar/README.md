# El mar de Chile, 1993 a 2023

Mapa en https://nadir-observatorio.github.io/contaminantes-mediciones/mar/

Mediciones de coliformes fecales, amonio y cobre disuelto en bahías, canales y desembocaduras de Chile, y las descargas al mar que la industria declaró en 2024. El mapa y el gráfico comparten la misma latitud. Se abre con `index.html`, sin instalar nada y sin conexión.

## Qué contiene

- `index.html`, `estilo.css`, `app.js` y `textos.js`: el visor.
- `datos.js`, `base.js` y `relieve.js`: los datos ya preparados.
- `datos.py`: lee los archivos originales, corrige unidades y agrupa rubros.
- `base.py`: dibuja el relieve desde GEBCO 2024 y recorta la base del visor de fuentes.
- `construir.py`: arma `index.html` y `datos.js`.
- `vendor/`: MapLibre GL JS y la tipografía Jost, con sus licencias.

## Cómo se rehacen los datos

```
pip install -r requirements.txt
python datos.py calidad-de-aguas_-sedimentos-y-biota.csv riles-ckan-2024.xlsx ductos-emisario.esri.json
python construir.py
```

- El CSV se descarga del [portal Líneas de Base Públicas](https://lineasdebasepublicas.mma.gob.cl/datos_abiertos/dataset/mediciones-de-calidad-de-aguas-y-sedimentos), licencia CC0.
- La planilla, del [RETC](https://datosretc.mma.gob.cl/dataset/emisiones-al-agua), licencia CC BY.
- Los emisarios, de la infraestructura de datos espaciales de la Superintendencia del Medio Ambiente.

El SHA-256 de cada archivo está en `datos.js`.

## Límites

- No hay coliformes después de 2017 ni datos de 2018.
- En 2019 y 2020 la unidad de amonio y cobre estaba cambiada. Se corrigió.
- El laboratorio cambió varias veces. Los cortes elegidos son medibles en todos los períodos.
- Las toneladas de las termoeléctricas incluyen lo que ya traía el agua de mar que captan.
- No están los emisarios de aguas servidas de las sanitarias.

## Licencia

Código con licencia MIT. Los datos conservan la condición de su fuente.

Camilo López Barra, geógrafo.
