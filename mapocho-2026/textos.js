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
  dinamo: ["El Dínamo, 27 de diciembre de 2026", "https://www.eldinamo.cl/pais/2026/12/27/los-bronces-gobierno-afirma-que-agua-continua-siendo-segura-y-que-no-hay-nuevas-descargas/"],
  observatorio: ["Observatorio de Salud, Universidad Diego Portales, diciembre de 2026", "https://observatoriosalud.udp.cl/cms/wp-content/uploads/2026/12/Nota_Observatorio_Mapocho_manganeso_v2.html"],
  mostrador: ["El Mostrador, 26 de diciembre de 2026", "https://www.elmostrador.cl/noticias/pais/2026/12/26/los-bronces-tribunal-ambiental-autoriza-extender-paralizacion-hasta-el-15-de-enero/"],
  navidad: ["Cooperativa, 28 de diciembre de 2026", "https://www.cooperativa.cl/noticias/pais/medioambiente/contaminacion/pese-a-estar-clausurada-los-bronces-reconocio-otro-derrame-en-el/2026-12-28/185139.html"],
  registro: ["El Mostrador, 29 de diciembre de 2026", "https://www.elmostrador.cl/noticias/pais/2026/12/29/registro-inedito-en-faena-los-bronces-confirma-que-emergencia-no-ha-sido-superada/"],
};
const HITOS = [
  {d: "2026-11-24T12:00", t: "Cómo venía el río", x: q => `Entre enero y el 24 de noviembre el cobre en Los Almendros tuvo una mediana de ${q.antes("cu", "9-28")} mg/L, ${q.vecesAntes} veces la norma de riego. Parte de eso es natural. El Yerba Loca, que no recibe las descargas, marcó ${q.antes("cu", "9-23")}. Bajo la faena, el San Francisco ya traía ${q.antes("cu", "9-12")}.`, r: ["yerba", "medida"]},
  {d: "2026-11-25T03:40", t: "Primer derrame", x: q => `En la madrugada una falla eléctrica detiene las bombas y rebalsa solución ácida al estero. La faena estimó primero 5.600 m³ y después entre ${q.rebalse} m³. A la mañana siguiente Los Almendros pasa de ${q.val("cu", "9-28", "2026-11-25T08:35")} a ${q.val("cu", "9-28", "2026-11-26T09:26")} mg/L de cobre.`, r: ["cargos", "medida"]},
  {d: "2026-11-27T14:00", t: "Empieza la segunda descarga", x: q => `Desde el 27 de noviembre la faena descarga solución neutralizada al San Francisco. Según sus propios balances dura unos ${q.diasSegunda} días.`, r: ["medida", "biobio"]},
  {d: "2026-12-01T17:35", t: "Se detienen plantas de agua potable", x: q => `Seis de las ocho plantas que abastecen al sector oriente dejan de captar por el manganeso. Ese día Los Almendros marca ${q.val("mn", "9-28", "2026-12-01T17:35")} mg/L. La empresa recurre al agua del río Maipo.`, r: ["biobio", "observatorio"], m: "mn"},
  {d: "2026-12-05T10:53", t: "El mayor caudal de la segunda descarga", x: q => `La faena declara ${q.caudalMax} litros por segundo de promedio diario. En Los Almendros el pH baja a ${q.val("ph", "9-28", "2026-12-05T10:53")}.`, r: ["medida"], m: "ph"},
  {d: "2026-12-07T13:46", t: "Llega a los canales de riego", x: q => `Entre el 7 y el 9 de diciembre la DGA mide ${q.canales} canales que riegan con el Mapocho, aguas abajo de este mapa. El manganeso supera la norma en ${q.canalesMn} y el cobre en ${q.canalesCu}.`, r: ["dga"], m: "mn"},
  {d: "2026-12-17T10:48", t: "La autoridad formula cargos", x: () => "La Superintendencia del Medio Ambiente formula tres cargos, uno gravísimo, uno grave y uno leve, y envía los antecedentes al Consejo de Defensa del Estado. Son cargos, no una sanción.", r: ["cargos", "reporte"]},
  {d: "2026-12-19T10:44", t: "El derrame más grave", x: q => `Desde la medianoche vuelve a salir solución ácida. La faena reporta esa madrugada 340 litros por segundo y su balance posterior llega a ${q.caudalTercero}. A media mañana el laboratorio de la faena mide ${q.val("cu", "9-28", "2026-12-19T10:44")} mg/L de cobre en Los Almendros, unas ${q.vecesPeor} veces la norma, con pH ${q.val("ph", "9-28", "2026-12-19T10:44")}. Ese día se ordena paralizar la faena.`, r: ["paraliza", "medida", "cooperativa"]},
  {d: "2026-12-26T10:44", t: "La faena sigue detenida", x: q => `El Servicio Nacional de Geología y Minería dispuso además una clausura por seguridad. El 25 se reabren las bocatomas de riego. El 26 el Tribunal Ambiental autoriza extender la paralización hasta el 15 de enero. El 27 la autoridad informa 0,470 mg/L de manganeso en la bocatoma San Enrique y ninguna descarga nueva en 24 horas. El 28 se conoció que la propia faena había informado unos 86.400 litros de solución ácida filtrados hacia el estero entre el 24 y el 25, desde los diques que contuvieron el derrame del 19. Ese día la autoridad contaba al menos 17 episodios desde noviembre. El ministro de Minería dijo el 29 que eran filtraciones y no derrames nuevos, y que habían cesado en el punto que revisó. La empresa sanitaria había pedido menos de 0,6, de forma sostenida, para volver a usar el río. El registro de la DGA en Los Almendros está otra vez sobre pH ${q.phFinal}. La última muestra de laboratorio de esta página es del 22, con ${q.val("cu", "9-28", "2026-12-22T10:13")} mg/L de cobre.`, r: ["mostrador", "mega", "dinamo", "navidad", "registro", "observatorio"]},
];
