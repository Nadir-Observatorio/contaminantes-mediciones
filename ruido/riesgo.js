"use strict";
// Qué se midió, quién puede estar expuesto y qué daño puede causar. Las fuentes están en conjunto.js.
const RED = ["Resultados de la red en 2022 y 2023, Ministerio del Medio Ambiente", "https://planesynormas.mma.gob.cl/archivos/2023/proyectos/Minuta_Red_Monitoreo_Ruido_MMA_NPCAR_Final_folio_1015-1026.pdf"];
const CERCA = "Sobre todo quienes viven, estudian o se atienden al lado de calles con mucho tránsito. Este mapa no cuenta cuántas personas son.";
const NO_RUIDO = "Cuánto ruido entra a cada casa. Las estaciones están junto a calles, y dentro de una casa o a una cuadra el nivel es otro. La serie recién empieza, a mediados de diciembre de 2026, y la guía de la OMS es para el promedio del año. No dice si alguien se enfermó.";
const RIESGO = {
  noche: {n: "Ruido de noche", corto: "El ruido del tránsito altera el sueño. La OMS recomienda no pasar de 45 decibeles de noche.",
    medido: "El nivel de ruido en cada estación entre las 23 y las 7 horas, en decibeles A, que imitan cómo oye una persona.", expuesto: CERCA,
    dano: "Con 45 decibeles de noche, 3 de cada 100 personas tenían el sueño muy alterado, según los estudios que reunió la OMS. El riesgo sube cuando sube el ruido.", no: NO_RUIDO, f: [DOC.oms_ruido, RED]},
  dia: {n: "Ruido de día", corto: "Vivir con mucho ruido de tránsito molesta y, por años, se asocia a enfermedad del corazón.",
    medido: "El nivel de ruido en cada estación entre las 7 y las 23 horas, en decibeles A.", expuesto: CERCA,
    dano: "La OMS reunió estudios que asocian el ruido del tránsito con enfermedad de las arterias del corazón. Recomienda no pasar de 53 decibeles en un promedio de 24 horas que castiga la tarde y la noche. Ese promedio no es el mismo que se muestra aquí.", no: NO_RUIDO, f: [DOC.oms_ruido, RED]},
};
RIESGO.hora = {...RIESGO.noche, medido: "El nivel de ruido en cada estación a cada hora del día, en decibeles A, que imitan cómo oye una persona."};
