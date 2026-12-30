# El agua de los pozos

Visor del arsénico y el nitrato medidos en 976 pozos y vertientes de Chile por la Dirección General de Aguas. La mayoría es de sistemas de agua potable rural. Compara la mediana de cada pozo desde 2022 con el máximo para beber de la norma chilena, 0,01 mg/L de arsénico y 50 mg/L de nitrato.

Es agua del pozo. No es el agua de la llave, que puede venir tratada o mezclada.

Se abre con doble clic en `index.html`. No necesita servidor.

## La unidad del nitrato

La base trae el nitrato en cuatro códigos y con dos unidades. Aquí todo queda en miligramos de nitrato por litro.

| Código | Cómo viene | Qué se hizo |
|---|---|---|
| 6241 y 6250 | Como nitrógeno, aunque el rótulo dice NO3 | Se multiplica por 4,427 |
| 6240 | Como nitrógeno, salvo 2021 y el Maule de enero a mayo de 2022 | Se multiplica por 4,427. Lo dudoso queda fuera |
| 6280 | Desde 2022, como nitrato | Se usa igual. Quedan fuera Los Lagos de agosto de 2024, y Maule y Biobío de septiembre de 2024 |

La regla salió de comparar los mismos pozos entre un código y otro, lote por lote.

## La comuna de cada pozo

En 88 pozos la comuna del registro no es la de sus coordenadas. Se usa la de las coordenadas. En 59 las dos son vecinas y se dan por corregidos. En 29 quedan lejos, o el nombre del pozo contradice el lugar, y se marcan como dudosos. Otros 16 venían sin comuna y se completó. La tabla que se descarga trae las dos comunas.

## Rehacer los datos

1. Descargar `calidad_agua_historico.zip` desde https://mapas2.mop.gob.cl/ y la capa de agua potable rural desde https://ide.sma.gob.cl/
2. `python datos.py calidad_agua_historico.zip agua-potable-rural.zip`. Usa además `datos.py` de la carpeta `rios`.
3. `python comunas.py division_comunas.gpkg` deja cada pozo en la comuna de sus coordenadas y marca los dudosos. Pide el archivo de límites comunales.
4. `python construir.py`
5. `python recalculo.py calidad_agua_historico.zip` vuelve a contar por otra vía y compara.

Dependencias en `requirements.txt`.

Código con licencia MIT. Los datos conservan la condición de su fuente.
