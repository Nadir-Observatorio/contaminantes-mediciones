"use strict";
// Textos, cortes y colores. Las cifras se calculan en app.js desde los datos.
const ESCALA = ["#1F5F86", "#6A9FB8", "#AFC9CF", "#E0A03C", "#C2502B", "#741033"]; const GRIS = "#A3B0BB";
const MEDIDAS = [
  {k: "as", b: "Arsénico", n: "Arsénico en los pozos", max: .01, lim: [.0025, .005, .01, .025, .1], piso: .0002, techo: 20, marcas: [.001, .01, .1, 1, 10],
    que: "El arsénico está sobre todo en rocas y volcanes, y el agua lo disuelve."},
  {k: "no3", b: "Nitrato", n: "Nitrato en los pozos", max: 50, lim: [12.5, 25, 50, 75, 100], piso: .5, techo: 400, marcas: [1, 5, 10, 50, 100, 200],
    que: "El nitrato llega al agua subterránea desde fertilizantes, guano, fosas sépticas y aguas servidas."},
];
const ORDEN = ["Arica y Parinacota", "Tarapacá", "Antofagasta", "Atacama", "Coquimbo", "Valparaíso", "Metropolitana", "O'Higgins", "Maule", "Ñuble", "Biobío", "La Araucanía", "Los Ríos", "Los Lagos"];
const DE = {Metropolitana: "Metropolitana", Maule: "del Maule", "Biobío": "del Biobío"};
const FUENTES = [
  ["Calidad de aguas, registro histórico hasta diciembre de 2025, Dirección General de Aguas", "https://mapas2.mop.gob.cl/"],
  ["Reglamento del agua para consumo humano, decreto 735 de 1969, artículo 8", "https://www.bcn.cl/leychile/navegar?idNorma=197226"],
  ["Guía de agua para beber, fichas de cada sustancia, Organización Mundial de la Salud", "https://cdn.who.int/media/docs/default-source/wash-documents/water-safety-and-quality/dwq-guidelines-4/gdwq_4ed_with_third-addenda_chemical-fact-sheets.pdf"],
  ["Atlas de calidad del agua, Chile, 2020, página 68, Dirección General de Aguas", "https://repositoriodirplan.mop.gob.cl/biblioteca/bitstreams/fc497ad3-1522-447d-95a4-2fbd4b68a2a4/download"],
  ["Origen del arsénico en Chile, Scientific Reports, 2023", "https://doi.org/10.1038/s41598-023-38437-7"],
  ["Sistemas de agua potable rural, Dirección de Obras Hidráulicas, publicados por la Superintendencia del Medio Ambiente", "https://ide.sma.gob.cl/"],
];
