# Calidad del agua de Chile

Visor de doce medidas (cobre, arsénico, boro, molibdeno, mercurio, cadmio, fierro, manganeso, sulfato, cloruro, conductividad y pH) en ríos, pozos y lagos, por cuenca, subcuenca y subsubcuenca, desde 1965. Usa la base nacional de calidad de aguas de la Dirección General de Aguas.

El origen de cada elemento resume los informes por cuenca del "Diagnóstico y clasificación de los cursos y cuerpos de agua según objetivos de calidad" (DGA, 2004), publicados en mma.gob.cl. Cada resumen está en `textos.js` con su enlace.

Se abre con doble clic en `index.html`. No necesita servidor.

## Rehacer los datos

1. Descargar `calidad_agua_historico.zip` desde https://mapas2.mop.gob.cl/
2. `python datos.py calidad_agua_historico.zip`
3. `python base.py CARPETA_VISOR_FUENTES hidro_red.gpkg gebco.tif`
4. `python construir.py salida.html`

Dependencias en `requirements.txt`.

Código con licencia MIT. Los datos conservan la condición de su fuente.
