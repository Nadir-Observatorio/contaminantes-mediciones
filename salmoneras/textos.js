"use strict";
// Textos y colores. Las cifras se calculan en app.js desde los datos.
const VERDE = "#2A8C82", ROJO = "#B8213D", VACIO = "#8493A5";
const VECES = ["#2A8C82", "#EFA58C", "#D9503F", "#8E1230"];
const OXIGENO = ["menos de 2,5", "de 2,5 a 5", "de 5 a 7,5", "de 7,5 a 10", "más de 10"];
const ZONAS = {0: "Todo el sur", 10: "Los Lagos", 11: "Aysén", 12: "Magallanes"};
const BANDAS = {0: [-55.6, -40.45], 10: [-43.95, -40.45], 11: [-47.0, -43.6], 12: [-55.4, -50.7]};
const ORIGEN = "https://geoportal.subpesca.cl/";
const INFORMES = [
  ["2015 y 2016", "https://www.subpesca.cl/portal/618/articles-98856_documento.pdf"],
  ["2017 y 2018", "https://www.subpesca.cl/portal/618/articles-105757_documento.pdf"],
  ["2019 y 2020", "https://www.subpesca.cl/portal/618/articles-113144_documento.pdf"],
  ["2021 y 2022", "https://www.subpesca.cl/portal/618/articles-120345_documento.pdf"],
  ["2023 y 2024", "https://www.subpesca.cl/portal/616/articles-128284_documento.pdf"],
];
