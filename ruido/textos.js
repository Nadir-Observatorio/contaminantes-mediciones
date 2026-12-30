"use strict";
// Textos, cortes y colores. Las cifras se calculan en app.js desde los datos.
const ESCALA = ["#1F5F86", "#6A9FB8", "#AFC9CF", "#E3DCC0", "#E0A03C", "#C2502B", "#741033"];
const CORTES = [45, 50, 55, 60, 65, 70];
const MEDIDAS = [
  {k: "hora", b: "Hora a hora", mes: 1, c: 0, n: "El ruido de cada hora", u: "dBA", dec: 0, lim: CORTES},
  {k: "noche", b: "De noche", c: 0, n: "El ruido de noche", u: "dBA", dec: 0, norma: 45, ref: "guía de la OMS", lim: CORTES},
  {k: "dia", b: "De día", c: 1, n: "El ruido de día", u: "dBA", dec: 0, norma: 65, ref: "", lim: CORTES},
];
const ZONAS = [["Todas las ciudades", []], ["Coquimbo y La Serena", ["Coquimbo"]], ["Valparaíso y Viña del Mar", ["Valparaíso"]], ["Gran Santiago", ["Metropolitana"]], ["Rancagua", ["O'Higgins"]], ["Gran Concepción", ["Biobío"]], ["Temuco", ["La Araucanía"]]];
const FUENTES = [
  ["Red de Monitoreo de Ruido Ambiental, Ministerio del Medio Ambiente", "https://ruido.mma.gob.cl/red-de-monitoreo-de-ruido-ambiental/"],
  ["Datos por hora que publica la red", "https://github.com/ppriede/DB-ruido-timescale-web_ruido"],
  ["Resultados de la red en 2022 y 2023, Ministerio del Medio Ambiente", "https://planesynormas.mma.gob.cl/archivos/2023/proyectos/Minuta_Red_Monitoreo_Ruido_MMA_NPCAR_Final_folio_1015-1026.pdf"],
  ["Expediente de la norma de calidad ambiental para ruido, en elaboración", "https://planesynormas.mma.gob.cl/normas/expediente/index.php?tipo=busqueda&id_expediente=938793"],
  ["Norma de ruido, decreto 38 de 2011", "https://www.bcn.cl/leychile/navegar?idNorma=1040928"],
  ["Guías de ruido ambiental, Organización Mundial de la Salud, 2018", "https://www.who.int/europe/publications/i/item/9789289053563"],
];
