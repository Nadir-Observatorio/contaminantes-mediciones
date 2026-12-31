# Relaves y metales en Chile

Mapa en https://nadir-observatorio.github.io/contaminantes-mediciones/relaves/

Arsénico, plomo, cobre, mercurio y cadmio medidos en los relaves de Chile y en sedimentos de su entorno, comuna por comuna, cuánta gente vive cerca de un depósito y dónde convendría medir primero. En Copiapó, Andacollo e Illapel, además, qué permite el plan regulador en ese suelo. Y un caso aparte, el arsénico en el suelo de Graneros, que no vendría de los relaves. Se abre con `index.html`, sin instalar nada y sin conexión.

## Qué contiene

- `index.html`, `estilo.css`, `comun.js`, `textos.js`, `ciudades.js`, `graneros.js`, `riesgo.js` y `app.js`: el visor.
- `datos.js`, `planes.js`, `suelo.js`, `formas.js`, `base.js` y `relieve.js`: los datos ya preparados.
- `datos.py`: cuenta depósitos, resume las muestras por comuna y cruza con el censo.
- `planes.py`: cruza el plan regulador de tres ciudades con los relaves y la gente. La regla de cada zona se asignó a mano leyendo la ordenanza.
- `suelo.py` y `suelo_rancagua_2012_2013.csv`: las 109 muestras de suelo de Rancagua y sus alrededores, y el programa que las prepara.
- `recalculo.py` y `recalculo_planes.py`: rehacen las cifras por otro camino y avisan si algo no calza.
- `construir.py`: arma `index.html` y `datos.js`.
- `vendor/`: MapLibre GL JS y la tipografía Jost, con sus licencias.

## Cómo se rehacen los datos

```
pip install -r requirements.txt
python datos.py entradas
python recalculo.py entradas
python planes.py entradas
python recalculo_planes.py entradas
python suelo.py
python construir.py
```

La carpeta `entradas` lleva, dentro de `bruto`:

- `sernageomin/`, el [catastro de depósitos de relaves 2026 y su geoquímica](https://www.sernageomin.cl/catastro-relaves.html), y los límites comunales.
- `minvu/ipt-*/`, los límites urbanos comunales. Aysén viene de `vectorial/capas/ipt_limites_urbanos.gpkg`.
- `vectorial/capas/ipt_zonificacion_detalle.gpkg`, las zonas de los planes reguladores del [Ministerio de Vivienda y Urbanismo](https://geoide.minvu.cl/). Va junto a `bruto`, no dentro.
- `ide-chile/`, los establecimientos escolares de 2021.
- `ine-censo2024/`, la cartografía del [Censo 2024](https://censo2024.ine.gob.cl/) de las nueve regiones con depósitos.

## Límites

- Se midió el relave y los sedimentos de su entorno. No es el suelo de las casas, ni el polvo del aire, ni lo que hay en el cuerpo de una persona.
- Vivir cerca no prueba exposición ni daño.
- La guía de comparación es canadiense y para suelo de casas y parques. Chile no tiene una norma de suelo.
- El arsénico no se distingue bien bajo 10 gramos por tonelada.
- El registro no trae la fecha de cada muestra.
- En Copiapó la capa de zonas no trae el plan del sector río de 2012. En esa franja las cifras por regla siguen el plan de 2002.
- El plan nuevo de Illapel fue aprobado por el Consejo Regional en 2024 y no se encontró su publicación. Aquí se usa el de 2009.
- La población rural se publica por entidades grandes. Por eso se da un mínimo, un máximo y una estimación por superficie. Con menos de 50 personas no se da la cifra.
- El suelo de Graneros se midió en 2012 y 2013, entre 20 y 30 centímetros de profundidad. No es la superficie ni el patio de una casa.

## Licencia

Código con licencia MIT. Los datos de Sernageomin no declaran una licencia y aquí solo se publican cuentas y medidas por comuna, sin nombres, dueños ni ubicación de los depósitos. Las muestras de suelo son de [Valdés Durán y otros, 2022](https://link.springer.com/article/10.1007/s10653-021-01098-4), CC BY 4.0, y se les agregó la comuna y el límite urbano. La población viene del Censo 2024 del INE, CC BY-SA 4.0.

Camilo López Barra, geógrafo.
