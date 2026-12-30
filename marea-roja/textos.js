"use strict";
// Contenido editorial: microalgas, escala y cronología. Las cifras que salen de la base se calculan en app.js.
const ESPECIES = [
  {n: "Alexandrium catenella", corto: "A. catenella", t: "Marea roja", s: "toxina paralizante", d: "la microalga de la toxina paralizante"},
  {n: "Alexandrium ostenfeldii", corto: "A. ostenfeldii", s: "fuente potencial de toxinas"},
  {n: "Dinophysis acuminata", corto: "D. acuminata", s: "toxina diarreica"},
  {n: "Dinophysis acuta", corto: "D. acuta", s: "toxina diarreica"},
  {n: "Protoceratium reticulatum", corto: "P. reticulatum", s: "fuente potencial de toxinas"},
  {n: "Pseudo-nitzschia cf. australis", corto: "P. cf. australis", s: "toxina amnésica"},
  {n: "Pseudo-nitzschia cf. pseudodelicatissima", corto: "P. cf. pseudodelicatissima", s: "toxina amnésica"},
];
const ESCALA = [["Ausente", "0"], ["Raro", "1 a 5"], ["Escaso", "6 a 15"], ["Regular", "16 a 35"], ["Abundante", "36 a 75"], ["Muy abundante", "76 a 155"], ["Extremadamente abundante", "156 a 315"], ["Hiperabundante", "316 a 635"], ["Ultraabundante", "636 a 1.275"], ["Megaabundante", "1.276 a 2.555"]];
const COLOR = ["#CBD6DF", "#F7CDBB", "#F2AC93", "#E9836B", "#D9574A", "#BC2F3B", "#961735", "#6E0C32", "#47062A", "#1E0217"];
const REFS = {
  buschmann: ["Comisión científica convocada por el Gobierno y la Academia Chilena de Ciencias, informe final, noviembre de 2016", "https://www.economia.gob.cl/wp-content/uploads/2016/11/InfoFinal_ComisionMareaRoja_24Nov2016-1.compressed.pdf"],
  armijo: ["Armijo y otros, 2020, Marine Pollution Bulletin", "https://doi.org/10.1016/j.marpolbul.2019.110603"],
  alvarez: ["Toxins, 2019, vol. 11, 188", "https://doi.org/10.3390/toxins11040188"],
  frontiers: ["Frontiers in Marine Science, 2021, 612628", "https://doi.org/10.3389/fmars.2021.612628"],
  res539: ["Seremi de Salud de Los Lagos, Resolución 539 exenta de 2016", "https://www.bcn.cl/leychile/navegar?idNorma=1089789"],
  minsal: ["Ministerio de Salud, programa de marea roja", "https://www.minsal.cl/previene-intoxicaciones-por-marea-roja/"],
};
// d: fecha del hito; p: lugar que se marca en el mapa.
const HITOS = [
  {d: "2016-01-20", t: "La microalga ya abunda en Aysén", x: q => `En enero, ${q.enero} estaciones de la red marcaron muy abundante o más, todas al sur de los ${q.eneroNorte}° S. En Aysén no era algo nuevo. Los años anteriores muestran veranos parecidos.`},
  {d: "2016-02-13", t: "Llega al sur de Chiloé", x: q => `A mediados de febrero aparece muy abundante en ${q.febrero} estaciones al norte de los 44° S. Ese mismo mes, más al norte, otra microalga, <i>Pseudochattonella</i>, mata cerca de 40.000 toneladas de salmones en los centros de cultivo. Son dos floraciones distintas, y esta red no mide la segunda.`, r: ["buschmann", "frontiers"]},
  {d: "2016-03-11", t: "Los salmones muertos se vierten al mar", x: () => "En marzo se vierten algo más de 4.600 toneladas de salmones muertos, durante 10 días, en una zona a 75 millas náuticas de la costa. En esas semanas la microalga sigue muy abundante en el sur de Chiloé.", r: ["buschmann"], p: [-75.57, -41.785, "Zona del vertimiento"]},
  {d: "2016-04-05", t: "Toxina en Cucao, donde la red no mide", x: () => "El 5 de abril los mariscos de Cucao superan la norma, con 280 microgramos de toxina por 100 gramos. El máximo permitido es 80. Es la costa abierta del Pacífico y el monitoreo de este mapa no tiene estaciones ahí.", r: ["buschmann", "alvarez"], p: [-74.12, -42.63, "Cucao"]},
  {d: "2016-04-13", t: "Alcanza el canal de Chacao", x: q => `El 13 de abril una estación del canal marca nivel ${q.chacao}. ${q.unico}`, p: [-73.3664, -41.7736, "Canal de Chacao"]},
  {d: "2016-04-20", t: "Prohibición, alerta y zona de catástrofe", x: () => "El 20 de abril la autoridad sanitaria amplía la prohibición de extraer mariscos en Los Lagos. El 21 se decreta alerta sanitaria y el 29, zona de catástrofe en el borde costero. El 11 de mayo la alerta se extiende a Los Ríos.", r: ["res539", "minsal"]},
  {d: "2016-04-24", t: "Varan las machas en Cucao", x: () => "Desde el 24 de abril las machas quedan varadas en casi toda la playa, de unos 5 kilómetros. La toxina medida en ellas llega a 9.059 microgramos por 100 gramos el 20 de mayo, unas 113 veces la norma.", r: ["alvarez"], p: [-74.12, -42.63, "Cucao"]},
  {d: "2016-06-28", t: "Deja el centro y norte de Chiloé", x: q => `La última marca de muy abundante al norte de los 43° S es del ${q.ultima}. ${q.solo ? "Hasta 2025 ese nivel no vuelve a aparecer tan al norte en esta red. " : ""}Más al sur sí vuelve. Entre noviembre y diciembre, ${q.finAnio} estaciones de Los Lagos y Aysén marcan otra vez muy abundante.`},
];
const DEBATE = `<h3>¿Lo causó el vertimiento?</h3><p>No está resuelto, y conviene leer las dos posiciones.</p>
<p>La comisión científica convocada en 2016 explicó la floración por condiciones anómalas del clima y del océano. Sobre el vertimiento, estimó que el agua y los restos se movieron sobre todo mar afuera y hacia el norte, y no hacia Chiloé.</p>
<p>Un estudio publicado en 2020 modeló las corrientes y concluyó que pudieron llevar parte de esa contaminación a la costa y alimentar la segunda etapa, la del Pacífico.</p>
<p>Lo que muestra este mapa es que la microalga ya estaba muy abundante en Aysén y el sur de Chiloé antes del vertimiento. Eso no dice nada sobre lo que pasó después en la costa abierta, donde no hay estaciones.</p>`;
