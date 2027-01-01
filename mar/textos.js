"use strict";
// Textos, medidas y colores. Las cifras se calculan en app.js desde los datos.
const CLASES = ["#2A8C82", "#EFA58C", "#D9503F", "#8E1230"];
const VACIO = "#8493A5", AZUL = "#1F5F86";
const MEDIDAS = [
  {n: "Coliformes fecales", u: "NMP/100 ml", lim: [10, 100, 1000], umbral: 1000, dec: 0, t: "Bacterias fecales en el mar", corto: "bacterias fecales",
    frase: "sobre 1.000 bacterias fecales por 100 mililitros, el máximo chileno para bañarse en el mar", barra: "Muestras sobre 1.000 NMP/100 ml",
    e: "Son bacterias del intestino de personas y animales. Muestran que llegaron aguas servidas o fecas. Se cuentan como número más probable, NMP, en 100 mililitros. El mar las elimina en horas o días, así que cada muestra es una foto del momento.",
    q: "La norma chilena para bañarse en el mar fija un máximo de 1.000. Aquí sirve como referencia. Muchas estaciones están en puertos o caletas, no en playas."},
  {n: "Amonio", u: "mg/L", lim: [0.1, 0.5, 1], umbral: 0.5, dec: 2, t: "Amonio en el mar", corto: "amonio",
    frase: "sobre 0,5 miligramos de amonio por litro", barra: "Muestras sobre 0,5 mg/L", aviso: "Parte de la baja de los años noventa puede venir del cambio de laboratorio.",
    e: "Llega con las aguas servidas, los residuos de pesqueras y la acuicultura. En exceso alimenta algas, y parte de él puede dañar a los peces.",
    q: "Chile no tiene un límite general de amonio en el mar. El corte de 0,5 se eligió porque todos los laboratorios podían medirlo. El laboratorio cambió varias veces antes de 2003, y parte de la baja de esos años puede venir de ahí."},
  {n: "Cobre disuelto", u: "µg/L", lim: [2, 5, 10], umbral: 5, dec: 1, t: "Cobre disuelto en el mar", corto: "cobre disuelto",
    frase: "sobre 5 microgramos de cobre disuelto por litro", barra: "Muestras sobre 5 µg/L",
    e: "Es la parte del cobre que queda libre en el agua. Está en el mar de forma natural en cantidades muy bajas. Sube con minería, puertos y pinturas de barcos.",
    q: "Chile no tiene un límite general de cobre en el mar. El corte de 5 se eligió porque todos los laboratorios podían medirlo. Se usa desde 2007. Antes se medía el cobre total, con límites de laboratorio que cambiaban de un año a otro."},
];
const TRAMOS = [[1993, 1995], [1996, 1998], [1999, 2001], [2002, 2004], [2005, 2007], [2008, 2010], [2011, 2014], [2015, 2017], [2019, 2020], [2021, 2023]];
const REGIONES = {0: "Todo Chile", 1: "Arica y Parinacota", 2: "Tarapacá", 3: "Antofagasta", 4: "Atacama", 5: "Coquimbo", 6: "Valparaíso", 7: "Ñuble", 8: "Biobío", 9: "Los Lagos", 10: "Aysén", 11: "Magallanes"};
const FUERA = {"Isla de Pascua": "Isla de Pascua queda fuera del mapa.", "Bahía Fildes": "Bahía Fildes está en la Antártica y queda fuera del mapa."};
// Antecedentes publicados de algunas bahías. No explican por sí solos cada medición.
const CONTEXTO = {
  "Valparaíso": ["Las aguas servidas del Gran Valparaíso salen al mar sobre todo por el emisario submarino de Loma Larga.", "Universidad de Playa Ancha, informe de julio de 2023", "https://www.upla.cl/noticias/wp-content/uploads/2023/07/INFORME-AMBIENTAL-LOMA-LARGA-HUB-AMBIENTAL-UPLA-07-2023.pdf"],
  "Playa Ancha": ["Frente a este sector descarga el emisario submarino de Loma Larga.", "Universidad de Playa Ancha, informe de julio de 2023", "https://www.upla.cl/noticias/wp-content/uploads/2023/07/INFORME-AMBIENTAL-LOMA-LARGA-HUB-AMBIENTAL-UPLA-07-2023.pdf"],
  "Chañaral": ["La bahía recibió relaves de cobre durante gran parte del siglo XX. El estudio citado cubre de 1938 a 1990.", "Vergara, 2011, Cuadernos de Historia", "https://doi.org/10.4067/s0719-12432011000200005"],
};
const FUENTES = [
  ["Mediciones de calidad de aguas y sedimentos, portal Líneas de Base Públicas, Ministerio del Medio Ambiente, licencia CC0", "https://lineasdebasepublicas.mma.gob.cl/datos_abiertos/dataset/mediciones-de-calidad-de-aguas-y-sedimentos"],
  ["Emisiones a cuerpos de agua 2024, Registro de Emisiones y Transferencias de Contaminantes, licencia CC BY", "https://datosretc.mma.gob.cl/dataset/emisiones-al-agua"],
  ["Emisarios submarinos industriales, IDE de la Superintendencia del Medio Ambiente, consulta de diciembre de 2026", "https://ide.sma.gob.cl/"],
  ["Norma de calidad para bañarse en el mar, decreto 144 de 2008", "https://www.bcn.cl/leychile/navegar?idNorma=1001042"],
  ["Respuesta de la Superintendencia de Servicios Sanitarios sobre emisarios, marzo de 2025", "https://static.theclinic.cl/media/2025/03/08-040047_8tgz_Respuestas-Superintendencia-de-Servicios-Sanitarios-a-The-Clinc-06-de-marzo-de-2025-.docx.pdf"],
];
