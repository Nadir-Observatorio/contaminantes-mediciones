"use strict";
// Textos y colores. Las cifras se calculan en app.js desde los datos.
const VIENTO = "#12808F", SOL = "#E0A03C";
const SUELOS = [["Clases I a III, las mejores para cultivar", "#2F6B3A"], ["Clase IV, cultivo con limitaciones", "#9DBB62"], ["Clases VI a VIII, sin aptitud de cultivo", "#D3B98A"], ["Sin clasificar en el estudio", "#8FA0B0"], ["Fuera de los estudios usados", "#DCE3E9"]];
const MODOS = [{k: "crecimiento", b: "Crecimiento"}, {k: "vecinos", b: "Vecinos del viento"}, {k: "suelo", b: "Suelo bajo los paneles"}];
const ORDEN = ["Arica y Parinacota", "Tarapacá", "Antofagasta", "Atacama", "Coquimbo", "Valparaíso", "Metropolitana", "O'Higgins", "Maule", "Ñuble", "Biobío", "La Araucanía", "Los Ríos", "Los Lagos", "Aysén", "Magallanes"];
const CON_ESTUDIO = ["Coquimbo", "Valparaíso", "Metropolitana", "O'Higgins", "Maule"];
// Hechos de cada proceso, según el documento que lo abrió
const HECHOS = {
  "D-293-2025": ["Se abrió tras la muerte de cuatro cóndores entre 2021 y 2024 en el parque La Estrella.", "https://snifa.sma.gob.cl/General/Descargar/2060100088474"],
  "F-072-2024": ["Se abrió por choques de murciélagos con los aerogeneradores del parque Negrete.", "https://snifa.sma.gob.cl/General/Descargar/2060100077634"],
  "D-043-2018": ["Se abrió por el ruido que denunciaron juntas de vecinos cercanas al parque Cuel.", "https://snifa.sma.gob.cl/General/Descargar/2060100023143"],
  "D-327-2025": ["Tiene tres cargos. Uno es por no analizar bien los choques de aves y murciélagos en los informes de seguimiento del parque Campo Lindo.", "https://snifa.sma.gob.cl/General/Descargar/2060100089735"],
};
const FUENTES = [
  ["Reporte de centrales, Coordinador Eléctrico Nacional, diciembre de 2026", "https://infotecnica.coordinador.cl/"],
  ["Generación solar y eólica en 2025, según el Coordinador", "https://www.energiaestrategica.com/la-generacion-solar-y-eolica-logro-record-de-participacion-en-el-sistema-electrico-de-chile-en-2025/"],
  ["Energía renovable que no se pudo usar en 2025, según el Coordinador", "https://www.redimin.cl/coordinador-electrico-reporta-531-de-capacidad-ernc-y-record-de-303-conexiones-aprobadas-en-2025"],
  ["Aerogeneradores y paneles, colaboradores de OpenStreetMap", "https://www.openstreetmap.org/copyright"],
  ["Censo de Población y Vivienda 2024, Instituto Nacional de Estadísticas", "https://censo2024.ine.gob.cl/"],
  ["Capacidad de uso del suelo, estudios agrológicos de Ciren", "https://www.ciren.cl/"],
  ["Procesos sancionatorios, Superintendencia del Medio Ambiente", "https://snifa.sma.gob.cl/"],
  ["Guía para aplicar la norma de ruido a los parques eólicos, Servicio de Evaluación Ambiental, 2020", "https://sea.gob.cl/documentacion/guias-evaluacion-impacto-ambiental/aplicacion-norma-reglamento"],
  ["Norma de ruido, decreto 38 de 2011", "https://www.bcn.cl/leychile/navegar?idNorma=1040928"],
];
