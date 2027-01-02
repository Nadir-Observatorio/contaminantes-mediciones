"use strict";
// "¿Y ahora qué?". Qué deja claro cada mapa, qué falta, quién se hace cargo y qué puede hacer cada persona.
// Igual en todas las carpetas. Las cifras se calculan con los datos del mapa a la vista. Cada cargo público lleva su ley.
const CA_ = n => `https://www.chileatiende.gob.cl/fichas/${n}`, BCN_ = n => `https://www.bcn.cl/leychile/navegar?idNorma=${n}`;
const LEYES = {
  sma: ["Ley de la Superintendencia del Medio Ambiente, artículo 21", BCN_(1010459)], fsma: ["Denuncias ambientales, ChileAtiende", CA_("86939-portal-ciudadano-de-denuncias-ambientales")],
  mma: ["Funciones del Ministerio del Medio Ambiente, ley 20.417, artículo 70", BCN_(1010459)], aguas: ["Código de Aguas, artículos 129 bis 3 y 299", BCN_(5605)], fdga: ["Denuncia por infracciones al Código de Aguas, ChileAtiende", CA_("134354-denuncia-por-infracciones-al-codigo-de-aguas")],
  sanitario: ["Código Sanitario, artículos 67 y 72", BCN_(5595)], beber: ["Reglamento del agua para consumo humano, decreto 735 de 1969, artículo 29", BCN_(197226)], minsal: ["Atención a las personas, Ministerio de Salud", "https://www.minsal.cl/departamento-de-atencion-a-las-personas/"],
  siss: ["Reclamo contra empresas sanitarias, ChileAtiende", CA_("4674-reclamo-contra-empresas-sanitarias-responsables-de-los-servicios-de-agua-potable-y-alcantarillado-urbano")], acuatica: ["Reglamento de contaminación acuática, decreto 1 de 1992, artículo 5", BCN_(7232)],
  muni: ["Ley de municipalidades, artículos 3 y 5", BCN_(251693)], transp: ["Ley de transparencia, artículos 10 y 14", BCN_(276363)], ruido: ["Norma de ruido, decreto 38 de 2011, artículo 5", BCN_(1040928)], relaves: ["Reglamento de depósitos de relaves, decreto 248 de 2007, artículo 3", BCN_(259901)],
  sernapesca: ["Consultas y denuncias a Sernapesca, ChileAtiende", CA_("86911-sistema-integral-de-informacion-y-atencion-ciudadana-siac-de-sernapesca")], infa: ["Informe ambiental de la acuicultura 2023 y 2024, Subsecretaría de Pesca y Acuicultura", "https://www.subpesca.cl/portal/616/articles-128284_documento.pdf"],
  isp: ["Marea roja, Instituto de Salud Pública", "https://ispch.cl/noticia/isp-refuerza-llamado-a-prevenir-intoxicaciones-por-marea-roja/"], res539: ["Prohibición de extraer mariscos de 2016, Seremi de Salud de Los Lagos", BCN_(1089789)], valdivia: ["Normas de calidad de la cuenca del río Valdivia, decreto 21 de 2024", "https://planesynormas.mma.gob.cl/archivos/DO_D.S._21_del_10.05.2024.pdf"],
};
// Acciones que se repiten. [título, texto, enlace, rótulo del enlace, leyes]
const ACCION = {
  sma: q => ["Denuncia a la Superintendencia", `Si ${q}, avisa a la Superintendencia del Medio Ambiente. Tiene 60 días hábiles para contarte el resultado.`, LEYES.fsma[1], "Denunciar a la Superintendencia", ["sma", "fsma"]],
  dga: q => ["Denuncia a la Dirección de Aguas", `Si ${q}, avisa a la Dirección General de Aguas, con el lugar y fotos.`, LEYES.fdga[1], "Denunciar a la Dirección de Aguas", ["aguas", "fdga"]],
  salud: q => ["Pregunta en Salud", `${q} Pide la respuesta por escrito a la Seremi de Salud.`, "https://oirs.minsal.cl/", "Escribir a Salud", ["sanitario", "minsal"]],
  datos: q => ["Pide el dato que falta", `Cualquier persona puede pedir ${q}. El servicio tiene 20 días hábiles para responder, y puede sumar 10.`, "https://www.portaltransparencia.cl/", "Ir al Portal de Transparencia", ["transp"]],
};
const R_ = (rol, quien, texto, ...ley) => ({rol, quien, texto, ley}), LUGAR_ = "Elige tu lugar en el mapa y copia la dirección de la página. Así compartes justo lo que ves.";
const SMA_ = (t = "Fiscaliza las normas y los permisos ambientales, y recibe denuncias.") => R_("Fiscaliza", "Superintendencia del Medio Ambiente", t, "sma", "fsma"), MMA_ = (t = "Coordina la creación de las normas de calidad ambiental.") => R_("Pone la norma", "Ministerio del Medio Ambiente", t, "mma");
const DGA_ = R_("Mide", "Dirección General de Aguas", "Mantiene la red que mide la calidad del agua. La ley la obliga a publicarla.", "aguas"), pct_ = (a, b) => Math.round(a / b * 100), num_ = v => Math.round(v).toLocaleString("es-CL"), dec_ = v => v.toLocaleString("es-CL", {maximumFractionDigits: 1}), med_ = v => {const o = [...v].sort((a, b) => a - b), n = o.length; return n % 2 ? o[n >> 1] : (o[n / 2 - 1] + o[n / 2]) / 2};
const masDe_ = v => {const m = new Map(); v.forEach(k => m.set(k, (m.get(k) || 0) + 1)); const o = [...m].sort((a, b) => b[1] - a[1]); const t = o.filter(q => q[1] === o[0][1]).map(q => q[0]); return [t.length < 2 ? t[0] : t.slice(0, -1).join(", ") + " y " + t.at(-1), o[0][1], t.length]};

