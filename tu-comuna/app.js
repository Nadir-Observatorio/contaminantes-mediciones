"use strict";
const $ = id => document.getElementById(id), quieto = matchMedia("(prefers-reduced-motion:reduce)");
// Orden, nombre, color de fondo y de acento. Son los colores de cada mapa.
const TEMAS = {
  aire: ["Aire", "#6E1F3C", "#FFD45C"], ruido: ["Ruido de la calle", "#2A2470", "#C8F169"], "viento-y-sol": ["Viento y sol", "#4C2350", "#FFB45C"], relaves: ["Relaves", "#6B211D", "#FFC34D"], pozos: ["Pozos", "#3A1620", "#FF9474"], rios: ["Ríos", "#0B463C", "#B7F0DD"],
  "mapocho-2026": ["Derrames en el Mapocho", "#7A3012", "#FFD0A6"], celulosa: ["Celulosa y río Cruces", "#1C3F5C", "#FFD2C4"], lagos: ["Lagos", "#073B68", "#FFD45C"], mar: ["Mar", "#052E52", "#8BE3F2"], "marea-roja": ["Marea roja", "#1C1238", "#FF9A9C"], salmoneras: ["Salmoneras", "#07172B", "#F1E27A"],
};
const FALTA = {aire: "Aire", ruido: "Ruido de la calle", pozos: "Agua de pozos", rios: "Agua de ríos", mar: "Bacterias en el mar"}, CERCA = {aire: "La estación más cercana", ruido: "La estación más cercana", pozos: "El pozo medido más cercano", rios: "El punto más cercano", mar: "El punto más cercano"};
const simple = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), N = v => v.toLocaleString("es-CL");
const C = DATA.comunas.map((o, i) => ({...o, i, k: simple(o.n)})).sort((a, b) => a.n.localeCompare(b.n, "es")), PORI = new Map(C.map(o => [o.i, o]));
let com = null, filtro = "", marca = -1, puntos = [], vista = null;

// ---------- Búsqueda ----------
const q = $("q"), lista = $("lista");
const halla = t => {const s = simple(t); return s ? C.filter(o => o.k.includes(s)).sort((a, b) => a.k.startsWith(s) === b.k.startsWith(s) ? 0 : a.k.startsWith(s) ? -1 : 1).slice(0, 6) : []};
function sugerir() {
  const v = halla(q.value); marca = v.length ? 0 : -1; lista.hidden = !v.length; q.setAttribute("aria-expanded", !!v.length);
  lista.innerHTML = v.map((o, j) => `<li role="option" id="op${j}" data-i="${o.i}" aria-selected="${j === 0}">${o.n}<span>${o.r}</span></li>`).join(""); q.setAttribute("aria-activedescendant", v.length ? "op0" : "");
  $("aviso").textContent = q.value.trim().length > 2 && !v.length ? "No encontramos esa comuna. Prueba con otra forma de escribirla." : "";
}
function mover(d) {const v = [...lista.children]; if (!v.length) return; marca = (marca + d + v.length) % v.length; v.forEach((e, j) => e.setAttribute("aria-selected", j === marca)); q.setAttribute("aria-activedescendant", "op" + marca)}
const cerrar = () => {lista.hidden = true; q.setAttribute("aria-expanded", "false")};
q.addEventListener("input", sugerir); q.addEventListener("focus", () => {q.select(); if (!com) sugerir()});
q.addEventListener("keydown", ev => {if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {ev.preventDefault(); mover(ev.key === "ArrowDown" ? 1 : -1)} else if (ev.key === "Enter" && lista.children[marca] && !lista.hidden) elegir(PORI.get(+lista.children[marca].dataset.i)); else if (ev.key === "Escape") cerrar()});
lista.addEventListener("pointerdown", ev => {const l = ev.target.closest("li"); if (l) {ev.preventDefault(); elegir(PORI.get(+l.dataset.i))}});
q.addEventListener("blur", () => setTimeout(cerrar, 120));
// La ubicación se usa solo en el teléfono de quien mira. No se envía a ninguna parte.
if (isSecureContext && navigator.geolocation) $("aqui").hidden = false;
$("aqui").addEventListener("click", () => {
  $("aviso").textContent = "Buscando tu comuna";
  navigator.geolocation.getCurrentPosition(p => {const x = p.coords.longitude, y = p.coords.latitude, o = C.find(c => c.g.some(a => dentro(a, x, y))); if (o) elegir(o); else $("aviso").textContent = "No pudimos ubicarte dentro de una comuna. Escríbela arriba."}, () => {$("aviso").textContent = "Tu teléfono no dio la ubicación. Escribe tu comuna arriba."}, {maximumAge: 6e5, timeout: 12e3});
});
function dentro(a, x, y) {let r = false; for (let i = 0, j = a.length - 1; i < a.length; j = i++) if (a[i][1] > y !== a[j][1] > y && x < (a[j][0] - a[i][0]) * (y - a[i][1]) / (a[j][1] - a[i][1]) + a[i][0]) r = !r; return r}

