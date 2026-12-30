# Marea roja en el sur de Chile

Mapa en https://nadir-observatorio.github.io/contaminantes-mediciones/marea-roja/

Muestras de siete microalgas asociadas a toxinas entre Puerto Montt y el cabo de Hornos, de 2006 a 2025, mes a mes. El mapa y el gráfico comparten la misma latitud. Incluye el episodio de 2016 en ocho momentos. Se abre con `index.html`, sin instalar nada y sin conexión.

## Qué contiene

- `index.html`, `estilo.css`, `app.js` y `textos.js`: el visor. `textos.js` guarda la escala, la cronología y las referencias.
- `datos.js`, `base.js` y `relieve.js`: los datos ya preparados.
- `datos.py`: lee el archivo original, agrupa por estación y día y marca las estaciones comparables.
- `base.py`: dibuja el relieve desde GEBCO 2024 y recorta la base del visor de fuentes.
- `construir.py`: arma `index.html` y `datos.js`. Con una ruta como argumento, guarda además todo en un solo archivo.
- `vendor/`: MapLibre GL JS y la tipografía Jost, con sus licencias.

## Cómo se rehace

```
pip install -r requirements.txt
python datos.py mmr_nac_shp.zip
python base.py <carpeta del visor de fuentes> <carpeta con GEBCO 2024>
python construir.py
```

El archivo `mmr_nac_shp.zip` se descarga del [geoportal de la Subsecretaría de Pesca y Acuicultura](https://geoportal.subpesca.cl/portal/home/item.html?id=f1e5bad853d94ea29f2f4f44ac1dd9b0). La versión usada es de enero de 2026 y su SHA-256 está en `datos.js`.

## Límites

- El nivel es una abundancia relativa de 0 a 9. No mide toxina en los mariscos ni reemplaza a la autoridad sanitaria.
- La red mide en canales, fiordos y golfos. No tiene estaciones en la costa abierta de Chiloé frente a Cucao.
- Los porcentajes por año usan solo las estaciones con muestras en cinco meses o más de cada año entre 2009 y 2024.

## Licencia

Código con licencia MIT. Los datos son de la Subsecretaría de Pesca y Acuicultura y del Instituto de Fomento Pesquero, con la condición de citar la fuente.

Camilo López Barra, geógrafo.
