"use strict";
// Lo que comparten los mapas de la serie: relieve sin ruido, nombres legibles, enlace a la portada y riesgo.
// Cada nivel del relieve se usa en el acercamiento que le corresponde. Reducir de golpe el más fino llenaba la cordillera de puntos negros.
const topeRelieve = r => Math.log2(r.w * 360 / (512 * (r.c[1][0] - r.c[0][0]) * (window.devicePixelRatio || 1)));
const rangoRelieve = r => !r.n ? {} : r.n === 1 ? {minzoom: Math.max(0, topeRelieve(r) - 1)} : {maxzoom: topeRelieve(r), ...(r.n === 8 ? {} : {minzoom: Math.max(0, topeRelieve(r) - 1)})};
// Al ver todo el país los nombres van hacia el mar o hacia el este, fuera de la franja donde están los puntos.
const AL_ESTE = ["Santiago", "Rancagua", "Talca", "Coyhaique", "Calama", "Temuco", "Los Ángeles", "Punta Arenas", "Puerto Natales", "Chillán", "Copiapó"];
const lado = (a, d) => {const b = a === "left" ? "right" : "left", s = a === "left" ? 1 : -1; return ["literal", [a, [d * s, 0], b, [-d * s, 0]]]};
const nombres = () => {const angosto = document.getElementById("mapa").clientWidth < 260, mar = lado(angosto ? "left" : "right", angosto ? 1 : 1.25); return {"text-variable-anchor-offset": ["step", ["zoom"], ["match", ["get", "n"], AL_ESTE, lado("left", angosto ? 1 : 1.25), mar], 6.2, ["literal", ["left", [.6, 0], "right", [-.6, 0], "top", [0, .6], "bottom", [0, -.6]]]], "text-justify": "auto"}};

const DOC = {
  oms_aire: ["Contaminación del aire exterior, nota de la Organización Mundial de la Salud", "https://www.who.int/news-room/fact-sheets/detail/ambient-(outdoor)-air-quality-and-health"],
  oms_guia: ["Guías de calidad del aire, Organización Mundial de la Salud, 2021", "https://www.who.int/publications/i/item/9789240034228"],
  oms_ruido: ["Guías de ruido ambiental, Organización Mundial de la Salud, 2018", "https://www.who.int/europe/publications/i/item/9789289053563"],
  oms_as: ["Arsénico, nota de la Organización Mundial de la Salud", "https://www.who.int/news-room/fact-sheets/detail/arsenic"],
  oms_agua: ["Guía de agua para beber, valores de cada sustancia, Organización Mundial de la Salud", "https://cdn.who.int/media/docs/default-source/wash-documents/water-safety-and-quality/dwq-guidelines-4/gdwq_4ed_with_third-addenda_ann-3-chemical-summary-tables.pdf"],
  oms_so4: ["Sulfato en el agua para beber, ficha de la Organización Mundial de la Salud, 2022", "https://cdn.who.int/media/docs/default-source/wash-documents/water-safety-and-quality/chemical-fact-sheets-2022/sulfate-fact-sheet-2022.pdf"],
  oms_bano: ["Guías de calidad del agua para uso recreativo, Organización Mundial de la Salud, 2021", "https://www.who.int/publications/i/item/9789240031302"],
  fao: ["Calidad del agua y salinidad en el riego, FAO", "https://www.fao.org/4/X5871E/x5871e07.htm"],
  epa_cu: ["Cobre y vida acuática, Agencia de Protección Ambiental de Estados Unidos", "https://www.epa.gov/wqc/aquatic-life-criteria-copper"],
  epa_nh: ["Amoníaco y vida acuática, Agencia de Protección Ambiental de Estados Unidos", "https://www.epa.gov/wqc/aquatic-life-criteria-ammonia"],
  cdc_alga: ["Proliferaciones de algas nocivas y salud, CDC de Estados Unidos", "https://www.cdc.gov/harmful-algal-blooms/es/about/las-proliferaciones-de-algas-nocivas-y-su-salud.html"],
  isp: ["Marea roja, Instituto de Salud Pública de Chile", "https://ispch.cl/noticia/isp-refuerza-llamado-a-prevenir-intoxicaciones-por-marea-roja/"],
  minsal: ["Material de prevención sobre marea roja, Ministerio de Salud", "https://www.minsal.cl/previene-intoxicaciones-por-marea-roja-material-descarga/"],
  zonas: ["Zonas de aire saturado del Ministerio del Medio Ambiente y Censo 2024, en el mapa de fuentes de Nadir", "https://nadir-observatorio.github.io/contaminantes-fuentes/"],
  cruces: ["Normas de calidad de la cuenca del río Valdivia, decreto 21 de 2024", "https://planesynormas.mma.gob.cl/archivos/DO_D.S._21_del_10.05.2024.pdf"],
  censo: ["Censo de Población y Vivienda 2024, Instituto Nacional de Estadísticas", "https://censo2024.ine.gob.cl/"],
  infa: ["Informe ambiental de la acuicultura 2023 y 2024, Subsecretaría de Pesca y Acuicultura", "https://www.subpesca.cl/portal/616/articles-128284_documento.pdf"],
  decreto144: ["Norma de calidad para bañarse en el mar, decreto 144 de 2008", "https://www.bcn.cl/leychile/navegar?idNorma=1001042"],
};
const toxfaq = (n, k) => [`${n}, resumen de salud de la agencia ATSDR de Estados Unidos`, `https://www.atsdr.cdc.gov/es/toxfaqs/es_tfacts${k}.html`];

