"use strict";
// Qué se midió, quién puede estar expuesto y qué daño puede causar. Las fuentes están en conjunto.js.
const EXPR = "Quienes comen mariscos sacados de zonas con toxina, sobre todo los que se recolectan sin control sanitario. También pierden su trabajo quienes viven de la recolección cuando se cierra una zona. Este mapa no cuenta personas.";
const NOR = "Si un marisco se puede comer. El mapa muestra cuánta microalga había, no cuánta toxina tenían los mariscos. Las prohibiciones vigentes las informa la autoridad sanitaria.";
const MEDR = "La abundancia de la microalga en muestras de agua, en una escala de 0 a 9.";
const RIESGO = {
  paralizante: {n: "Toxina paralizante", corto: "Comer mariscos con esta toxina puede paralizar la respiración y matar en poco tiempo. Cocerlos no la elimina.", dano: "Empieza con hormigueo o adormecimiento en los labios, la lengua y las manos, y puede traer náuseas y debilidad. En los casos graves paraliza la respiración. No desaparece con la cocción, el limón ni el vinagre. Ante síntomas hay que ir de inmediato a un centro de salud."},
  diarreica: {n: "Toxina diarreica", corto: "Comer mariscos con esta toxina causa diarrea, vómitos y dolor de estómago. Cocerlos no la elimina.", dano: "Produce diarrea, náuseas, vómitos y dolor de estómago, casi siempre en las 2 horas siguientes. No se elimina con la cocción. Ante síntomas hay que ir a un centro de salud."},
  amnesica: {n: "Toxina amnésica", corto: "Comer mariscos con esta toxina causa vómitos y puede dañar la memoria. Cocerlos no la elimina.", dano: "Produce náuseas y vómitos y, en casos graves, confusión y pérdida de memoria. No se elimina con la cocción. Ante síntomas hay que ir de inmediato a un centro de salud."},
  potencial: {n: "Posible fuente de toxinas", corto: "Esta microalga puede producir toxinas que se acumulan en los mariscos. Su presencia no prueba que las haya.", dano: "El registro oficial la llama fuente potencial de toxinas. Por eso se vigila la microalga y se analizan los mariscos por separado."},
};
for (const r of Object.values(RIESGO)) {r.medido = MEDR; r.expuesto = EXPR; r.no = NOR; r.f = [DOC.isp, ["Síntomas de las toxinas marinas, guía clínica del CDC de Estados Unidos", "https://www.cdc.gov/harmful-algal-blooms/es/hcp/clinical-signs/symptoms-saltwater-harmful-algal-blooms.html"], DOC.minsal]}
const claveMarea = () => {const s = ESPECIES[sp].s; return s.includes("paralizante") ? "paralizante" : s.includes("diarreica") ? "diarreica" : s.includes("amnésica") ? "amnesica" : "potencial"};