const HACER = {
  aire: {
    claro() {
      const M = MEDIDAS[0], v = E.map(o => ({o, q: o.a[0].get(ULTIMO)})).filter(q => q.q), mal = v.filter(q => q.q.v > M.norma), sur = ["O'Higgins", "Maule", "Ñuble", "Biobío", "La Araucanía", "Los Ríos", "Los Lagos", "Aysén", "Magallanes"], s = mal.filter(q => sur.includes(q.o.r)).length, me = E.filter(o => o.m), inv = me.filter(o => {const t = o.m.map(z => z ?? -1), k = t.indexOf(Math.max(...t)); return k >= 4 && k <= 7}).length;
      return [`${s} de las ${mal.length} estaciones que pasan la norma de partículas finas están de O'Higgins al sur.`, `En ${inv} de ${me.length} estaciones el peor mes cae entre mayo y agosto.`, `La norma chilena permite 20 y la OMS recomienda 5. Con la guía de la OMS, ${v.filter(q => q.q.v > M.oms).length} de ${v.length} quedan sobre el límite.`];
    },
    falta: ["Cómo es el aire donde no hay estación.", "Cuánto respira cada persona dentro de su casa."],
    quien: [R_("Mide", "Red del Ministerio del Medio Ambiente", "Publica los datos de cada estación, hora a hora."), MMA_(), SMA_("Fiscaliza las normas de calidad y los planes de descontaminación.")],
    vecino: [["Mira el aire de hoy", "Este mapa muestra años. Para saber cómo está ahora, revisa tu estación.", "https://sinca.mma.gob.cl/", "Ver el aire de hoy", []], ACCION.sma("ves humo o polvo de una industria que no cumple")],
    servicio: [["Lleva el dato a tu comuna", "Descarga la tabla y compara tu estación con la norma, año por año."], ACCION.datos("mediciones de una estación o de una campaña")],
  },
  ruido: {
    claro() {const n = E.length, p = E.map(o => o.p[0]), nunca = E.filter(o => Math.min(...o.m.filter(v => v !== null)) > 45).length; return [`De noche, ${p.filter(v => v > 45).length === n ? `los ${n} puntos` : `${p.filter(v => v > 45).length} de los ${n} puntos`} suenan más de lo que recomienda la OMS.`, `En ${nunca} de ellos ni la hora más tranquila baja de 45 decibeles, en promedio.`, "Chile todavía no tiene una norma para el ruido de la calle. Está en elaboración."]},
    falta: ["Cómo suena el resto del año. La serie parte en diciembre de 2026.", "Cuánto ruido entra a las casas."],
    quien: [R_("Mide", "Ministerio del Medio Ambiente", "Tiene 17 estaciones junto a calles y publica las últimas 48 horas."), R_("Pone la norma", "Todavía no hay, para el tránsito", "La norma vigente deja fuera el ruido de los vehículos.", "ruido"), R_("Se hace cargo", "Depende de la fuente", "La Superintendencia ve industrias, locales y obras. El tránsito de la comuna lo administra la municipalidad.", "fsma", "muni")],
    vecino: [ACCION.sma("el ruido viene de un local, una industria o una obra"), ["Si es el tránsito", "La Superintendencia no ve ese ruido. Llévalo a tu municipalidad, que administra el tránsito de la comuna.", null, null, ["fsma", "muni"]]],
    servicio: [["Mira las horas más ruidosas", "Descarga la tabla hora a hora. Sirve para decidir dónde y cuándo bajar la velocidad o mover camiones."], ACCION.datos("mediciones de ruido hechas en la comuna")],
  },
  "viento-y-sol": {
    claro() {const c = C.filter(q => q.a && q.mw), t = c.reduce((s, q) => s + q.mw, 0), a = c.filter(q => q.a >= 2020).reduce((s, q) => s + q.mw, 0), q = DATA.suma; return [`${pct_(a, t)} de cada 100 megawatts partieron en 2020 o después.`, q[0][2] < 50 ? `Casi nadie vive a menos de ${metros(DATA.distancias[0])} de un aerogenerador.` : `Hasta ${GENTE(q[0][2])} personas viven a menos de ${metros(DATA.distancias[0])} de un aerogenerador.`, "El ruido de los parques sí tiene norma. Es la misma de las industrias."]},
    falta: ["El ruido medido en las casas cercanas.", "Cuántas aves mueren. Está en informes sueltos y no en una base pública."],
    quien: [R_("Registra", "Coordinador Eléctrico Nacional", "Publica la lista de centrales que usa este mapa."), MMA_("Coordina las normas. El ruido de los parques se rige por la norma de 2011."), SMA_("Fiscaliza el permiso ambiental y el ruido de cada parque.")],
    vecino: [ACCION.sma("un parque hace más ruido del permitido"), ACCION.datos("los informes de ruido o de aves de un parque")],
    servicio: [["Mira qué suelo ocupan", "La vista Suelo bajo los paneles muestra si se instalaron en suelo bueno para cultivar."], ACCION.datos("los informes de seguimiento de una central")],
  },
  relaves: {
    claro() {const e = C.reduce((s, o) => s.map((x, i) => x + o.e[i]), [0, 0, 0, 0]), m = C.map(o => o.m.rel).filter(Boolean), k = m.reduce((s, o) => s + o.k, 0); return [`${num_(e[2])} de los ${num_(DATA.vigentes)} depósitos están abandonados.`, `${DATA.cerca[0]} tienen una manzana habitada a 100 metros o menos.`, `En ${num_(m.reduce((s, o) => s + o.pb[3], 0))} de ${num_(k)} muestras de relave el plomo pasa la guía canadiense para casas. Chile no tiene una norma propia.`]},
    falta: ["Qué hay en el suelo de casas, plazas y colegios. No encontramos una base nacional.", "Cuánto polvo llega a las casas."],
    quien: [R_("Registra", "Servicio Nacional de Geología y Minería", "Publica el catastro y el análisis de los relaves."), R_("Pone la norma", "Ministerio del Medio Ambiente", "La norma de suelos está en elaboración.", "mma"), R_("Fiscaliza", "Geología y Minería, y la Superintendencia", "El primero ve el reglamento de los depósitos. La segunda, los permisos ambientales.", "relaves", "fsma")],
    vecino: [["Mira si hay uno cerca", "La vista Depósitos muestra cuántos hay en tu comuna. Dónde medir muestra los que están junto a casas."], ACCION.sma("ves polvo, derrames o un muro dañado"), ACCION.salud("Pregunta si se ha medido el suelo de tu barrio.")],
    servicio: [["Decide dónde medir primero", "La vista Dónde medir ordena las comunas por depósitos junto a casas y colegios."], ACCION.datos("los estudios de suelo hechos en la comuna")],
  },
  pozos: {
    claro() {const s = MEDIDAS.map((_, m) => P.filter(o => o.sobre[m])), n = MEDIDAS.map((_, m) => P.filter(o => o.med[m] !== null).length), r = masDe_(s[0].map(o => o.r)), q = masDe_(s[1].map(o => o.r)); return [`${s[0].length} de ${n[0]} pozos pasan el máximo de arsénico, y ${s[1].length} de ${n[1]} el de nitrato.`, `Con más pozos sobre el máximo de arsénico ${r[2] > 1 ? "están" : "está"} ${r[0]}, con ${r[1]}${r[2] > 1 ? " cada una" : ""}. En nitrato, ${q[0]}, con ${q[1]}${q[2] > 1 ? " cada una" : ""}.`, `${DATA.registro.as.apr} de los que pasan el máximo de arsénico son de agua potable rural.`]},
    falta: ["Si esa agua llega tratada a las casas.", "Qué pasa en los pozos particulares, que casi no se miden."],
    quien: [DGA_, R_("Pone la norma", "Ministerio de Salud", "Fija el máximo de cada sustancia en el agua para beber.", "beber"), R_("Fiscaliza", "Seremi de Salud", "Controla el agua para beber. En las ciudades, la empresa responde ante la Superintendencia de Servicios Sanitarios.", "beber", "siss")],
    vecino: [ACCION.salud("Pregunta por el último análisis del agua que tomas, si viene de un pozo."), ["Si te llega de una empresa", "Reclama gratis en la Superintendencia de Servicios Sanitarios.", LEYES.siss[1], "Reclamar por el agua", ["siss"]]],
    servicio: [["Revisa los pozos de la comuna", "Descarga la tabla y ubica los que pasan el máximo y los que llevan años sin medirse."], ACCION.datos("los análisis de un sistema de agua potable rural")],
  },
  rios: {
    claro() {
      const n = new Map(); for (const m of DATA.medidas) ventana(m, A1).forEach((q, i) => {if (E[i].t || q.v === null) return; const o = n.get(i) || []; if (clase(q.v, m) > 0) o.push(m); n.set(i, o)});
      const v = [...n.values()], c = masDe_(v.flat()), as = [...n].filter(([, o]) => o.includes("as")), norte = as.filter(([i]) => E[i].y > -30).length;
      return [`En ${v.filter(o => o.length).length} de ${v.length} puntos algo pasa la norma de riego.`, `Lo que más se repite es ${c[0] === "ce" ? "el exceso de sales" : `el ${MEDIDAS[c[0]].n.toLowerCase()}`}, en ${c[1]} puntos.`, `${norte} de los ${as.length} puntos con arsénico alto están al norte de La Serena. Parte es natural.`];
    },
    falta: ["Los episodios cortos. Se mide pocas veces al año.", "El manganeso. La base dejó de traerlo en 2020."],
    quien: [DGA_, R_("Pone la norma", "Norma chilena de riego", "Es una referencia para comparar. No obliga a que el río la cumpla."), R_("Fiscaliza", "Dirección de Aguas y Superintendencia", "La primera vigila los ríos y su calidad. La segunda, a quienes descargan.", "aguas", "fsma")],
    vecino: [ACCION.dga("ves agua de otro color, espuma o peces muertos"), ACCION.sma("sabes qué industria o faena descargó")],
    servicio: [["Sigue tu cuenca", "Elige la cuenca y descarga la serie de cada punto, desde 1965."], ACCION.datos("los resultados que aún no están publicados")],
  },
  "mapocho-2026": {
    claro() {const a = DATA.faena.cu["9-28"], m = a.reduce((p, q) => q[1] > p[1] ? q : p), an = a.filter(q => q[0] < INICIO).map(q => q[1]), mn = Math.max(...DATA.faena.mn["9-28"].filter(q => q[0] >= INICIO).map(q => q[1])); return [`El cobre llegó a ${num_(m[1] / .2)} veces la norma de riego en Los Almendros.`, `El manganeso llegó a ${num_(mn)} miligramos por litro. La norma de riego es 0,2.`, `Antes del derrame ya había cobre. La mediana de 2026 era ${dec_(med_(an) / .2)} veces la norma, y parte es natural.`]},
    falta: ["Cuánto metal quedó en el fondo del río.", "Qué pasó con la vida del río después de los derrames."],
    quien: [R_("Mide", "Dirección de Aguas y la faena", "Son dos laboratorios distintos. El mapa los muestra por separado.", "aguas"), R_("Pone la norma", "Norma chilena de riego", "Se usa para comparar. El agua de la llave tiene otra norma."), SMA_("Formuló cargos y ordenó medidas. El expediente es público.")],
    vecino: [["Sigue el caso", "Los cargos, las medidas y las respuestas se pueden leer completos.", "https://snifa.sma.gob.cl/Sancionatorio/Ficha/4797", "Ver el expediente", []], ACCION.dga("ves el agua de otro color")],
    servicio: [["Usa la serie", "Descarga las muestras con fecha, lugar y laboratorio."], ACCION.datos("los análisis hechos después de los derrames")],
  },
  celulosa: {
    claro() {const s = l => muestras(l, 0, w => w.a >= 2004), a = med_(s(0)), b = med_(s(1)); return [`Desde 2004, el sulfato del río Cruces tiene una mediana de ${dec_(a)} miligramos por litro antes de la planta y ${dec_(b)} después.`, `Los cisnes bajaron de ${num_(cisAnio(2003))} a ${num_(cisAnio(2005))} en dos años. Un fallo declaró el daño ambiental en 2013.`, "Desde 2025 la cuenca tiene normas de calidad propias."]},
    falta: ["Los compuestos clorados. La base no los trae.", "Cuánto luchecillo queda, la planta que comen los cisnes."],
    quien: [DGA_, MMA_("Coordinó la norma de la cuenca del río Valdivia."), SMA_("Fiscaliza lo que descarga cada planta.")],
    vecino: [ACCION.sma("ves espuma, mal olor o peces muertos cerca de una planta"), ACCION.datos("los informes de descarga de una planta")],
    servicio: [["Compara las ocho plantas", "La vista de plantas muestra lo que cada una declaró descargar, año por año."], ACCION.datos("el último control de una planta")],
  },
  lagos: {
    claro() {const v = L.filter(o => o.med[0] !== null), p = L.filter(o => o.med[1] !== null), c = v.reduce((a, b) => b.med[0] > a.med[0] ? b : a), q = p.filter(o => o.med[1] > 35).length; return [`En ${v.filter(o => o.med[0] < 1.5).length} de ${v.length} lagos no se ve ni a un metro y medio.`, `El más transparente es ${/^Laguna/.test(c.n) ? "la" : "el"} ${c.n[0].toLowerCase() + c.n.slice(1)}. Se ve hasta ${dec_(c.med[0])} metros.`, `${q} de ${p.length} tienen más de 35 microgramos de fósforo por litro, el alimento de las algas.`]},
    falta: ["La clorofila, que mide las algas directamente.", "Los lagos de Magallanes y la mayoría de las lagunas del altiplano."],
    quien: [DGA_, MMA_("Solo los lagos Villarrica y Llanquihue tienen aquí una norma para comparar."), SMA_("Informa si esos lagos cumplen su norma.")],
    vecino: [["Si el agua está verde", "No te bañes ni dejes que tome tu mascota. Algunas algas producen toxinas.", "https://www.cdc.gov/harmful-algal-blooms/es/about/las-proliferaciones-de-algas-nocivas-y-su-salud.html", "Leer sobre las algas", []], ACCION.dga("ves una descarga al lago")],
    servicio: [["Mira la tendencia", "Elige el lago y descarga cada visita, con su fecha."], ACCION.datos("mediciones de clorofila de un lago")],
  },
  mar: {
    claro() {const v = TRAMOS.map((_, i) => cuenta(E, 0, i)).filter(o => o.n), a = v[0], b = v.at(-1), u = Math.max(...E.flatMap(e => e.s[0].map(w => w.a))), g = new Map(); E.forEach(e => e.s[0].filter(w => w.a >= 2010 && sobre(0, w)).forEach(() => g.set(e.b, (g.get(e.b) || 0) + 1))); const m = [...g].sort((x, y) => y[1] - x[1])[0]; return [`Las muestras con demasiadas bacterias fecales bajaron de ${dec_(a.pct)} a ${dec_(b.pct)} de cada 100.`, `Desde 2010, donde más se repiten es en ${m[0]}, con ${m[1]} muestras.`, `No hay datos de bacterias después de ${u}.`]},
    falta: ["Cómo está el mar hoy. La serie de bacterias se corta.", "Si una playa es apta para bañarse. Eso lo decide la autoridad sanitaria."],
    quien: [R_("Mide", "Armada, a través de Directemar", "Toma muestras en las bahías desde 1993."), R_("Pone la norma", "Gobierno, para bañarse", "El máximo es de 1.000 bacterias fecales por 100 mililitros."), R_("Fiscaliza", "Directemar y Superintendencia", "La Armada vigila el mar y los derrames. La Superintendencia, a quienes descargan.", "acuatica", "fsma")],
    vecino: [["Si ves un derrame", "Avisa a la capitanía de puerto más cercana. Es la autoridad que vigila el mar.", "https://www.directemar.cl/", "Ir a Directemar", ["acuatica"]], ACCION.salud("Pregunta si tu playa está apta para bañarse.")],
    servicio: [["Revisa tu bahía", "Elige la bahía y descarga cada muestra, desde 1993."], ACCION.datos("las muestras de bacterias después de 2017")],
  },
  "marea-roja": {
    claro() {const {mes, anual} = serie(0), y = anual.filter(o => o.max >= ALTO), a = E.filter((e, i) => Math.max(...mes[i]) >= ALTO); return [y.length === anual.filter(o => o.est).length ? `La microalga estuvo muy abundante o más en algún lugar todos los años, desde ${A0}.` : `La microalga estuvo muy abundante o más en ${y.length} de ${anual.filter(o => o.est).length} años.`, `Pasó en ${a.length} de ${E.length} estaciones. ${a.filter(e => e.r === 11).length} están en Aysén.`, "Al norte de los 43° sur, solo ocurrió en 2016."].slice(0, Q.solo ? 3 : 2)},
    falta: ["Cuánta toxina tenían los mariscos. El mapa muestra la microalga.", "La costa abierta de Chiloé, donde la red no mide."],
    quien: [R_("Mide", "Instituto de Fomento Pesquero", "Toma las muestras del programa que publica la Subsecretaría de Pesca."), R_("Analiza los mariscos", "Instituto de Salud Pública", "Busca las toxinas en su laboratorio.", "isp"), R_("Prohíbe y permite", "Seremi de Salud", "Vela por que nada en el ambiente dañe la salud. Puede prohibir la extracción en una zona.", "sanitario", "res539")],
    vecino: [["Antes de comer mariscos", "Cómpralos solo en lugares autorizados. Cocerlos no elimina la toxina.", LEYES.isp[1], "Leer la recomendación", ["isp"]], ACCION.salud("Pregunta qué zonas están cerradas hoy.")],
    servicio: [["Mira qué meses se repite", "Elige tu estación y descarga la serie. Sirve para avisar antes de la temporada."], ACCION.datos("los análisis de toxina de una zona")],
  },
  salmoneras: {
    claro() {const v = LEIDOS.filter(c => c.con >= 4), d = v.filter(c => c.an >= 2).length, u = PER.length - 1, o = oficial(u, 0), m = masDe_(LEIDOS.filter(c => c.an).map(c => c.m)); return [`En ${d} de ${v.length} centros con cuatro resultados o más, el fondo salió anaeróbico dos veces o más.`, `En ${decirPer(u)} pasó en ${num_(o.n)} de ${num_(o.t)} informes, ${pct_(o.n, o.t)} de cada 100.`, `La comuna con más centros afectados alguna vez es ${m[0]}, con ${m[1]}.`]},
    falta: ["Cuánto se extiende el daño fuera de cada centro.", "Antibióticos, pesticidas y escapes de peces, que aquí no se miden."],
    quien: [R_("Evalúa", "Sernapesca", "Revisa el informe del fondo de cada centro antes de la cosecha.", "infa"), R_("Informa", "Subsecretaría de Pesca", "Publica cada dos años el resultado del país.", "infa"), R_("Recibe denuncias", "Sernapesca y Superintendencia", "Sernapesca ve los centros. La Superintendencia, sus permisos ambientales.", "sernapesca", "fsma")],
    vecino: [["Denuncia a Sernapesca", "Si ves salmones muertos, basura o un escape, avisa a Sernapesca. También al 800 320 032, gratis.", LEYES.sernapesca[1], "Denunciar a Sernapesca", ["sernapesca"]], ACCION.sma("un centro no cumple su permiso ambiental")],
    servicio: [["Mira los centros de tu comuna", "Elige un barrio y descarga el resultado de cada centro."], ACCION.datos("el último informe del fondo de un centro")],
  },
};
const PERFILES = [["vecino", "Vivo cerca"], ["servicio", "Trabajo en un municipio o servicio"], ["investiga", "Investigo o informo"]], CORREO_ = "nadir.observatorio@gmail.com";
const investiga_ = () => [["Rehaz las cifras", "Los datos y el código están abiertos. Si encuentras un error, escribe.", "https://github.com/Nadir-Observatorio/contaminantes-mediciones", "Ver código y datos", []], ["Cita el mapa", `López Barra, C. Nadir, contaminantes medidos en Chile. ${document.querySelector("link[rel=canonical]").href}`, null, null, []]];
const accionHTML_ = ([t, x, u, r]) => `<li><h4>${t}</h4><p>${x}</p>${u ? `<a class="ir" href="${u}">${r}</a>` : ""}</li>`;
const contactoHTML = lugar => `<section class="junto"><div><h3>Trabajemos juntos</h3><p>Nadir lo hace Camilo López Barra, geógrafo. Si tienes datos, una pregunta o quieres mirar a fondo ${lugar}, escríbele.</p></div><a class="correo" href="mailto:${CORREO_}?subject=${encodeURIComponent("Contaminantes, " + document.title)}">${CORREO_}</a></section>`;

