"use strict";
// Contenido editorial: puntos, medidas y cronología. Las cifras que salen de la base se calculan en app.js.
const PUNTOS = [
  {k: "9-12", n: "1", t: "San Francisco, bajo la faena", c: "San Francisco, bajo la faena", x: -70.33665, y: -33.18258},
  {k: "9-87", n: "2", t: "San Francisco en Paso Marchant", c: "San Francisco, P. Marchant", x: -70.34492, y: -33.2492},
  {k: "9-22", n: "3", t: "San Francisco antes del Yerba Loca", c: "San Francisco, final", x: -70.36411, y: -33.3409},
  {k: "9-23", n: "Y", t: "Yerba Loca, sin descargas de la faena", c: "Yerba Loca, sin descargas", x: -70.36407, y: -33.34459, aparte: true},
  {k: "mol", n: "M", t: "Río Molina, sin descargas de la faena", c: "Molina, sin descargas", x: -70.3912, y: -33.3761, aparte: true},
  {k: "9-28", n: "4", t: "Mapocho en Los Almendros", c: "Mapocho en Los Almendros", x: -70.39812, y: -33.37389},
  {k: "9-268", n: "5", t: "Mapocho antes de San Enrique", c: "Mapocho, San Enrique", x: -70.4735, y: -33.36263},
];
const MEDIDAS = {
  cu: {n: "Cobre", u: "mg/L", norma: .2, d: [.08, 1000], h: [.003, 500]},
  mn: {n: "Manganeso", u: "mg/L", norma: .2, d: [.08, 1000], h: [.003, 500]},
  as: {n: "Arsénico", u: "mg/L", norma: .1, d: [.0003, 10], h: [.0005, 10]},
  ph: {n: "pH", u: "", norma: 5.5, lineal: true, d: [3, 9], h: [2, 11]},
};
const COLOR = ["#86B9D6", "#93D0B4", "#43A98A", "#17806A", "#0A5548", "#04211D"];
const VECES = [1, 5, 25, 100, 500], ACIDO = [5.5, 5, 4.5, 4, 3.5];
const REFS = {
  yerba: ["Science of the Total Environment, 2021, cuenca alta del Mapocho", "https://doi.org/10.1016/j.scitotenv.2021.147266"],
  cargos: ["SMA, expediente D-310-2026", "https://snifa.sma.gob.cl/Sancionatorio/Ficha/4797"],
  medida: ["SMA, expediente MP-016-2026", "https://snifa.sma.gob.cl/MedidaProvisional/Ficha/536"],
  paraliza: ["SMA, expediente MP-018-2026", "https://snifa.sma.gob.cl/MedidaProvisional/Ficha/538"],
  biobio: ["BioBioChile, 8 de diciembre de 2026", "https://www.biobiochile.cl/especial/bbcl-investiga/noticias/articulos/2026/12/08/manganeso-12-veces-sobre-lo-tratable-y-acido-al-rio-como-los-bronces-termino-contaminando-el-mapocho.shtml"],
  dga: ["DGA, Laboratorio Ambiental", "https://sniaqa.mop.gob.cl/"],
  reporte: ["Reporte Minero, 17 de diciembre de 2026", "https://www.reporteminero.cl/noticia/noticias/2026/12/sma-formula-cargos-los-bronces-arriesga-13-8-millones"],
  cooperativa: ["Cooperativa, 19 de diciembre de 2026", "https://www.cooperativa.cl/noticias/pais/medioambiente/contaminacion/alerta-sanitaria-y-paralizacion-de-los-bronces-por-10-dias-tras-nuevo/2026-12-19/125036.html"],
  mega: ["Meganoticias, 25 de diciembre de 2026", "https://www.meganoticias.cl/nacional/539493-gobierno-anuncia-reapertura-total-de-bocatomas-rio-mapocho-agua-segura-para-el-riego-25-12-2026.html"],
  observatorio: ["Observatorio de Salud, Universidad Diego Portales, diciembre de 2026", "https://observatoriosalud.udp.cl/cms/wp-content/uploads/2026/12/Nota_Observatorio_Mapocho_manganeso_v2.html"],
  renueva: ["SMA, resolución exenta 3562, 28 de diciembre de 2026", "https://snifa.sma.gob.cl/General/Descargar/2070600009450"],
  tercera: ["La Tercera, 31 de diciembre de 2026", "https://www.latercera.com/nacional/noticia/los-bronces-gobierno-asegura-que-obras-resisten-el-aumento-de-los-deshielos-y-pide-a-la-empresa-iniciar-compensaciones-en-enero/"],
  redimin: ["REDIMIN, 30 de diciembre de 2026", "https://www.redimin.cl/el-deshielo-rebaso-una-tuberia-en-los-bronces-y-su-maximo-podria-adelantarse"],
};
const HITOS = [
  {d: "2026-11-24T12:00", t: "Cómo venía el río", x: q => `Entre enero y el 24 de noviembre el cobre en Los Almendros tuvo una mediana de ${q.antes("cu", "9-28")} mg/L, ${q.vecesAntes} veces la norma de riego. Parte de eso es natural. El Yerba Loca, que no recibe las descargas, marcó ${q.antes("cu", "9-23")}. Bajo la faena, el San Francisco ya traía ${q.antes("cu", "9-12")}.`, r: ["yerba", "medida"]},
  {d: "2026-11-25T03:40", t: "Primer derrame", x: q => `En la madrugada una falla eléctrica detiene las bombas y rebalsa solución ácida al estero. La faena estimó primero 5.600 m³ y después entre ${q.rebalse} m³. A la mañana siguiente Los Almendros pasa de ${q.val("cu", "9-28", "2026-11-25T08:35")} a ${q.val("cu", "9-28", "2026-11-26T09:26")} mg/L de cobre.`, r: ["cargos", "medida"]},
  {d: "2026-11-27T14:00", t: "Empieza la segunda descarga", x: q => `Desde el 27 de noviembre la faena descarga solución neutralizada al San Francisco. Según sus propios balances dura unos ${q.diasSegunda} días.`, r: ["medida", "biobio"]},
  {d: "2026-12-01T17:35", t: "Se detienen plantas de agua potable", x: q => `Seis de las ocho plantas que abastecen al sector oriente dejan de captar por el manganeso. Ese día Los Almendros marca ${q.val("mn", "9-28", "2026-12-01T17:35")} mg/L. La empresa recurre al agua del río Maipo.`, r: ["biobio", "observatorio"], m: "mn"},
  {d: "2026-12-05T10:53", t: "El mayor caudal de la segunda descarga", x: q => `La faena declara ${q.caudalMax} litros por segundo de promedio diario. En Los Almendros el pH baja a ${q.val("ph", "9-28", "2026-12-05T10:53")}.`, r: ["medida"], m: "ph"},
  {d: "2026-12-07T13:46", t: "Llega a los canales de riego", x: q => `Entre el 7 y el 9 de diciembre la DGA mide ${q.canales} canales que riegan con el Mapocho, aguas abajo de este mapa. El manganeso supera la norma en ${q.canalesMn} y el cobre en ${q.canalesCu}.`, r: ["dga"], m: "mn"},
  {d: "2026-12-17T10:48", t: "La autoridad formula cargos", x: () => "La Superintendencia del Medio Ambiente formula tres cargos, uno gravísimo, uno grave y uno leve, y envía los antecedentes al Consejo de Defensa del Estado. Son cargos, no una sanción.", r: ["cargos", "reporte"]},
  {d: "2026-12-19T10:44", t: "El derrame más grave", x: q => `Desde la medianoche vuelve a salir solución ácida. La faena reporta esa madrugada 340 litros por segundo y su balance posterior llega a ${q.caudalTercero}. A media mañana el laboratorio de la faena mide ${q.val("cu", "9-28", "2026-12-19T10:44")} mg/L de cobre en Los Almendros, unas ${q.vecesPeor} veces la norma, con pH ${q.val("ph", "9-28", "2026-12-19T10:44")}. Esa tarde la DGA, que mide por su cuenta, encuentra ${q.dga("cu", "9-28", "2026-12-19T14:50")} ahí y ${q.dga("cu", "9-22", "2026-12-19T15:29")} en el San Francisco. Ese día se ordena paralizar la faena.`, r: ["paraliza", "medida", "dga", "cooperativa"]},
  {d: "2026-12-23T11:35", t: "La solución ácida se sigue filtrando", x: q => `Una inspección encuentra solución ácida que llega al San Francisco desde los diques que contuvieron el derrame del 19. Los balances de la faena anotan ${q.filtra} litro por segundo desde el ${q.filtraDesde} hasta el ${q.filtraHasta}. Serían unos ${q.filtraTotal} litros, estimados y no medidos. Ese mismo 23 el Servicio Nacional de Geología y Minería ordena por su cuenta paralizar la faena, por el estado de un tranque de relaves. El 25 se reabren las bocatomas de riego.`, r: ["renueva", "medida", "mega"]},
  {d: "2026-12-28T09:23", t: "La autoridad cuenta 17 descargas", x: q => `La Superintendencia del Medio Ambiente registra al menos 17 descargas al San Francisco desde el 25 de noviembre y dice que las filtraciones continúan. La lista está en Fuentes. Extiende la paralización hasta el 15 de enero y ordena vaciar e impermeabilizar los diques. Esa mañana Los Almendros marca ${q.val("cu", "9-28", "2026-12-28T09:23")} mg/L de cobre, ${q.vecesUltima} veces la norma de riego. Antes de los derrames la mediana del año era ${q.antes("cu", "9-28")}.`, r: ["renueva", "medida"]},
  {d: "2026-12-30T11:44", t: "La faena sigue detenida", x: q => `El 29 el deshielo superó una tubería provisoria, y cerca del 5 % de esa agua pasó por restos del derrame. El ministro de Minería atribuyó a eso un alza del manganeso en San Enrique, que marcó 0,582 mg/L. El balance siguiente informó 0,485, el cese de las filtraciones y ningún aporte nuevo al San Francisco en dos días. La empresa sanitaria pide que se mantenga bajo 0,6 para volver a usar el río. El registro de la DGA en Los Almendros no bajó de pH ${q.phFinal} en el último día. La última muestra de laboratorio de esta página es del 28.`, r: ["tercera", "redimin"]},
];
// Las 17 descargas de la resolución 3562 de la SMA, considerando 26, páginas 6 y 7. Resumidas, con las cifras de ese documento.
const DESCARGAS_SMA = [
  ["25 nov", "Solución ácida", "Rebalse por una falla eléctrica. Duró más de 3 horas."],
  ["27 nov", "Agua neutralizada", "Descarga continua, unos 150 L/s medidos el 1 de diciembre. Su término se informó el 8."],
  ["9 dic", "No se indica", "Falla en el clarificador, 50 L/s."],
  ["11 dic", "Agua neutralizada", "Desborde de una canaleta, 3 L/s."],
  ["12 dic", "Agua neutralizada", "Desde una canaleta, 1,7 L/s."],
  ["13 dic", "Agua neutralizada", "Rotura de una tubería, 2,4 L/s."],
  ["13 dic", "No se indica", "Rebalse de una canaleta, unos 150 m³ por hora durante cerca de tres horas. Otros reportes lo fechan el 14."],
  ["14 dic", "Agua neutralizada", "Falla de tres bombas. Duró unos 45 minutos."],
  ["16 dic", "Agua de proceso", "Rotura en un tranque de relaves, unos 7,7 m³."],
  ["17 dic", "Agua neutralizada", "Falla de una tubería, 6 L/s."],
  ["18 dic", "Agua neutralizada", "Falla de una tubería, 7 L/s."],
  ["19 dic", "Solución ácida", "Hasta 349 L/s, según lo informado el día 20."],
  ["20 dic", "Las dos", "300 m³ por hora de agua neutralizada y 350 de solución ácida."],
  ["21 dic", "Solución ácida", "Filtración desde los diques, 10 L/s."],
  ["23 dic", "Solución ácida", "Filtración desde los diques, cerca de 1 L/s."],
  ["24 dic", "No se indica", "Nueva filtración desde los diques."],
  ["25 dic", "No se indica", "La filtración desde los diques continúa."],
];