// ---------- Resultado ----------
const lugarDe = (t, o) => {
  if (t === "relaves") return `#vista=depositos&comuna=${o.k === "paihuano" ? "paiguano" : o.k}`; const v = DATA.puntos[t].filter(p => p[6] === o.i && p[5]).sort((a, b) => b[3] - a[3]); return v.length ? v[0][5] : "";
};
function elegir(o, mueve = true) {
  com = o; filtro = ""; q.value = o.n; cerrar(); $("aviso").textContent = ""; document.body.classList.add("elegida"); $("sale").hidden = false; document.title = `${o.n}, lo que se ha medido`;
  const t = Object.keys(TEMAS).filter(k => o.t[k]), n = o.f.length; $("nombre").textContent = o.n;
  $("resumen").textContent = t.length ? `${o.r === "Metropolitana" ? "Región Metropolitana" : o.r}. Aparece en ${t.length} de los doce mapas${n ? `. No tiene puntos de ${juntar(o.f.map(f => FALTA[f[0]].toLowerCase()))}` : ""}.` : `${o.r === "Metropolitana" ? "Región Metropolitana" : o.r}. No aparece en ninguno de los doce mapas.`;
  puntos = Object.keys(TEMAS).flatMap(k => DATA.puntos[k].filter(p => p[6] === o.i).map(p => ({t: k, n: p[0], x: p[1], y: p[2], e: p[3], d: p[4], u: p[5]})));
  const conPunto = [...new Set(puntos.map(p => p.t))];
  $("llaves").innerHTML = conPunto.map(k => `<button type="button" data-t="${k}" aria-pressed="false"><i style="background:${TEMAS[k][2]}"></i>${TEMAS[k][0]}</button>`).join("");
  {const r = new Set(puntos.filter(p => p.e === 2).map(p => p.t)), v = [[...r].some(k => !["marea-roja", "salmoneras"].includes(k)) && "los que pasan su norma o guía", r.has("marea-roja") && "la marea roja muy abundante", r.has("salmoneras") && "el fondo sin oxígeno"].filter(Boolean); $("rojo").hidden = !v.length; if (v.length) $("rojo").lastElementChild.textContent = `En rojo, ${juntar(v)}.`}
  document.querySelector(".hay").hidden = !t.length; $("temas").innerHTML = t.map(k => `<article class="tema" style="--c:${TEMAS[k][1]};--a:${TEMAS[k][2]}"><h3>${TEMAS[k][0]}</h3><p>${o.t[k]}</p><a href="../${k}/${lugarDe(k, o)}">Verlo en el mapa</a></article>`).join("");
  document.querySelector(".nohay").hidden = !n; $("falta").innerHTML = o.f.map(([k, d, a, c, u]) => `<li><b>${FALTA[k]}</b>${CERCA[k]} está en ${c}, ${d < 1 ? "junto al límite" : `a ${N(d)} ${d === 1 ? "kilómetro" : "kilómetros"}`}. <a href="../${k}/${u}">Verlo</a></li>`).join("");
  ponerSuelo(o.s); acciones(t); $("junto").innerHTML = contactoHTML(o.n); dibujar(); globo(null);
  try {history.replaceState(null, "", "#" + o.k)} catch (e) { /* un archivo local puede impedirlo */ }
  if (mueve) {q.blur(); $("nombre").focus({preventScroll: true}); scrollTo({top: 0, behavior: "auto"})}
}
// Suelo de Rancagua y alrededores. Con menos de 10 muestras no se da un resultado
function ponerSuelo(s) {
  $("suelo").hidden = !s; if (!s) return; const [n, a] = s;
  $("suelo-t").textContent = n < 10 ? n === 1 ? "Hay una sola muestra, y no alcanza para describir la comuna" : `Hay ${n} muestras, muy pocas para describir la comuna` : a ? `Al menos ${a} de ${n} muestras pasan la guía de arsénico` : `En ${n} muestras no se sabe si el arsénico pasa la guía`;
  $("suelo-p").textContent = `${n < 10 ? "Un estudio midió arsénico en el suelo de Rancagua y sus alrededores" : a ? "La guía es canadiense, de 12 miligramos por kilo, porque Chile no tiene una norma de suelo" : "Todas dieron 20 miligramos por kilo o menos, y el estudio no distingue bien bajo ese valor. La guía canadiense es 12. Esto no quiere decir que el suelo esté limpio"}. Se tomó tierra entre 20 y 30 centímetros de profundidad, no de la superficie ni de los patios.`;
}
const juntar = v => v.length < 2 ? v[0] : v.slice(0, -1).join(", ") + " y " + v.at(-1);
function acciones(t) {
  const tiene = (...k) => k.some(x => t.includes(x)), v = [ACCION.sma("una industria, una faena o un local no cumple")];
  v.push(ACCION.dga("ves un río o un lago con otro color, espuma o peces muertos"));
  v.push(ACCION.salud("Pregunta por el agua que tomas o por el suelo de tu barrio."));
  if (tiene("mar", "marea-roja", "salmoneras")) v.push(HACER.mar.vecino[0]); if (tiene("salmoneras")) v.push(HACER.salmoneras.vecino[0]);
  v.push(["Lleva esto a tu municipalidad", "Comparte la dirección de esta página. Muestra lo medido y lo que falta medir en la comuna.", null, null, ["muni"]], ACCION.datos("lo que se haya medido en tu comuna"));
  $("acciones").innerHTML = v.map(accionHTML_).join(""); $("leyes").innerHTML = [...new Set(v.flatMap(a => a[4] || []))].map(k => `<li><a href="${LEYES[k][1]}">${LEYES[k][0]}</a></li>`).join("");
}