// En los mapas, agrega el botón y la vista. En la portada y en Tu comuna solo se usan los textos.
if (document.querySelector(".vistas") && typeof MAPA_ === "string" && HACER[MAPA_]) {
  const H = HACER[MAPA_], nav = document.querySelector(".vistas"), b = document.createElement("button"); b.dataset.vista = "hacer"; b.className = "sigue"; b.textContent = "¿Y ahora qué?"; nav.append(b);
  const b2 = b.cloneNode(true); b2.className = "sigue-m"; document.getElementById("riesgo").after(b2);
  const d = document.createElement("dialog"); d.id = "v-hacer"; d.className = "vista"; d.setAttribute("aria-labelledby", "t-hacer");
  d.innerHTML = `<div class="vcab"><div><h2 id="t-hacer">¿Y ahora qué?</h2><p>Lo que deja este mapa y lo que puedes hacer con él.</p></div><button class="cerrar">Volver al mapa</button></div><div class="texto" id="hacer-cuerpo"></div>`;
  document.getElementById("v-riesgo").after(d); lienzoEn_(d.querySelector(".vcab"));
  let perfil = "vecino", hecho = false;
  const lista = () => (perfil === "investiga" ? investiga_() : H[perfil]).map(accionHTML_).join("");
  const armar = () => {
    let cl = []; try {cl = H.claro()} catch (e) {console.error("hacer", e)}
    const leyes = [...new Set([...H.quien.flatMap(q => q.ley), ...["vecino", "servicio"].flatMap(k => H[k].flatMap(a => a[4] || []))])];
    document.getElementById("hacer-cuerpo").innerHTML = `<h3>Lo que deja claro</h3><ol class="deja">${cl.map(t => `<li>${t}</li>`).join("")}</ol>
      <div class="falta"><h3>Lo que falta saber</h3><ul>${H.falta.map(t => `<li>${t}</li>`).join("")}</ul></div>
      <h3>Quién se hace cargo</h3><div class="quien">${H.quien.map(q => `<section><span>${q.rol}</span><h4>${q.quien}</h4><p>${q.texto}</p></section>`).join("")}</div>
      <h3>Qué puedes hacer tú</h3><div class="perfil" role="group" aria-label="Quién eres">${PERFILES.map(([k, n]) => `<button type="button" data-perfil="${k}" aria-pressed="${k === perfil}">${n}</button>`).join("")}</div><ul class="acciones">${lista()}</ul>
      <a class="comuna" href="../tu-comuna/"><b>¿Lo que se mide llega hasta donde vives?</b><span>Busca tu comuna y toca tu barrio. Verás qué mediciones lo alcanzan, cuáles no y a quién reclamar.</span></a>
      ${contactoHTML("tu comuna")}
      <h3>Dónde está escrito</h3><ul class="docs">${leyes.map(k => `<li><a href="${LEYES[k][1]}">${LEYES[k][0]}</a></li>`).join("")}</ul>`;
  };
  // Se arma al abrir, cuando los datos del mapa ya están listos
  new MutationObserver(() => {if (d.open && !hecho) {hecho = true; armar()} if (d.open) {pintarPaisajes(); d.scrollTop = 0}}).observe(d, {attributes: true, attributeFilter: ["open"]});
  d.addEventListener("click", ev => {const q = ev.target.closest("[data-perfil]"); if (!q) return; ev.stopPropagation(); perfil = q.dataset.perfil; d.querySelectorAll("[data-perfil]").forEach(x => x.setAttribute("aria-pressed", x === q)); d.querySelector(".acciones").innerHTML = lista()});
}
