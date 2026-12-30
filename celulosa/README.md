# Celulosa y río Cruces

Mapa en https://nadir-observatorio.github.io/contaminantes-mediciones/celulosa/

El censo mensual de cisnes de cuello negro del santuario del río Cruces, la calidad del agua río arriba y río abajo de la planta de celulosa, y lo que declaran descargar las ocho plantas de pulpa de Chile. Se abre con `index.html`, sin instalar nada y sin conexión.

## Qué contiene

- `index.html`, `estilo.css`, `comun.js`, `textos.js` y `app.js`: el visor.
- `datos.js`, `base.js` y `relieve.js`: los datos ya preparados.
- `cisnes.csv`: 312 censos mensuales, enero de 2000 a diciembre de 2025.
- `descargas.csv`: toneladas declaradas por planta, año y contaminante, 2006 a 2024.
- `datos.py`: lee el registro de la Dirección General de Aguas y arma `datos.json`.
- `base.py`: recorta cauces y cuerpos de agua.
- `construir.py`: arma `index.html` y `datos.js`.
- `vendor/`: MapLibre GL JS y la tipografía Jost, con sus licencias.

## Cómo se rehacen los datos

```
pip install -r requirements.txt
python datos.py calidad_agua_historico.txt
python construir.py
```

- El registro de calidad de aguas se descarga de la [Dirección General de Aguas](https://snia.mop.gob.cl/).
- Los censos vienen del [informe de avifauna de diciembre de 2025](https://parqueslosrios.cl/sitio/wp-content/uploads/2026/02/Diciembre-2025.pdf), anexo 5.4.
- Las descargas, del [RETC](https://datosretc.mma.gob.cl/dataset/emisiones-al-agua), licencia CC BY.

## Límites

- Los datos muestran cuándo y dónde cambió el agua. No prueban por qué se fueron los cisnes.
- Antes de 2005 solo hay una estación, Rucaco.
- Las toneladas son declaraciones de cada empresa. Las que superan cinco veces los años vecinos se marcan como dudosas y no se suman.

## Licencia

Código con licencia MIT. Los datos conservan la condición de su fuente.

Camilo López Barra, geógrafo.
