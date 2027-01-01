# Qué se sabe del lugar donde vives

Página en https://nadir-observatorio.github.io/contaminantes-mediciones/tu-comuna/

Busca una comuna y muestra qué se ha medido cerca y a qué distancia, qué no aparece medido, si el aire mejora, cuándo está peor, de dónde viene el agua de la casa y a quién reclamar. Después entrega una salida distinta para doce usos.

- `datos.py` lee el `datos.js` de cada mapa y los límites comunales, y guarda `mapas.json`.
- `base.py` agrega población, agua de la casa, basura, escasez de agua y denuncias de ruido. Guarda `datos.json` y las tablas `lugares.csv`, `comunas.csv` y `aire_por_anio.csv`.
- `construir.py` arma `index.html` y `datos.js`. Con un nombre de archivo hace una vista de un solo archivo.
- `app.js` tiene la función `consultar`, que recibe un lugar y devuelve lo que se sabe de él. Todos los usos salen de ella.

```
pip install -r requirements.txt
python datos.py <carpeta de los mapas> <límites comunales.gpkg>
python base.py <carpeta de los mapas> <censo por manzana.gpkg> <carpeta con comunal.pkl> <sitios_rsd.xlsx> <decretos.shp> <denuncias_ruido.csv> <AAAA-MM-DD>
python construir.py
```

## Reglas

- Cerca quiere decir a 20 kilómetros o menos, en línea recta. Es una regla de esta página y no de una norma.
- La distancia parte en una manzana habitada en el centro de la población de la comuna, o en la ubicación de quien mira.
- Cada tema usa su propia norma o guía. No hay nota única.
- En el mar solo se comparan las muestras desde 2010. El mapa del mar muestra toda la serie.
- El agua de la casa viene del Censo 2024 y se muestra sola. No se cruza con los contaminantes.
- Los sitios de basura van con su tipo y su comuna. El catastro tiene datos de 2022 y no declara licencia, así que solo se entrega la distancia y no las coordenadas.
- Aire, ruido, pozos, ríos y lagos tampoco declaran licencia. En las tablas van con su comuna y sin coordenadas. Las coordenadas quedan en mar, marea roja y salmoneras.
- Los decretos de escasez vienen del registro de agosto de 2026. Un decreto cuenta hasta su fecha de término, porque el campo de vigencia del archivo marca vencidos.
- Una denuncia de ruido es un reclamo y no una medición. No se usa para ordenar comunas.
- Los datos de ruido por hora reunidos parten el 14 de diciembre de 2026. La guía de la OMS es para el promedio de un año.
- Salmoneras y marea roja llevan su propio color, porque muestran si algo salió mal alguna vez y no si hoy se pasa una norma.
- Un pozo marcado como dudoso en el mapa de pozos queda fuera, salvo que su nombre traiga la comuna del registro.
- Que algo no aparezca no quiere decir que no exista.

Código con licencia MIT. Los datos conservan la condición de su fuente. El agua de la casa y la población son del INE, CC BY-SA 4.0.

Camilo López Barra, geógrafo.