// La línea bajo la lectura y la vista Riesgo. RIESGO viene de riesgo.js y su clave es la medida a la vista.
function ponerRiesgo(clave) {
  const r = RIESGO[clave], v = x => typeof x === "function" ? x() : x; if (!r) return;
  document.getElementById("riesgo").innerHTML = `<b>${r.rotulo || "Riesgo"}</b> ${v(r.corto)} <button data-vista="riesgo">Ver de qué se trata</button>`;
  const otras = Object.entries(RIESGO).filter(([k, o]) => k !== clave && o.n !== r.n);
  document.getElementById("t-riesgo").textContent = r.n; BAJADA_.innerHTML = v(r.corto);
  document.getElementById("riesgo-cuerpo").innerHTML = `<div class="cadena"><section><h3>Lo que se midió</h3><p>${v(r.medido)}</p></section><section><h3>Quién puede estar expuesto</h3><p>${v(r.expuesto)}</p></section><section><h3>Qué daño puede causar</h3><p>${v(r.dano)}</p></section></div>
    <div class="alto"><h3>Lo que este mapa no permite decir</h3><p>${v(r.no)}</p></div>
    ${otras.length ? `<h3>Lo demás que muestra este mapa</h3><dl class="otras">${otras.map(([, o]) => `<div><dt>${o.n}</dt><dd>${v(o.corto)}</dd></div>`).join("")}</dl>` : ""}
    <h3>Fuentes de esta página</h3><ul class="docs">${[...new Map([r, ...otras.map(q => q[1])].flatMap(o => o.f).map(f => [f[1], f])).values()].map(f => `<li><a href="${f[1]}">${f[0]}</a></li>`).join("")}</ul>`;
}
// En el computador la leyenda va sobre el mar, a la izquierda, y Chile usa todo el alto a su derecha.
const margenMapa = (arriba = 60) => {const w = $("mapa").clientWidth, l = $("leyenda").offsetWidth; return {top: arriba > 60 ? arriba : 40, bottom: 70, left: Math.min(l + 34, w * .56), right: 24}};

