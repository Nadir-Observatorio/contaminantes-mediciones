"use strict";
// Textos, cortes y colores. Las cifras se calculan en app.js desde los datos.
const ESCALA = ["#1F5F86", "#6A9FB8", "#AFC9CF", "#E3DCC0", "#E0A03C", "#C2502B", "#741033"];
const MEDIDAS = [
  {k: "mp25", b: "MP2,5", c: 0, n: "Partículas finas, MP2,5", u: "µg/m³", dec: 1, norma: 20, oms: 5, dia: 50, lim: [5, 10, 15, 20, 30, 40]},
  {k: "meses", b: "MP2,5 por mes", c: 0, mes: 1, n: "El invierno en el aire", u: "µg/m³", dec: 0, lim: [5, 10, 15, 20, 35, 50]},
  {k: "mp10", b: "MP10", c: 1, n: "Partículas gruesas y finas, MP10", u: "µg/m³", dec: 0, norma: 50, oms: 15, dia: 130, lim: [15, 25, 37, 50, 65, 80]},
  {k: "so2", b: "Dióxido de azufre", c: 2, n: "Dióxido de azufre", u: "µg/m³", dec: 0, norma: 60, dia: 150, lim: [5, 15, 30, 60, 100, 150]},
  {k: "ozono", b: "Ozono", c: 3, n: "Ozono, los días más cargados", u: "µg/m³", dec: 0, norma: 120, igual: 1, oms: 100, dia: 120, lim: [60, 80, 100, 120, 140, 170]},
];
const QUE = [
  "Partículas de menos de 2,5 milésimas de milímetro, que llegan al fondo de los pulmones.",
  "",
  "Polvo, humo y hollín de hasta 10 milésimas de milímetro. Incluye las partículas finas.",
  "Gas que sale sobre todo al fundir cobre y al quemar carbón o petróleo.",
  "Gas que se forma con el sol a partir de lo que emiten autos, industrias y solventes. No es la capa de ozono, que está mucho más arriba y nos protege.",
];
const ZONAS = [["Todo Chile", []], ["De Arica a Antofagasta", ["Arica y Parinacota", "Tarapacá", "Antofagasta"]], ["Atacama y Coquimbo", ["Atacama", "Coquimbo"]], ["Valparaíso", ["Valparaíso"]], ["Metropolitana", ["Metropolitana"]], ["O'Higgins y Maule", ["O'Higgins", "Maule"]], ["Ñuble y Biobío", ["Ñuble", "Biobío"]], ["De La Araucanía a Magallanes", ["La Araucanía", "Los Ríos", "Los Lagos", "Aysén", "Magallanes"]]];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const INCENDIOS = ["Maule", "Ñuble", "Biobío", "La Araucanía"];
const CONTEXTO = [
  {c: ["Puchuncaví", "Quintero", "Concón"], m: 2, t: "La fundición Ventanas dejó de operar el 31 de mayo de 2023. En la bahía siguen otras industrias.", f: "Superintendencia del Medio Ambiente", u: "https://snifa.sma.gob.cl/General/Descargar/1104374183"},
];
const FUENTES = [
  ["Sistema de Información Nacional de Calidad del Aire, Ministerio del Medio Ambiente", "https://sinca.mma.gob.cl/"],
  ["Norma de MP2,5, decreto 12 de 2011, Ministerio del Medio Ambiente", "https://normasaire.mma.gob.cl/nambientales/normas-de-calidad-del-aire/norma-primaria-de-calidad-del-aire-para-material-particulado-fino-mp25/"],
  ["Norma de dióxido de azufre, decreto 104 de 2018", "https://www.bcn.cl/leychile/navegar?idNorma=1131641"],
  ["Norma de ozono, decreto 112 de 2002", "https://www.bcn.cl/leychile/navegar?idNorma=208198"],
  ["Cumplimiento de las normas del aire en Santiago, 2022 a 2024, Superintendencia del Medio Ambiente", "https://snifa.sma.gob.cl/General/Descargar/1104417393"],
  ["Cumplimiento de las normas en 2026 en la red de Calama, Superintendencia del Medio Ambiente", "https://ppda.mma.gob.cl/wp-content/uploads/2026/11/DFZ-2026-327-II-NC.pdf"],
  ["Incendios forestales de febrero de 2023, reporte de Naciones Unidas en Chile", "https://chile.un.org/sites/default/files/2023-02/UN-SITREP%20No.2-Wildfires%20Chile%202023.pdf"],
  ["Guías de calidad del aire, Organización Mundial de la Salud, 2021", "https://www.who.int/publications/i/item/9789240034228"],
];
