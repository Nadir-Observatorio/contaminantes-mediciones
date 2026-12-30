"use strict";
// Textos, cortes y colores. Las cifras se calculan en app.js desde los datos.
const TURBIO = ["#7A5215", "#B08A2E", "#6FA287", "#2F8FB0", "#114A80"];
const MEDIDAS = [
  {k: "t", n: "Transparencia", u: "m", dec: 1, lim: [1.5, 3, 6, 12], col: TURBIO, desde: 2021},
  {k: "p", n: "Fósforo total", u: "µg/L", dec: 0, lim: [10, 35, 100], col: ["#2F8FB0", "#6FA287", "#B08A2E", "#7A5215"], desde: 2014},
];
const ZONAS = [["Todo Chile", 91, -91], ["De Arica al Maule", 91, -36.4], ["Ñuble y Biobío", -36.4, -38.5], ["La Araucanía y Los Ríos", -38.5, -40.7], ["Los Lagos y Aysén", -40.7, -91]];
// Límites de las normas de calidad de dos lagos. Estación, límite de transparencia en metros
const NORMAS = {
  "Lago Villarrica": {c: "Promedio", f: "media", t: {"Pelagial centro": 9, "Litoral Pucón": 7, "Litoral norte": 7, "Litoral Villarrica": 7, "Litoral sur": 7, "La Poza": 7}, p: [[10, "centro"], [15, "orillas"]],
    nota: "La norma exige un promedio de 9 metros en el centro y de 7 en las orillas. La evaluación oficial usa dos años seguidos y su propio programa de muestreo, así que esta tabla es una referencia."},
  "Lago Llanquihue": {c: "Percentil 33", f: "p33", t: {"Puerto Octay (punto nuevo)": 13.5, "Ensenada": 16, "Puerto Varas (punto nuevo)": 12.5, "Frutillar (punto nuevo)": 14}, p: [[10, "todo el lago"]],
    nota: "La norma compara el percentil 33 de dos años. Aquí se usan todas las mediciones desde 2022, así que esta tabla es una referencia."},
};
const CONTEXTO = {
  "Lago Villarrica": [["La cuenca está declarada zona saturada desde 2017 por clorofila, transparencia y fósforo disuelto. Su plan de descontaminación se publicó en agosto de 2026 y rige por 15 años.", "Decreto 43 de 2017", "https://www.bcn.cl/leychile/navegar?idNorma=1121466"],
    ["El inventario del plan estima que llegan al lago 270,5 toneladas de fósforo al año. Un 63 % viene del arrastre de los suelos, naturales y usados por las personas, y un 26 % de las pisciculturas. La meta es bajar al menos 67,4 toneladas.", "Plan de descontaminación, Diario Oficial, 13 de agosto de 2026", "https://www.bcn.cl/leychile/navegar?idNorma=1227039"]],
  "Lago Llanquihue": [["La Superintendencia del Medio Ambiente concluyó que en 2021 y 2022 la transparencia no cumplió la norma en Ensenada, Puerto Varas y Frutillar, y sí en Puerto Octay.", "Informe de cumplimiento 2021 y 2022", "https://snifa.sma.gob.cl/General/Descargar/1104385512"]],
};
const FUENTES = [
  ["Calidad de aguas superficiales, registro histórico, Dirección General de Aguas", "https://snia.mop.gob.cl/"],
  ["Norma de calidad del lago Villarrica, decreto 19 de 2013", "https://www.bcn.cl/leychile/navegar?idNorma=1055224"],
  ["Informe de cumplimiento del lago Villarrica, 2019 y 2020, Superintendencia del Medio Ambiente", "https://snifa.sma.gob.cl/General/Descargar/1104287057"],
  ["Plan de descontaminación del lago Villarrica, Diario Oficial, 13 de agosto de 2026", "https://www.bcn.cl/leychile/navegar?idNorma=1227039"],
  ["Norma de calidad del lago Llanquihue, decreto 122 de 2009", "https://www.bcn.cl/leychile/navegar?idNorma=1014239"],
  ["Informe de cumplimiento del lago Llanquihue, 2021 y 2022, Superintendencia del Medio Ambiente", "https://snifa.sma.gob.cl/General/Descargar/1104385512"],
];