// ---------- Aspecto. Cada mapa tiene los colores y el paisaje de su escena en la portada ----------
const MAPA_ = (document.querySelector("link[rel=canonical]").href.match(/([^/]+)\/$/) || [])[1];
const TONOS = {
  aire: ["#6E1F3C", "#B9543C", "#FFD45C"], ruido: ["#171A3D", "#4B3C9E", "#C8F169"], "viento-y-sol": ["#4C2350", "#A9506B", "#FFD45C"], relaves: ["#6B211D", "#B5452B", "#FFC34D"], pozos: ["#2F1119", "#6A2B24", "#FF9474"], rios: ["#0B463C", "#1C7F66", "#B7F0DD"],
  "mapocho-2026": ["#7A3012", "#B9582B", "#FFD0A6"], celulosa: ["#1C3F5C", "#3E7F9F", "#FFD2C4"], lagos: ["#073B68", "#1579AE", "#FFD45C"], mar: ["#052E52", "#0F5E8C", "#8BE3F2"], "marea-roja": ["#1C1238", "#6B1E45", "#FF9A9C"], salmoneras: ["#07172B", "#1D4260", "#F1E27A"]
}[MAPA_];
["--c1", "--c2", "--ac"].forEach((k, i) => document.documentElement.style.setProperty(k, TONOS[i]));
document.querySelector("meta[name=theme-color]").content = TONOS[0];
const FRASE_ = document.createElement("h1"); FRASE_.id = "frase"; document.getElementById("titulo").before(FRASE_); document.getElementById("titulo").hidden = true;
const MAS_ = document.createElement("button"); MAS_.id = "leer"; MAS_.type = "button"; document.getElementById("lectura").after(MAS_);
let abierta_ = false;
MAS_.addEventListener("click", ev => {ev.stopPropagation(); abierta_ = !abierta_; medir_(); if (typeof encuadrar === "function") encuadrar(0); if (typeof dibujar === "function") dibujar()});
function medir_() {
  const p = document.getElementById("lectura"); p.classList.add("corta"); const sobra = p.scrollHeight > p.clientHeight + 4; p.classList.toggle("corta", !abierta_); MAS_.hidden = !sobra; MAS_.textContent = abierta_ ? "Leer menos" : "Leer todo"; MAS_.setAttribute("aria-expanded", abierta_); document.documentElement.style.setProperty("--cabm", document.querySelector(".cabeza").offsetHeight + "px"); document.getElementById("app").style.setProperty("--ap", document.getElementById("portada").offsetHeight + "px");
}
const cu_ = (n, a, b) => `${N(n)} ${n === 1 ? a : b}`;
// El título dice lo que se ve. Sale de los mismos datos que el texto. Si no hay una frase para esa vista, queda el nombre.
const FRASES = {
  aire() {
    const M = M_(), v = lista(), lugar = zona ? `, ${ZONAS[zona][0].replace(/^De/, "de")}` : "";
    if (M.mes) {const inv = v.filter(o => {const t = o.m.map(z => z ?? -1), k = t.indexOf(Math.max(...t)); return k >= 4 && k <= 7}).length; return inv > v.length * .75 ? `El aire se carga más entre mayo y agosto${lugar}` : ""}
    const q = v.map(o => dato(o)).filter(z => z), k = q.filter(z => pasa(z.v)).length, que = ["las partículas finas pasaron", "", "el MP10 pasó", "el dióxido de azufre pasó", "el ozono pasó"][med]; if (q.length < 2) return "";
    return k ? `En ${N(k)} de ${q.length} estaciones ${que} la norma en ${col}${lugar}` : `En ninguna de las ${q.length} estaciones ${que} la norma en ${col}${lugar}`;
  },
  ruido() {
    const M = M_(), v = lista(), q = v.map(o => dato(o)).filter(z => z), lugar = zona ? `, ${ZONAS[zona][0]}` : ""; if (!q.length) return "";
    if (M.mes) {const m = Math.round(Math.max(...q.map(z => z.v))); return q.length === 1 ? `A ${LA(col)} la calle suena a ${m} decibeles${lugar}` : `A ${LA(col)} la calle más ruidosa suena a ${m} decibeles${lugar}`}
    if (med === 1) {const k = q.filter(z => z.v > M.norma).length; return k === q.length ? q.length === 1 ? `La noche del ${FECHA(col, {day: "numeric"})} pasó lo que recomienda la OMS${lugar}` : `La noche del ${FECHA(col, {day: "numeric"})}, las ${k} estaciones pasaron lo que recomienda la OMS${lugar}` : `La noche del ${FECHA(col, {day: "numeric"})}, ${k ? N(k) : "ninguna"} de ${q.length} estaciones ${k > 1 ? "pasaron" : "pasó"} lo que recomienda la OMS${lugar}`}
    const k = q.filter(z => z.v > M.norma).length; return q.length === 1 ? "" : `El día ${FECHA(col, {day: "numeric"})}, ${k ? N(k) : "ninguna"} de ${q.length} estaciones ${k > 1 ? "pasaron" : "pasó"} de 65 decibeles${lugar}`;
  },
  "viento-y-sol"() {
    const lugar = region ? `, ${region}` : "";
    if (modo === 0) {const v = C.filter(c => (c.a ? c.a <= anio : anio === A1) && (!region || c.r === region)); const so = v.filter(c => c.t).length, vi = v.length - so; return !v.length ? "" : `${[so && cu_(so, "central solar", "centrales solares"), vi && cu_(vi, "parque eólico", "parques eólicos")].filter(Boolean).join(" y ")}${anio === A1 ? "" : ` en ${anio}`}${lugar}`}
    if (modo === 1) {const q = DATA.suma[dis]; return region ? "" : `${q[0] ? `Entre ${GENTE(q[0])} y` : "Hasta"} ${GENTE(q[2])} personas viven a menos de ${metros(DATA.distancias[dis])} de un aerogenerador`}
    const ha = Math.round(DATA.paneles.filter(p => !region || p.r === region).reduce((s, p) => s + p.ha, 0)); return ha ? `Los paneles cubren ${cu_(ha, "hectárea", "hectáreas")}${lugar}` : "";
  },
  relaves() {
    const en = region ? `, ${region}` : "", v = C.filter(enReg);
    if (modo === 0) {const u = v.filter(med), n = junta(u, o => muestra(o).k), s = junta(u, o => med(o)[3]); return n ? `En ${N(s)} de ${N(n)} muestras el ${METALES[metal].n.toLowerCase()} pasa la guía canadiense para casas${en}` : ""}
    if (modo === 1) {const q = region ? DATA.regiones[region][dis] : DATA.suma[dis]; return q[0] < 50 ? "" : `Entre ${GENTE(q[0])} y ${GENTE(q[2])} personas viven a menos de ${metros(DATA.distancias[dis])} de un relave${en}`}
    if (modo === 4) return sel ? "" : "¿Se puede construir al lado de un relave?";
    if (modo === 3) {const m = document.getElementById("lectura").textContent.match(/^([\d.]+) de/); return m ? m[1] === "0" ? `Ningún relave tiene gente viviendo a 100 metros o menos${en}` : `${m[1]} ${m[1] === "1" ? "relave tiene" : "relaves tienen"} gente viviendo a 100 metros o menos${en}` : ""}
    const m = document.getElementById("lectura").textContent.match(/hay ([\d.]+) dep.+ y ([\d.]+) abandonados?[.]/); return m ? `${m[1]} ${m[1] === "1" ? "depósito" : "depósitos"} de relaves, ${m[2] === "0" ? "ninguno" : m[2]} ${m[2] === "0" ? "abandonado" : m[2] === "1" ? "abandonado" : "abandonados"}${en}` : "";
  },
  pozos() {
    const v = lista(), q = v.filter(o => o.sobre[med]).length, que = `${MEDIDAS[med].b.toLowerCase()} sobre el máximo para beber`, lugar = zona ? `, ${ZONAS[zona]}` : "";
    return !v.length ? "" : q ? `${N(q)} de ${cu_(v.length, "pozo", "pozos")} ${q === 1 ? "tiene" : "tienen"} ${que}${lugar}` : `Ningún pozo tiene ${que}${lugar}`;
  },
  rios() {
    if (modo !== "pais") return ""; const l = conDato(), s = l.filter(q => clase(q.v) > 0).length; if (l.length < 5) return "";
    const que = md === "ph" ? "el agua es demasiado ácida para regar" : `${md === "ce" ? "la conductividad" : "el " + bajo(md)} pasa la norma de riego`; return `En ${s || "ninguna"} de ${s ? "" : "las "}${l.length} ${G().e} ${que}`.replace("En ninguna de las", G().f === "a" ? "En ninguna de las" : "En ninguno de los");
  },
  "mapocho-2026"() {
    const M = MEDIDAS[md], nom = M.n.toLowerCase(), alm = DATA.faena[md]["9-28"], des = alm.filter(p => p[0] >= INICIO), peor = des.reduce((a, b) => (md === "ph" ? b[1] < a[1] : b[1] > a[1]) ? b : a)[1];
    if (modo === "derrame") return md === "ph" ? `El agua del Mapocho llegó a un pH de ${dec(peor)}` : peor > M.norma ? `El ${nom} del Mapocho llegó a ${peor / M.norma < 10 ? (peor / M.norma).toLocaleString("es-CL", {maximumFractionDigits: 1}) : N(peor / M.norma)} veces la norma de riego` : `El ${nom} del Mapocho no pasó la norma de riego`;
    if (modo === "anio" && md !== "ph") return `En ${N(alm.filter(p => p[1] > M.norma).length)} de ${N(alm.length)} muestras de 2026 el ${nom} pasó la norma de riego`; return "";
  },
  celulosa: () => enRio() && anio === null ? `Los cisnes del río Cruces bajaron de ${N(cisAnio(2003))} a ${N(cisAnio(2005))} en dos años` : "",
  lagos() {const v = lista(), z = zona ? `, ${ZONAS[zona][0].replace(/^De /, "de ")}` : "", k = v.filter(q => med ? q.med[1] > 100 : q.med[0] < 1.5).length; return !k ? "" : med ? `${N(k)} de ${v.length} lagos ${k === 1 ? "tiene" : "tienen"} mucho fósforo, más de 100 microgramos por litro${z}` : `En ${N(k)} de ${v.length} lagos no se ve ni a un metro y medio${z}`},
  mar() {
    if (!enMedido() || med !== 0) return ""; if (per >= 0) {const o = cuenta(E.filter(enZona), med, per); return o.n ? `En ${N(o.s)} de ${N(o.n)} muestras hubo demasiadas bacterias fecales, ${decirTramo(per)}${enDe(zona)}` : ""}
    const v = TRAMOS.map((_, i) => cuenta(E.filter(enZona), med, i)).filter(o => o.n), a = v[0], b = v.at(-1); return a && b.pct < a.pct ? `Las muestras con demasiadas bacterias fecales bajaron del ${P(a.pct)} al ${P(b.pct)}${enDe(zona)}` : "";
  },
  "marea-roja": () => !enEpisodio() && sp === 0 && Q.solo ? "Solo en 2016 la marea roja llegó con fuerza a Chiloé central" : "",
  salmoneras() {
    if (!enFondo()) return ""; const en = zona ? `, ${ZONAS[zona]}` : ""; if (per >= 0) {const o = oficial(per, zona); return `En ${N(o.n)} de ${N(o.t)} informes el fondo salió anaeróbico en ${decirPer(per)}${en}`}
    const rep = LEIDOS.filter(enZona).filter(c => c.con >= 4), dos = rep.filter(c => c.an >= 2).length; return dos ? `En ${N(dos)} de ${N(rep.length)} centros el fondo salió anaeróbico dos veces o más${en}` : "";
  }
};
function vestir() {
  const t = document.getElementById("titulo"); let f = ""; try {f = FRASES[MAPA_]()} catch (e) {console.error("frase", e)}
  if (f) FRASE_.textContent = f; else FRASE_.innerHTML = t.innerHTML; medir_(); pintarPaisajes();
}

