"use strict";
// Qué se midió, quién puede estar expuesto y qué daño puede causar. Las fuentes están en conjunto.js.
const FUENTES_NORMA = ["Reglamento del agua para consumo humano, decreto 735 de 1969, artículo 8", "https://www.bcn.cl/leychile/navegar?idNorma=197226"];
const miles = v => Math.round(v).toLocaleString("es-CL");
const quien = m => () => {
  const r = DATA.registro[m];
  return `Quien beba esa agua sin tratar. ${r.apr} de los pozos sobre el máximo son de sistemas de agua potable rural. ${r.hallados} de ellos se pudieron ubicar en el registro nacional de esos sistemas, donde suman ${miles(r.arranques)} conexiones. No se sabe cuánta gente recibe hoy esa agua ni si llega tratada o mezclada con la de otro pozo.`;
};
const NO_ES = "Que el agua de la llave tenga esa cantidad. Es agua del pozo, y el servicio puede tratarla, mezclarla o haber dejado de usarlo.";
const RIESGO = {
  as: {n: "Arsénico", corto: "Beber por años agua con arsénico causa cáncer y lesiones en la piel.",
    medido: "El arsénico total en el agua de pozos y vertientes. Se usa la mediana desde 2022 de cada uno.", expuesto: quien("as"),
    dano: "La Organización Mundial de la Salud lo relaciona con cáncer, lesiones en la piel, enfermedades del corazón y diabetes. Recomienda no pasar de 0,01 mg/L en el agua para beber, lo mismo que fija la norma chilena.",
    no: NO_ES + " Tampoco dice si alguien se enfermó ni de dónde viene el arsénico de cada pozo.", f: [DOC.oms_as, FUENTES_NORMA, toxfaq("Arsénico", 2)]},
  no3: {n: "Nitrato", corto: "El mayor peligro es para guaguas que toman leche preparada con esa agua. Su sangre puede llevar menos oxígeno.",
    medido: "El nitrato en el agua de pozos y vertientes, en miligramos de nitrato por litro. Se usa la mediana desde 2022 de cada uno.", expuesto: quien("no3"),
    dano: "El nitrato se transforma en nitrito y la sangre lleva menos oxígeno. Se ha visto en guaguas menores de 6 meses que tomaban leche preparada con agua con mucho nitrato, y puede matar. La Organización Mundial de la Salud fija el máximo de 50 mg/L pensando en ellas. Algunos estudios lo relacionan además con cáncer del tubo digestivo.",
    no: NO_ES + " Tampoco dice qué lo trajo a cada pozo. Fertilizantes, guano y fosas sépticas dejan la misma sustancia.", f: [["Nitrato y nitrito, resumen de salud de la agencia ATSDR de Estados Unidos", "https://www.atsdr.cdc.gov/es/toxfaqs/es_tfacts204.html"], ["Guía de agua para beber, fichas de cada sustancia, Organización Mundial de la Salud", "https://cdn.who.int/media/docs/default-source/wash-documents/water-safety-and-quality/dwq-guidelines-4/gdwq_4ed_with_third-addenda_chemical-fact-sheets.pdf"], FUENTES_NORMA]},
};
