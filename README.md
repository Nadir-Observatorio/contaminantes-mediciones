# Contaminantes medidos en Chile

Página en https://nadir-observatorio.github.io/contaminantes-mediciones/

Doce mapas con mediciones de contaminación y energía en Chile. Cada carpeta es un visor completo, con sus datos, su código y su propio README. Se abren con `index.html`, sin instalar nada y sin conexión.

| Carpeta | Qué muestra | Fuente principal |
|---|---|---|
| `aire` | MP2,5, MP10, dióxido de azufre y ozono por estación, desde 1993 | SINCA, Ministerio del Medio Ambiente |
| `ruido` | Ruido junto a 17 calles, hora a hora, de noche y de día, desde diciembre de 2026 | Red de Monitoreo de Ruido Ambiental, Ministerio del Medio Ambiente |
| `viento-y-sol` | Parques eólicos y centrales solares, población cercana y suelo | Coordinador Eléctrico Nacional, OpenStreetMap, INE, Ciren |
| `relaves` | Metales en los relaves y en su entorno, y población cercana | Sernageomin, INE |
| `pozos` | Arsénico y nitrato en pozos y vertientes, desde 2022 frente al máximo para beber | Dirección General de Aguas |
| `rios` | Doce medidas de calidad del agua, desde 1965 | Dirección General de Aguas |
| `mapocho-2026` | Los derrames de la faena Los Bronces | Superintendencia del Medio Ambiente, Dirección General de Aguas |
| `celulosa` | Cisnes y agua del río Cruces, y descargas de ocho plantas | Dirección General de Aguas, RETC |
| `lagos` | Transparencia y fósforo | Dirección General de Aguas |
| `mar` | Bacterias fecales, amonio y cobre, y descargas | Programa de Observación del Ambiente Litoral, RETC |
| `marea-roja` | Microalgas del sur, 2006 a 2025 | Subsecretaría de Pesca y Acuicultura |
| `salmoneras` | Condición del fondo bajo las salmoneras, 2015 a 2024 | Subsecretaría de Pesca y Acuicultura |

La carpeta `tu-comuna` es la página [¿Lo que se mide llega hasta donde vives?](https://nadir-observatorio.github.io/contaminantes-mediciones/tu-comuna/). Busca una comuna y dice a qué parte de su gente alcanza lo medido, y al tocar un barrio responde por ese lugar. El alcance depende del riesgo y no del límite comunal. A los mapas les suma la población y el agua de la casa del Censo 2024, los sitios de basura de SUBDERE, los decretos de escasez de agua y las denuncias de ruido. Tiene doce usos, desde un colegio hasta una fiscalización. No calcula una nota única ni ordena las comunas por contaminación.

La carpeta `satelite` compara tres estimaciones de MP2,5 por satélite con las estaciones. No es un mapa.

Cada mapa tiene una vista Riesgo que separa lo que se midió, quién puede estar expuesto y qué daño puede causar, con sus fuentes. Los textos están en `riesgo.js`. La vista ¿Y ahora qué? resume lo que deja claro cada mapa, quién se hace cargo y qué puede hacer cada persona, con la ley que lo respalda. Está en `hacer.js`. Lo que comparten los doce mapas está en `conjunto.js`, `conjunto.css` y `hacer.js`, iguales en todas las carpetas. `niveles.py` agrega a cada `relieve.js` las versiones reducidas que se usan al ver todo el país.

El mapa de fuentes registradas está en [contaminantes-fuentes](https://github.com/Nadir-Observatorio/contaminantes-fuentes).

## Licencias

El código tiene licencia MIT. Los datos no. Cada uno conserva la condición de su fuente, que está en el README y en la vista Fuentes de cada carpeta. Las fuentes sin licencia declarada que usa `tu-comuna` van en sus tablas sin coordenadas. Lo que viene de OpenStreetMap se publica con licencia ODbL y lo que viene del Censo 2024, con CC BY-SA 4.0.

Camilo López Barra, geógrafo.

La portada se arma con `python portada.py`. Toma los datos de cada mapa, los pone en `portada_plantilla.html` y se detiene si un título no calza con los datos. No se edita `index.html` a mano.
