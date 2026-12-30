# Salmoneras y fondo marino

Mapa en https://nadir-observatorio.github.io/contaminantes-mediciones/salmoneras/

Resultado de los informes ambientales de los centros de cultivo de salmones entre Puerto Montt y el cabo de Hornos, de 2015 a 2024, centro por centro. El mapa y el gráfico comparten la misma latitud. Incluye el avance de las concesiones por año y una ficha de cada barrio. Se abre con `index.html`, sin instalar nada y sin conexión.

## Qué contiene

- `index.html`, `estilo.css`, `app.js` y `textos.js`: el visor.
- `datos.js`, `base.js` y `relieve.js`: los datos ya preparados.
- `oficial.csv`: informes aeróbicos y anaeróbicos por año y región, copiados de las tablas oficiales.
- `puntos.csv`: posición en pixeles y color de cada punto de los mapas oficiales, a 300 puntos por pulgada.
- `lectura.csv`: resultado asignado a cada centro, con la distancia en metros entre el punto y la concesión.
- `oxigeno.csv`: tramo de oxígeno disuelto a un metro del fondo, 2023 y 2024, leído del mismo modo.
- `asignar.py`: asigna los puntos a las concesiones.
- `datos.py`: junta concesiones, barrios y lecturas.
- `base.py`: dibuja el relieve desde GEBCO 2024 y recorta la base del visor de fuentes.
- `construir.py`: arma `index.html` y `datos.js`.
- `vendor/`: MapLibre GL JS y la tipografía Jost, con sus licencias.

## Cómo se rehace

```
pip install -r requirements.txt
python asignar.py subpesca_acuicultura.json
python datos.py subpesca_acuicultura.json
python base.py <carpeta del visor de fuentes> <carpeta con GEBCO 2024>
python construir.py
```

`subpesca_acuicultura.json` reúne las capas de concesiones y de agrupaciones de concesiones del [geoportal de la Subsecretaría de Pesca y Acuicultura](https://geoportal.subpesca.cl/), con las llaves `acuicultura` y `acs`. Su SHA-256 está en `datos.js`.

## Límites

- Los informes oficiales publican un mapa con un punto por centro, no una lista. El resultado de cada centro es una lectura de esos mapas y no reemplaza su informe ambiental.
- Se descartan los puntos con dos concesiones casi a la misma distancia.
- El mapa de Magallanes publicado para 2022 repite el de 2021 y no se usa.
- El mapa de 2023 y 2024 junta los dos años.
- Los porcentajes por año incluyen cultivos de moluscos.
- Anaeróbico no significa agua sin oxígeno. Es el resultado de superar el límite en alguna de las variables del informe.

## Licencia

Código con licencia MIT. Los datos son de la Subsecretaría de Pesca y Acuicultura, con la condición de citar la fuente.

Camilo López Barra, geógrafo.
