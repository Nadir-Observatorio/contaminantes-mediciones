# Mapocho 2026

Mapa en https://nadir-observatorio.github.io/contaminantes-mediciones/mapocho-2026/

Cobre, manganeso, arsénico y pH en el río San Francisco y el Mapocho alto, antes, durante y después de los derrames de noviembre y diciembre de 2026 en la faena Los Bronces, con el histórico de la Dirección General de Aguas desde 1974. Cada punto del mapa tiene su fila en el tiempo, ordenadas aguas abajo. Se abre con `index.html`, sin instalar nada y sin conexión.

## Qué contiene

- `index.html`, `estilo.css`, `app.js` y `textos.js`: el visor. `textos.js` guarda los puntos, la cronología y las referencias.
- `datos.js`, `base.js` y `relieve.js`: los datos ya preparados.
- `datos.py`: reúne las cinco fuentes de mediciones. Los SHA-256 de cada archivo usado quedan en `datos.js`.
- `base.py`: dibuja el relieve y traza los ríos.
- `construir.py`: arma `index.html` y `datos.js`. Con una ruta como argumento, guarda además todo en un solo archivo.

## Cómo se rehace

```
pip install -r requirements.txt
python datos.py <carpeta con los cinco archivos>
python base.py <carpeta del visor de fuentes> <Copernicus DEM S34 W071> <hidro_red.gpkg>
python construir.py
```

## Fuentes y licencias

- Laboratorio de la faena, expediente MP-016-2026 de la Superintendencia del Medio Ambiente, ordenado en https://github.com/javieraalvarezh/mapocho-bronces (CC BY 4.0).
- Las muestras de la faena del 23 al 28 de diciembre, de los mismos informes, ordenadas en https://github.com/miguelcarcamov/mapocho_sim.
- Dirección General de Aguas, Laboratorio Ambiental y base nacional de calidad de aguas, extractos de https://github.com/miguelcarcamov/mapocho_sim.
- Registro continuo de la DGA en Los Almendros, recopilado por Minería Transparente, https://mineriatransparente.cl/ (CC BY 4.0). Se pasó a minutos y se usa solo el pH.
- Descargas declaradas por la faena, reunidas en https://github.com/gaolivaresm/mapocho-2026 (CC BY 4.0). La filtración del 22 al 28 de diciembre viene del balance de la faena del día 28.
- Lista de 17 descargas de la resolución exenta 3562 de la Superintendencia del Medio Ambiente, expediente MP-018-2026.
- Relieve del Copernicus DEM de 30 metros, © DLR e.V. 2010-2014 y © Airbus Defence and Space GmbH 2014-2018, provisto bajo COPERNICUS por la Unión Europea y la ESA.
- Red hidrográfica de la Biblioteca del Congreso Nacional de Chile, SIIT.

Código con licencia MIT. Los datos conservan la condición de su fuente.

## Límites

- Las mediciones de la faena las encarga ella misma. Las de la DGA son menos y registran valores más bajos en casi todos los pares cercanos en el tiempo. Se muestran las dos.
- La norma de riego NCh 1333 se usa como referencia para el agua del río. No describe el agua potable.
- El caso está abierto. El visor muestra mediciones y hechos con fuente, y no determina responsabilidades.

Camilo López Barra, geógrafo.