// Paisajes. x, y, w y h son el lugar libre, a la derecha del texto o al pie en el celular
const semilla_ = s => () => {s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296};
const cerro_ = (g, x, y, w, b, alto, k, s, suave) => {const r = semilla_(s), n = Math.max(3, Math.round(w / (suave ? 150 : 70))), p = Array.from({length: n + 1}, (_, i) => [x + i * w / n, y - alto * (suave ? .25 + .75 * r() : i % 2 ? .55 + .45 * r() : .1 + .35 * r())]); g.fillStyle = k; g.beginPath(); g.moveTo(x, b); g.lineTo(...p[0]); for (let i = 1; i <= n; i++) {if (suave) {const m = (p[i - 1][0] + p[i][0]) / 2; g.bezierCurveTo(m, p[i - 1][1], m, p[i][1], ...p[i])} else g.lineTo(...p[i])} g.lineTo(x + w, b); g.fill()};
const punto_ = (g, x, y, r, k) => {g.fillStyle = k; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill()};
const torre_ = (g, x, y, h, t) => {g.fillStyle = "#fff"; const a = 1.8, c = y - h, r = h * .45; g.beginPath(); g.moveTo(x - a, y); g.lineTo(x - .7, c); g.lineTo(x + .7, c); g.lineTo(x + a, y); g.fill(); for (let i = 0; i < 3; i++) {const q = t + i * 2.0944, dx = Math.cos(q), dy = Math.sin(q); g.beginPath(); g.moveTo(x - dy * a, c + dx * a); g.lineTo(x + dx * r, c + dy * r); g.lineTo(x + dy * a, c - dx * a); g.fill()}};
const gota_ = (g, x, y, s, k) => {g.fillStyle = k; g.beginPath(); g.moveTo(x, y - s * 1.5); g.bezierCurveTo(x + s * .35, y - s * .6, x + s, y - s * .1, x + s, y + s * .35); g.arc(x, y + s * .35, s, 0, Math.PI); g.bezierCurveTo(x - s, y - s * .1, x - s * .35, y - s * .6, x, y - s * 1.5); g.fill()};
const cisne_ = (g, x, y, s) => {g.fillStyle = g.strokeStyle = "#fff"; g.beginPath(); g.moveTo(x - s * 1.25, y - s * .55); g.bezierCurveTo(x - s * .9, y + s * .1, x + s * .5, y + s * .15, x + s * .75, y - s * .2); g.bezierCurveTo(x + s * .4, y - s * .75, x - s * .5, y - s * .8, x - s * 1.25, y - s * .55); g.fill(); g.lineWidth = s * .2; g.lineCap = "round"; g.beginPath(); g.moveTo(x + s * .6, y - s * .22); g.bezierCurveTo(x + s * 1.15, y - s * .7, x + s * .35, y - s * 1.15, x + s * .72, y - s * 1.55); g.stroke(); punto_(g, x + s * .78, y - s * 1.58, s * .17, "#fff"); g.fillStyle = "#14233A"; g.beginPath(); g.moveTo(x + s * .9, y - s * 1.66); g.lineTo(x + s * 1.24, y - s * 1.46); g.lineTo(x + s * .88, y - s * 1.46); g.fill(); g.lineCap = "butt"};
const PAISAJES = {
  aire(g, x, y, w, h) {const r = semilla_(8), b = y + h; for (let i = 0; i < 9; i++) {const px = x + w * (.12 + .86 * r()), py = y + h * (.12 + .45 * r()), q = h * (.13 + .13 * r()), d = g.createRadialGradient(px, py, 0, px, py, q * 1.5); d.addColorStop(0, "rgba(255,190,130,.5)"); d.addColorStop(1, "rgba(255,190,130,0)"); punto_(g, px, py, q * 1.5, d); punto_(g, px, py, 3, "#FFD45C")} cerro_(g, x, b - h * .1, w, b, h * .4, "rgba(74,18,42,.55)", 5); const n = Math.round(w / 26); for (let i = 0; i < n; i++) {g.fillStyle = "#3C1028"; const q = h * (.07 + .2 * r()); g.fillRect(x + i * w / n, b - q, w / n * .82, q)}},
  ruido(g, x, y, w, h) {const r = semilla_(14), b = y + h, s = b - h * .13; punto_(g, x + w * .8, y + h * .24, h * .09, "#F3F0D8"); for (let i = 0; i < 26; i++) punto_(g, x + w * r(), y + h * .5 * r(), 1.1, "rgba(255,255,255,.7)"); const n = Math.max(6, Math.round(w / 46)); for (let i = 0; i < n; i++) {const a = w / n, q = h * (.2 + .34 * r()), px = x + i * a; g.fillStyle = i % 2 ? "#0E1030" : "#231D57"; g.fillRect(px, s - q, a * .9, q); g.fillStyle = "rgba(255,212,92,.8)"; for (let k = 0; k < 4; k++) if (r() < .4) g.fillRect(px + a * (.15 + .4 * (k % 2)), s - q + 8 + 14 * (k >> 1), a * .16, 6)} g.fillStyle = "#090A20"; g.fillRect(x, s, w, b - s); const m = Math.round(w / 9); for (let i = 0; i < m; i++) {const v = Math.abs(Math.sin(i * .21) * Math.sin(i * .067 + 1)) * (.6 + .4 * r()), q = h * (.04 + .36 * v); g.fillStyle = q > h * .2 ? "#FF6A4D" : "#C8F169"; g.globalAlpha = .92; g.fillRect(x + i * w / m, s - q, w / m * .5, q)} g.globalAlpha = 1},
  "viento-y-sol"(g, x, y, w, h) {const b = y + h, r = semilla_(3); punto_(g, x + w * .72, b - h * .42, h * .34, "#FFD45C"); cerro_(g, x, b - h * .1, w, b, h * .3, "#7E3A60", 12, true); const n = Math.round(w / 62); for (let i = 0; i < n; i++) torre_(g, x + (i + .6) * w / n, b - h * .06, h * (.38 + .32 * r()), i * 1.7); cerro_(g, x, b, w, b, h * .14, "#3A1840", 4, true)},
  relaves(g, x, y, w, h) {const b = y + h; cerro_(g, x, b - h * .1, w, b, h * .72, "rgba(74,20,18,.5)", 9); [[.3, .3, "#E07A4F"], [.72, .46, "#FFC34D"]].forEach(([u, a, k]) => {const c = 5, an = Math.min(w * .5, h * 1.7 * a / .46), q = h * a / c; for (let i = 0; i < c; i++) {const l = an * (1 - i * .17), px = x + w * u, py = b - i * q; g.fillStyle = k; g.globalAlpha = 1 - i * .07; g.beginPath(); g.moveTo(px - l / 2, py); g.lineTo(px - l / 2 + q * .7, py - q + 2); g.lineTo(px + l / 2 - q * .7, py - q + 2); g.lineTo(px + l / 2, py); g.fill()} g.globalAlpha = 1})},
  pozos(g, x, y, w, h) {const b = y + h, s = y + h * .2, r = semilla_(6); g.fillStyle = "rgba(233,160,100,.16)"; g.fillRect(x, s, w, h); cerro_(g, x, b - h * .32, w, b, h * .16, "rgba(20,5,12,.4)", 5, true); const n = Math.round(w / 48); for (let i = 0; i < n; i++) {const px = x + (i + .5) * w / n, d = h * (.28 + .45 * r()), mal = r() < .3; g.fillStyle = "#170910"; g.fillRect(px - 5, s, 10, d); g.fillStyle = mal ? "#FF7A59" : "#5FD6EA"; g.fillRect(px - 5, s + d * .55, 10, d * .45); g.fillStyle = "#E9C9A0"; g.fillRect(px - 10, s - 7, 20, 7)}},
  rios(g, x, y, w, h) {const b = y + h; cerro_(g, x + w * .4, b - h * .2, w * .6, b, h * .75, "rgba(190,235,220,.2)", 11); cerro_(g, x + w * .2, b - h * .1, w * .8, b, h * .5, "#0B463C", 7); g.strokeStyle = "#7FE6D2"; g.lineCap = "round"; [[.88, .52, 5], [.7, .4, 3.5]].forEach(([u, v, a]) => {g.lineWidth = a; g.beginPath(); g.moveTo(x + w * u, b - h * v); g.bezierCurveTo(x + w * (u - .02), b - h * .22, x + w * (u - .22), b - h * .3, x + w * (u - .24), b - h * .12); g.bezierCurveTo(x + w * (u - .26), b + 4, x + w * .2, b - h * .1, x, b - h * .04); g.stroke()}); g.lineCap = "butt"},
  "mapocho-2026"(g, x, y, w, h) {const b = y + h, r = semilla_(5); cerro_(g, x + w * .1, b - h * .06, w * .9, b, h * .85, "rgba(80,26,8,.5)", 15); const n = Math.round(w * h / 2300); for (let i = 0; i < n; i++) {const u = r(), v = r(); gota_(g, x + w * (.06 + .92 * u), y + h * (.12 + .78 * v), h * (.022 + .03 * r()), i === 3 ? "#fff" : "#2BB8B0")}},
  celulosa(g, x, y, w, h) {const b = y + h, a = b - h * .3, r = semilla_(9); cerro_(g, x, a, w, b, h * .3, "rgba(255,210,196,.28)", 6, true); g.fillStyle = "#153550"; g.fillRect(x, a, w, b - a); g.strokeStyle = "rgba(255,255,255,.22)"; g.lineWidth = 1.5; for (let i = 0; i < 9; i++) {const px = x + w * r(), py = a + (b - a) * (.2 + .75 * r()); g.beginPath(); g.moveTo(px, py); g.lineTo(px + 40, py); g.stroke()} [[.3, .5, .15], [.55, .28, .11], [.82, .62, .19]].forEach(([u, v, s]) => cisne_(g, x + w * u, a + (b - a) * v, h * s)); g.strokeStyle = "#FFD2C4"; g.lineWidth = 2; for (let i = 0; i < 14; i++) {const px = x + w * (.93 + .07 * r()), q = h * (.25 + .4 * r()); g.beginPath(); g.moveTo(px, b); g.quadraticCurveTo(px, b - q * .6, px - 7 + 14 * r(), b - q); g.stroke()}},
  lagos(g, x, y, w, h) {const s = y + h * .16, r = semilla_(4), n = Math.round(w / 34); g.fillStyle = "rgba(255,255,255,.85)"; g.fillRect(x, s - 2, w, 2.5); for (let i = 0; i < n; i++) {const px = x + (i + .3) * w / n, d = h * (.08 + .7 * r() * r() + (i / n) * .25), q = g.createLinearGradient(0, s, 0, s + d), mal = d < h * .16; q.addColorStop(0, mal ? "#C6D94E" : "rgba(235,253,255,.95)"); q.addColorStop(1, mal ? "#8FA52E" : "rgba(140,225,245,.12)"); g.fillStyle = q; g.beginPath(); g.moveTo(px, s); g.lineTo(px + 9, s); g.lineTo(px + 15, s + d); g.lineTo(px - 6, s + d); g.fill()}},
  mar(g, x, y, w, h) {const b = y + h; [["rgba(139,227,242,.22)", .62, 3], ["rgba(139,227,242,.34)", .44, 8], ["#0B4A73", .26, 2]].forEach(([k, v, s]) => {const n = Math.max(3, Math.round(w / 90)), a = w / n, py = b - h * v; g.fillStyle = k; g.beginPath(); g.moveTo(x, b); g.lineTo(x, py); for (let i = 0; i < n; i++) {const px = x + i * a; g.bezierCurveTo(px + a * .35, py, px + a * .55, py - h * .13, px + a * .82, py - h * .1); g.quadraticCurveTo(px + a * .8, py - h * .01, px + a, py)} g.lineTo(x + w, b); g.fill()}); const r = semilla_(7); for (let i = 0; i < 22; i++) punto_(g, x + w * r(), b - h * .24 * r(), 3.4, i < 3 ? "#FF7A59" : "rgba(139,227,242,.7)")},
  "marea-roja"(g, x, y, w, h) {const r = semilla_(12), b = y + h; for (let i = 0; i < 110; i++) {const u = r(), v = r(); punto_(g, x + w * u, y + h * (.15 + .85 * Math.pow(v, .7)), 1.5 + r() * h * .05 * (.4 + u), `rgba(255,${80 + Math.round(60 * r())},95,${.35 + .5 * r()})`)} cerro_(g, x, b, w, b, h * .16, "#140C2B", 3, true)},
  salmoneras(g, x, y, w, h) {const s = y + h * .26, b = y + h, n = Math.max(2, Math.round(w / 130)); g.fillStyle = "rgba(90,170,205,.16)"; g.fillRect(x, s, w, h); cerro_(g, x, b, w, b, h * .2, "#040C18", 8, true); for (let i = 0; i < n; i++) {const px = x + (i + .5) * w / n, a = Math.min(46, w / n * .4), d = h * .42; g.strokeStyle = "rgba(255,255,255,.4)"; g.lineWidth = 1; for (let k = -3; k <= 3; k++) {g.beginPath(); g.moveTo(px + a * k / 3, s); g.quadraticCurveTo(px + a * k / 3.2, s + d * .8, px, s + d); g.stroke()} for (const v of [.3, .6]) {g.beginPath(); g.ellipse(px, s + d * v, a * (1 - v * .45), 4, 0, 0, Math.PI); g.stroke()} g.strokeStyle = "#fff"; g.lineWidth = 2.5; g.beginPath(); g.ellipse(px, s, a, 6, 0, 0, 7); g.stroke(); g.fillStyle = i % 2 ? "#F1E27A" : "rgba(140,190,215,.55)"; g.beginPath(); g.ellipse(px, b - h * .08, a * .8, h * .035, 0, 0, 7); g.fill()}}
};
const BAJADA_ = document.createElement("p"); {const h = document.getElementById("t-riesgo"), d = document.createElement("div"); h.before(d); d.append(h, BAJADA_)}
const LIENZOS_ = [];
function lienzoEn_(e) {const c = document.createElement("canvas"); c.className = "paisaje"; c.setAttribute("aria-hidden", "true"); e.prepend(c); LIENZOS_.push([c, e])}
function pintarPaisajes() {
  const k = Math.min(devicePixelRatio || 1, 2), chico = matchMedia("(max-width:860px),(max-aspect-ratio:1/1)").matches;
  LIENZOS_.forEach(([c, e]) => {
    const W = e.clientWidth, H = e.clientHeight; if (!W || !H || c.dataset.t === `${W}x${H}`) return; c.dataset.t = `${W}x${H}`; c.width = W * k; c.height = H * k; const g = c.getContext("2d"); g.scale(k, k);
    const q = g.createLinearGradient(0, 0, W, H); q.addColorStop(0, TONOS[0]); q.addColorStop(1, TONOS[1]); g.fillStyle = q; g.fillRect(0, 0, W, H); const pie = chico && e.id === "portada", x = pie ? 0 : W * (chico ? .5 : W > 800 ? .64 : .6), y = pie ? H - 92 : 0; g.save(); g.beginPath(); g.rect(x, y, W - x, H - y); g.clip(); PAISAJES[MAPA_](g, x, y, W - x, H - y); g.restore();
    if (!pie) {const s = g.createLinearGradient(x, 0, x + (W - x) * .75, 0); s.addColorStop(0, TONOS[0]); s.addColorStop(1, TONOS[0] + "00"); g.fillStyle = s; g.fillRect(x, 0, W - x, H); const t = g.createLinearGradient(0, 0, W * .6, 0); t.addColorStop(0, TONOS[0]); t.addColorStop(1, TONOS[0]); g.fillStyle = t; g.fillRect(0, 0, x + 1, H); if (W < 800) {g.fillStyle = TONOS[0] + "8C"; g.fillRect(0, 0, W, H)}}
  });
}
lienzoEn_(document.getElementById("portada")); document.querySelectorAll(".vcab").forEach(lienzoEn_);
// El título puede cambiar de alto cuando llega la letra. Entonces se vuelve a calzar el mapa con el gráfico.
let altoP_ = 0;
function calzar_() {
  const h = document.getElementById("portada").offsetHeight; if (Math.abs(h - altoP_) < 2) return; altoP_ = h; if (!document.body.dataset.listo || matchMedia("(max-width:860px),(max-aspect-ratio:1/1)").matches) return;
  if (typeof margenes === "function" && typeof encuadrar === "function") encuadrar(0); if (typeof dibujar === "function") dibujar();
}
new MutationObserver(() => {altoP_ = 0; calzar_()}).observe(document.body, {attributes: true, attributeFilter: ["data-listo"]});
{const o = new ResizeObserver(() => {medir_(); pintarPaisajes(); calzar_()}); LIENZOS_.forEach(l => o.observe(l[1]))}