// ---------- Silueta con sus puntos ----------
function dibujar() {
  const c = $("dibujo"), W = c.clientWidth, H = c.clientHeight; if (!com || !W) return; const k = Math.min(devicePixelRatio || 1, 2); c.width = W * k; c.height = H * k; const g = c.getContext("2d"); g.scale(k, k);
  const xs = [...com.g.flat().map(p => p[0]), ...puntos.map(p => p.x)], ys = [...com.g.flat().map(p => p[1]), ...puntos.map(p => p.y)], x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), f = Math.cos((y0 + y1) / 2 * Math.PI / 180), m = 22;
  const s = Math.min((W - m * 2) / ((x1 - x0) * f), (H - m * 2 - 26) / (y1 - y0)), ox = (W - (x1 - x0) * f * s) / 2, oy = (H - 26 - (y1 - y0) * s) / 2, X = x => ox + (x - x0) * f * s, Y = y => oy + (y1 - y) * s; vista = {X, Y};
  g.beginPath(); com.g.forEach(a => {a.forEach((p, i) => i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))); g.closePath()}); g.fillStyle = "#E9E3D3"; g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 1.5; g.lineJoin = "round"; g.stroke();
  const v = puntos.filter(p => !filtro || p.t === filtro), r = v.length > 120 ? 4 : v.length > 40 ? 5.5 : 7.5;
  [...v].sort((a, b) => a.e - b.e).forEach(p => {g.beginPath(); g.arc(X(p.x), Y(p.y), r, 0, 7); g.fillStyle = p.e === 2 ? "#D9381E" : TEMAS[p.t][1]; g.fill(); g.lineWidth = 2; g.strokeStyle = p.e === 2 ? "#fff" : TEMAS[p.t][2]; g.stroke()});
  // Escala de la distancia
  const kmpx = 111.2 / s, l = [1, 2, 5, 10, 20, 50, 100, 200, 500].filter(q => q / kmpx < W * .3).at(-1) || .5; g.strokeStyle = g.fillStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.moveTo(8, H - 8); g.lineTo(8 + l / kmpx, H - 8); g.stroke(); g.font = "500 14px Jost"; g.fillText(`${N(l)} km`, 8, H - 15);
  c.setAttribute("aria-label", `Silueta de ${com.n} con ${puntos.length} puntos. Los datos están escritos más abajo.`);
}
function globo(p) {
  const e = $("globo"); e.hidden = !p; if (!p) return; e.innerHTML = `<b>${p.n}</b>${TEMAS[p.t][0]}. ${p.d}. <a href="../${p.t}/${p.u}">Ver en el mapa</a>`;
  const W = $("dibujo").clientWidth, x = vista.X(p.x), y = vista.Y(p.y); e.style.left = Math.max(0, Math.min(W - e.offsetWidth, x - e.offsetWidth / 2)) + "px"; e.style.top = (y > e.offsetHeight + 16 ? y - e.offsetHeight - 14 : y + 14) + "px";
}
$("dibujo").addEventListener("click", ev => {const b = ev.currentTarget.getBoundingClientRect(), x = ev.clientX - b.left, y = ev.clientY - b.top; let m = null, d = 24; for (const p of puntos) {if (filtro && p.t !== filtro) continue; const h = Math.hypot(vista.X(p.x) - x, vista.Y(p.y) - y); if (h < d) {d = h; m = p}} globo(m)});
$("llaves").addEventListener("click", ev => {const b = ev.target.closest("button"); if (!b) return; filtro = filtro === b.dataset.t ? "" : b.dataset.t; [...$("llaves").children].forEach(x => x.setAttribute("aria-pressed", x.dataset.t === filtro)); globo(null); dibujar()});
new ResizeObserver(() => {dibujar(); globo(null)}).observe($("dibujo")); document.fonts?.ready.then(dibujar);
$("fuera").textContent = DATA.fuera;
const abrir = () => {const o = C.find(c => c.k === decodeURIComponent(location.hash.slice(1))); if (o && o !== com) elegir(o)};
addEventListener("hashchange", abrir); abrir(); document.body.dataset.listo = "1";
