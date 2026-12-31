"use strict";
// Textos y colores. Las cifras se calculan en app.js desde los datos.
const MODOS = [{k: "metales", b: "Metales"}, {k: "personas", b: "Personas"}, {k: "depositos", b: "Depósitos"}, {k: "medir", b: "Dónde medir"}, {k: "plan", b: "Ciudades"}, {k: "graneros", b: "Graneros"}];
const METALES = [{k: "as", n: "Arsénico", de: "de arsénico"}, {k: "pb", n: "Plomo", de: "de plomo"}, {k: "cu", n: "Cobre", de: "de cobre"}, {k: "hg", n: "Mercurio", de: "de mercurio"}, {k: "cd", n: "Cadmio", de: "de cadmio"}];
const LUGARES = [{k: "rel", b: "Sobre el relave", t: "en los relaves", m: "tomadas sobre los relaves"}, {k: "sed", b: "Sedimentos del entorno", t: "en los sedimentos del entorno", m: "de sedimentos tomadas en el entorno de los relaves"}];
// Cuántas veces la guía. El mismo corte sirve para los cinco metales
const CLASES = [[1, "Hasta la guía", "#F3E6C6"], [3, "De 1 a 3 veces", "#E2A95C"], [10, "De 3 a 10 veces", "#B95A2E"], [Infinity, "Más de 10 veces", "#6E1B2B"]];
const POCAS = "#C9CFD4", GENTEC = "#5A3A6E", MINIMO = 5;
const ESTADOS = [["Activo", "#1F7389"], ["Inactivo", "#D9A441"], ["Abandonado", "#8E1230"], ["En revisión", "#8FA0B0"]];
const ORDEN = ["Tarapacá", "Antofagasta", "Atacama", "Coquimbo", "Valparaíso", "Metropolitana", "O'Higgins", "Maule", "Aysén"];
const FUENTES = [
  ["Catastro de depósitos de relaves y geoquímica de depósitos de relaves, Sernageomin", "https://www.sernageomin.cl/catastro-relaves.html"],
  DOCR.sit,
  ["Monitoreo del estado de los relaves mineros en Chile, Cochilco, 2022", "https://www.comicivyt.cl/wp-content/uploads/2025/03/Cochilco-2022-Informe-Monitoreo-del-estado-relaves-min.pdf"],
  ["Estudio de 2026 que usa estos mismos datos y encuentra un corte entre dos tandas de mediciones", "https://www.mdpi.com/2075-163X/16/9/931"],
  DOCR.mma, DOCR.guia, DOCR.guia_pb, DOCR.norma, DOCR.d248, DOC.censo,
  ["Límites urbanos y zonas de los planes reguladores, Ministerio de Vivienda y Urbanismo", "https://geoide.minvu.cl/"],
  ["Establecimientos de educación escolar 2021, Ministerio de Educación, por IDE Chile, CC BY", "https://datos.gob.cl/dataset/categoria-geoespacial-instalaciones-y-edificaciones"],
];
