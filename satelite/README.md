# MP2,5 por satélite contra las estaciones

**Resultado.** Ninguna de las tres estimaciones sirve para mostrar el MP2,5 de todo Chile. Fallan entre Talca y Puerto Montt. El mapa de aire sigue mostrando solo lo medido.

Años 2019 a 2021, 91 estaciones.

| Estimación | Zona | Estaciones | Error medio (µg/m³) | Correlación | Sobre la norma | Reconocidas | Falsas alarmas |
|---|---|---|---|---|---|---|---|
| LGHAP v2 | Talca a Puerto Montt | 40 | 6,7 | -0,04 | 24 | 8 | 7 |
| LGHAP v2 | Resto | 51 | 3,3 | 0,81 | 19 | 16 | 3 |
| SatPM V6.GL.03 | Talca a Puerto Montt | 40 | 6,4 | 0,33 | 24 | 8 | 5 |
| SatPM V6.GL.03 | Resto | 51 | 2,1 | 0,96 | 19 | 17 | 0 |
| SatPM V5.GL.07.02 | Talca a Puerto Montt | 40 | 5,5 | 0,30 | 24 | 12 | 4 |
| SatPM V5.GL.07.02 | Resto | 51 | 2,5 | 0,91 | 19 | 15 | 1 |

Con 2022 a 2024 las dos versiones de SatPM repiten el patrón. La correlación en el sur es de 0,33 y 0,39, y en el resto de 0,91 y 0,88. El detalle está en `resumen.csv`.

## Cómo se hizo

- Medido: promedio anual de cada estación, desde los datos del mapa de aire, que vienen de SINCA.
- Estimado: celda de 0,01 grados que contiene la estación. Se promedian los mismos años.
- Norma anual de 20 µg/m³.
- El corte entre 35 y 42 grados sur se eligió al ver los primeros resultados de LGHAP. Después se repitió en los otros dos productos y en otros años.
- Se probó también a favor del satélite, tomando la mejor de las 25 celdas vecinas. SatPM V6 reconoce entonces 10 de las 24 y V5, 14. LGHAP sube a 18, pero hay que conocer lo medido para elegir la celda.

## Dentro de cada ciudad

Entre Talca y Puerto Montt, el 53 % de la variación entre estaciones ocurre dentro de una misma área urbana. En el resto es el 5 %. En los 50 pares a 10 km o menos, la diferencia mediana es de 6,7 µg/m³ medida y de 0,5 (SatPM V6), 0,6 (SatPM V5) y 2,0 (LGHAP) estimada.

- No es toda la falla. Con una media por área urbana la correlación llega a 0,49.
- Se repite con 5 y 15 km, con 2022 a 2024, solo con años validados, sin Valdivia 2 y sin el Gran Concepción, que reúne la mayoría de los pares.
- Valdivia 2 promedia 8 µg/m³ y la otra estación de Valdivia 28, a 2,4 km. Por eso se probó también sin ella y no se usa como ejemplo.

`dentro_de_ciudad.py ..\aire\anual.csv` escribe `pares.csv` y `dentro_de_ciudad.csv`.

## Límites

- SatPM ajusta su estimación con mediciones de estaciones. Si usó las de Chile, este contraste lo favorece. No se comprobó cuáles usó.
- Una estación mide un punto y la celda promedia cerca de un kilómetro.
- La causa física no está probada. Lo que sí se midió es dónde se pierde la señal, ver Dentro de cada ciudad.

## Fuentes

- LGHAP v2, promedio anual, 10.5281/zenodo.11435542, CC BY 4.0.
- SatPM V6.GL.03 y V5.GL.07.02, Universidad Washington en San Luis, https://registry.opendata.aws/satpmdata/, CC BY 4.0.

Se rehace con `python contraste.py carpeta_con_los_satelites ..\aire\datos.json`. Pide numpy y h5py.
