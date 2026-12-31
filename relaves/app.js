"use strict";
// ---------- Datos ----------
const C = DATA.comunas.map((o, i) => ({...o, i, t: o.e.reduce((a, b) => a + b, 0)})), PORC = new Map(C.map(o => [o.c, o]));
const CIU = Object.keys(CIUDADES).map(k => PORC.get(+k)), esCiudad = o => o && CIUDADES[o.c];
const GENTE = v => N(v < 100 ? v : v < 1000 ? Math.round(v / 10) * 10 : Math.round(v / 100) * 100);
const metros = R => R < 1000 ? `${R} metros` : R === 1000 ? "1 kilómetro" : `${R / 1000} kilómetros`;
const cifra = v => v === 0 ? "0" : v < .1 ? D(v, 2) : v < 10 ? D(v, v % 1 ? 1 : 0) : N(v);
const dosis = (v, k) => k === "as" && v <= 10 ? "10 o menos" : cifra(v);
const breve = (v, k) => k === "as" && v <= 10 ? "≤ 10" : cifra(v);
const rango = (q, k) => breve(q[1], k) === breve(q[2], k) ? breve(q[1], k) : `${breve(q[1], k)} a ${cifra(q[2])}`;
// Con menos de 50 personas no se da la cifra
const gente = q => q[2] < 50 ? "Menos de 50" : q[0] < 50 ? `Hasta ${GENTE(q[2])}` : `${GENTE(q[0])} a ${GENTE(q[2])}`;
const suelta = v => v < 50 ? "Menos de 50" : GENTE(v);
const cuantos = (n, uno, mas) => `${N(n)} ${n === 1 ? uno : mas}`;
const CORTE = new Date(DATA.corte + "T12:00").toLocaleDateString("es-CL", {day: "numeric", month: "long", year: "numeric"});

// ---------- Estado ----------
let modo = 0, metal = 0, lugar = 0, dis = 1, region = "", sel = null, sobre = null, map = null, listo = false;
const K = () => METALES[metal].k, G = () => DATA.guia[K()], muestra = o => o.m[LUGARES[lugar].k], med = o => muestra(o)?.[K()];
const clase = o => {const q = med(o); return !q ? null : muestra(o).k < MINIMO ? POCAS : CLASES.find(z => q[0] / G() <= z[0])[2]};
const enReg = o => !region || o.r === region;
function filas() {
  if (modo === 5) return FILAS;
  if (modo === 4) return CIU;
  if (modo === 0) return C.filter(o => enReg(o) && med(o) && (region || muestra(o).k >= MINIMO)).sort((a, b) => (muestra(b).k >= MINIMO) - (muestra(a).k >= MINIMO) || med(b)[0] - med(a)[0] || med(b)[3] / muestra(b).k - med(a)[3] / muestra(a).k);
  if (modo === 1) return C.filter(o => enReg(o) && o.v[dis][1] >= 50).sort((a, b) => b.v[dis][1] - a.v[dis][1]);
  if (modo === 3) return C.filter(o => enReg(o) && (o.q[1] || o.q[3] || o.q[4])).sort((a, b) => b.q[0] - a.q[0] || b.q[1] - a.q[1] || b.q[3] - a.q[3]);
  return C.filter(o => enReg(o) && o.t).sort((a, b) => b.t - a.t || b.ha - a.ha);
}

// ---------- Mapa ----------
function armar(geo, capa, donde) {
  if (donde === "terreno") {
    geo("com", FORMAS); capa("com", "fill", "com", {"fill-color": ["to-color", ["feature-state", "k"], "rgba(0,0,0,0)"], "fill-opacity": .9}); capa("com-l", "line", "com", {"line-color": "#5B4636", "line-width": [...Z, 4, .4, 8, 1.2], "line-opacity": .65});
    geo("manz", fc([])); capa("manz", "fill", "manz", {"fill-color": ["match", ["get", "z"], ...Object.entries(REGLA).flatMap(q => [q[0], q[1][1]]), "#999"], "fill-opacity": .92}); return;
  }
  geo("pts", fc([])); capa("pts", "circle", "pts", {"circle-radius": [...Z, 3, ["*", .5, ["get", "z"]], 6.5, ["get", "z"]], "circle-color": ["get", "k"], "circle-opacity": .82, "circle-stroke-color": "#fff", "circle-stroke-width": 1}, {"circle-sort-key": ["-", 0, ["get", "z"]]});
  geo("eleg", fc([])); capa("eleg", "line", "eleg", {"line-color": "#0B1A2E", "line-width": 2.6}); capasSuelo(geo, capa);
}
const radio = o => modo === 4 ? 12 : modo === 3 ? 3 + Math.sqrt(o.q[0]) * 2.6 : modo === 1 ? 3 + Math.sqrt(o.v[dis][1]) * .085 : 3 + Math.sqrt(o.t) * 1.9;
function pintar() {
  if (!listo) return;
  C.forEach(o => map.setFeatureState({source: "com", id: o.c}, {k: modo === 5 ? "rgba(0,0,0,0)" : modo === 4 ? CIUDADES[o.c] ? "rgba(255,255,255,.4)" : "rgba(0,0,0,0)" : !enReg(o) ? "rgba(0,0,0,0)" : modo === 0 ? clase(o) || "rgba(255,255,255,.35)" : modo === 1 ? "#E4DDEA" : "#EBDFC9"}));
  pintarSuelo(); map.getSource("pts").setData(fc(modo === 5 || modo === 0 || modo === 4 && sel ? [] : filas().filter(o => modo !== 3 || o.q[0]).map(o => punto(modo === 4 ? CIUDADES[o.c].xy : [o.x, o.y], {c: o.c, z: radio(o), k: modo === 1 ? GENTEC : modo === 3 ? "#0F5C63" : modo === 4 ? "#143F54" : "#7B4B2A"})))); map.getSource("manz").setData(modo === 4 && sel ? fc(MANZANAS.features.filter(f => f.properties.c === sel.c)) : fc([])); resaltar();
}
const resaltar = () => {if (!listo) return; if (modo === 5) apagarSuelo(); map.getSource("eleg").setData(fc([sel, sobre].filter(o => o?.e).map(o => FORMAS.features[o.i])))};
const orilla = g => (g.type === "Polygon" ? [g.coordinates] : g.coordinates).flatMap(p => p[0]);
function encuadrar(ms = 800, arriba = 60) {
  if (!listo || $("mapa").clientHeight < 160 || $("mapa").clientWidth < 160) return; if (modo === 5) {const x = SUELO.puntos.map(q => q.xy[0]), y = SUELO.puntos.map(q => q.xy[1]); map.fitBounds([[Math.min(...x), Math.min(...y)], [-70.44, Math.max(...y) + .03]], {padding: movil.matches ? 24 : {top: Math.max(arriba, $("leyenda").offsetTop + $("leyenda").offsetHeight - $("mapa").offsetTop + 26), bottom: 80, left: 24, right: 46}, duration: quieto.matches ? 0 : ms, maxZoom: 12}); return} const ciu = modo === 4, v = ciu ? sel ? [sel] : CIU : sel ? [sel] : C.filter(enReg), p = ciu && sel ? MANZANAS.features.filter(f => f.properties.c === sel.c).flatMap(f => orilla(f.geometry)) : v.flatMap(o => orilla(FORMAS.features[o.i].geometry)), x = p.map(q => q[0]), y = p.map(q => q[1]);
  map.fitBounds([[Math.min(...x), Math.min(...y)], [Math.max(...x), Math.max(...y)]], {padding: movil.matches ? 24 : margenMapa(arriba), duration: quieto.matches ? 0 : ms, maxZoom: ciu && sel ? 14.6 : 9.5});
}
function notaDe(o) {
  if (modo === 5) return notaFila(o);
  if (modo === 4) return notaPlan(o);
  if (modo === 0) {const q = med(o), n = muestra(o)?.k; return `<b>${o.n}</b>${q ? `Mediana ${METALES[metal].de} ${dosis(q[0], K())} g/t en ${cuantos(n, "muestra", "muestras")}. ${q[3]} sobre la guía de ${cifra(G())}` : "Sin muestras de este tipo"}`}
  if (modo === 1) return `<b>${o.n}</b>${o.v[dis][2] < 50 ? "Menos de 50 personas" : `${gente(o.v[dis])} personas`} a menos de ${metros(DATA.distancias[dis])} de un depósito`;
  if (modo === 3) return `<b>${o.n}</b>${cuantos(o.q[0], "depósito tiene", "depósitos tienen")} una manzana habitada a 100 metros o menos. ${cuantos(o.q[3], "toca", "tocan")} el límite urbano. ${cuantos(o.q[4], "colegio", "colegios")} a 500 metros o menos`;
  return `<b>${o.n}</b>${o.t ? `${cuantos(o.t, "depósito", "depósitos")}. ${ESTADOS.map((e, i) => o.e[i] ? `${e[0]} ${o.e[i]}` : "").filter(Boolean).join(", ")}` : "Sin depósitos en el catastro"}`;
}
function iniciar() {
  map = nuevoMapa(armar); map.setMaxZoom(15);
  map.on("load", () => {listo = true; map.moveLayer("ciudades"); pintar(); encuadrar(0); dibujar(); document.body.dataset.listo = "1"});
  const cerca = p => {const a = map.queryRenderedFeatures(p, {layers: ["pts"]}), f = a.length ? a : map.queryRenderedFeatures(p, {layers: ["com"]}), o = f.length ? PORC.get(f[0].properties.c) : null; return o && (modo === 4 ? esCiudad(o) : enReg(o)) ? o : null};
  const deSuelo = p => {const f = map.queryRenderedFeatures([[p.x - 5, p.y - 5], [p.x + 5, p.y + 5]], {layers: ["suelo"]})[0]; return f && SUELO.puntos.find(q => q.p === f.properties.p)};
  map.on("mousemove", e => {if (movil.matches) return; if (modo === 5) {const q = deSuelo(e.point); map.getCanvas().style.cursor = q ? "pointer" : ""; q ? nota(e.point.x, e.point.y, notaPunto(q)) : ocultar(); return} const q = cerca(e.point); map.getCanvas().style.cursor = q ? "pointer" : ""; if (q !== sobre) {sobre = q; resaltar(); dibujar()} q ? nota(e.point.x, e.point.y, notaDe(q)) : ocultar()});
  map.on("mouseout", () => {sobre = null; resaltar(); dibujar(); ocultar()});
  map.on("click", e => {if (modo === 5) {const q = deSuelo(e.point); q ? nota(e.point.x, e.point.y, notaPunto(q)) : ocultar(); return} const q = cerca(e.point); if (q && q !== sel) elegir(q)});
}

// ---------- Gráfico ----------
function caja() {
  const W = $("escena").clientWidth, H = $("escena").clientHeight, chico = movil.matches, p = $("portada"), m = chico ? 0 : $("mapa").clientWidth, f = !chico && !$("ficha").hidden ? $("ficha").offsetWidth : 0, arr = (chico ? $("mapa").offsetHeight + 34 : p.offsetTop + p.offsetHeight + 34) + 18;
  if (modo === 4) return {W, H, m, f, chico, v: CIU, todas: CIU, h: Math.min(230, Math.max(122, (H - arr - 6) / 3)), x0: m + (chico ? 16 : 32), x1: Math.min(W - (f ? f + 24 : chico ? 16 : 34), m + 900), y0: arr, y1: H};
  const todas = filas(), abajo = 34, n = Math.min(todas.length, Math.max(6, Math.floor((H - arr - abajo) / (chico ? 24 : 19)))), h = Math.min(modo === 5 ? 48 : 30, (H - arr - abajo) / Math.max(1, n)); let v = todas.slice(0, n); if (sel && !v.includes(sel) && todas.includes(sel)) v = [...v.slice(0, -1), sel];
  return {W, H, m, f, chico, v, todas, h, x0: m + (chico ? 124 : 214), x1: W - (f ? f + 24 : chico ? 12 : 30) - (modo === 0 || modo === 5 ? chico ? 58 : 92 : modo === 3 ? chico ? 106 : 190 : 0), y0: arr, y1: arr + v.length * h};
}
let pedido = 0; const dibujar = () => {if (!pedido) pedido = requestAnimationFrame(() => {pedido = 0; if (listo) pintarLienzo()})};
const corta = (g, s, w) => {if (g.measureText(s).width <= w) return s; while (s.length > 3 && g.measureText(s + "…").width > w) s = s.slice(0, -1); return s.trimEnd() + "…"};
const enTrama = [];
function pintarLienzo() {
  const c = caja(), g = lienzo($("lienzo"), c.W, c.H), ft = c.chico ? 13 : Math.min(14.5, c.h - 3.5); enTrama.length = 0;
  if (modo === 4) {barrasPlan(c, g); return}
  if (!c.v.length) {g.letra(modo === 0 ? "Sin muestras de este tipo en la región" : modo === 1 ? "Ninguna comuna llega a 50 personas a esta distancia" : modo === 3 ? "Ningún depósito cerca de manzanas, límites urbanos ni colegios" : "Sin depósitos", c.x0 - (c.chico ? 110 : 180), c.y0, "left", 500, "#13233A", 15); return}
  c.v.forEach((o, i) => {
    const y = c.y0 + (i + .5) * c.h, foco = o === sel || o === sobre; if (foco) {g.fillStyle = "#E6E9EC"; g.fillRect(c.m + 8, y - c.h / 2, (c.f ? c.W - c.f - 16 : c.W) - c.m - 14, c.h)}
    g.font = `${foco ? 500 : 400} ${ft}px Jost`; g.letra(corta(g, o.n, c.x0 - c.m - 26), c.x0 - 12, y + ft * .34, "right", foco ? 500 : 400, foco ? "#13233A" : "#34435A", ft); enTrama.push({x: c.m, y: y - c.h / 2, h: c.h, o});
  });
  [barrasMetal, barrasGente, barrasDepositos, barrasMedir, null, barrasSuelo][modo](c, g, ft);
  const falta = c.todas.length - c.v.length; if (falta > 0) g.letra(c.chico || c.f ? `Hay ${falta} más en la vista Comunas` : `Se ven ${c.v.length} de ${c.todas.length} comunas. Elige una región o abre Comunas para ver el resto.`, c.x0 - (c.chico ? 110 : 0), c.y1 + 22, "left", 400, "#43526A", 13);
}
const rotular = (c, g, s) => g.letra(s, c.chico ? 14 : c.x0, c.y0 - 26, "left", 500, "#13233A", c.chico ? 13 : 15);
function barrasMetal(c, g, ft) {
  const k = K(), q = c.v.map(med), a = Math.min(G(), ...q.map(z => Math.max(z[1], .01))), b = Math.max(G() * 1.4, ...q.map(z => z[2])), la = Math.log10(a) - .05, lb = Math.log10(b) + .05, X = v => c.x0 + (Math.log10(Math.max(v, .01)) - la) / (lb - la) * (c.x1 - c.x0);
  rotular(c, g, c.chico || c.f ? "Gramos por tonelada" : `Gramos ${METALES[metal].de} por tonelada. Cada paso de la escala es diez veces más`);
  for (let e = Math.ceil(la); e <= lb; e++) {const x = X(10 ** e); g.raya(x, c.y0 - 2, x, c.y1, "#DCE2E8"); if (Math.abs(x - X(G())) > 26) g.letra(cifra(10 ** e), x, c.y0 - 7, "center", 400, "#43526A", 12)}
  g.raya(X(G()), c.y0 - 2, X(G()), c.y1, "#13233A", 1.6, [5, 4]); g.letra(`Guía ${cifra(G())}`, X(G()), c.y0 - 7, "center", 600, "#13233A", 12);
  g.letra(c.chico ? "Sobre guía" : "Sobre la guía", c.x1 + (c.chico ? 56 : 90), c.y0 - (c.chico ? 26 : 7), "right", 400, "#43526A", 12);
  c.v.forEach((o, i) => {const z = med(o), y = c.y0 + (i + .5) * c.h, pocas = muestra(o).k < MINIMO, col = clase(o), gr = Math.min(9, c.h * .46), piso = k === "as" && z[0] <= 10;
    g.globalAlpha = .55; g.fillStyle = pocas ? "#A9B4BE" : "#C9A277"; g.fillRect(X(z[1]), y - gr / 2, Math.max(2, X(z[2]) - X(z[1])), gr); g.globalAlpha = 1;
    g.disco(X(z[0]), y, Math.min(6, c.h * .33), piso ? "#fff" : col, "#13233A", piso ? 1.8 : 1.1); g.letra(`${z[3]} de ${muestra(o).k}`, c.x1 + (c.chico ? 56 : 90), y + ft * .34, "right", 500, "#13233A", ft - .5)});
}
function barrasGente(c, g, ft) {
  const tope = Math.max(...c.v.map(o => o.v[dis][2])), ancho = c.x1 - c.x0 - 24, paso = [50, 100, 200, 500, 1000, 2000, 5000, 1e4, 2e4, 5e4].find(q => tope / q <= (c.chico ? 3 : 6)) || 1e5, X = v => c.x0 + v / tope * ancho;
  rotular(c, g, `Personas que viven a menos de ${metros(DATA.distancias[dis])}`);
  for (let q = 0; q <= tope; q += paso) {g.raya(X(q), c.y0 - 2, X(q), c.y1, "#DCE2E8"); g.letra(N(q), X(q), c.y0 - 7, "center", 400, "#43526A", 12)}
  c.v.forEach((o, i) => {const z = o.v[dis], y = c.y0 + (i + .5) * c.h, gr = Math.min(11, c.h * .55); g.fillStyle = "rgba(90,58,110,.3)"; g.fillRect(X(z[0]), y - gr / 2, Math.max(2, X(z[2]) - X(z[0])), gr); g.disco(X(z[1]), y, Math.min(6, c.h * .32), GENTEC, "#fff", 1.2)});
}
function barrasDepositos(c, g, ft) {
  const tope = Math.max(...c.v.map(o => o.t)), ancho = c.x1 - c.x0 - 34; rotular(c, g, "Depósitos en el catastro, según su estado");
  c.v.forEach((o, i) => {let x = c.x0; const y = c.y0 + (i + .5) * c.h, gr = Math.min(17, c.h * .72); o.e.forEach((n, j) => {const a = n / tope * ancho; if (!n) return; g.fillStyle = ESTADOS[j][1]; g.fillRect(x, y - gr / 2, Math.max(1, a - 1), gr); if (a > 22 && gr > 12) g.letra(n, x + a / 2, y + 4.4, "center", 500, j === 1 ? "#13233A" : "#fff", 12.5); x += a}); g.letra(o.t, x + 6, y + ft * .34, "left", 500, "#13233A", ft)});
}
function barrasMedir(c, g, ft) {
  const tope = Math.max(...c.v.map(o => o.q[1]), 4), ancho = c.x1 - c.x0 - 16, a = c.x1 + (c.chico ? 44 : 92), b = c.x1 + (c.chico ? 104 : 186), paso = [1, 2, 5, 10, 20, 50].find(q => tope / q <= (c.chico ? 4 : 8)) || 100, X = v => c.x0 + v / tope * ancho;
  rotular(c, g, c.chico ? "Depósitos con casas cerca" : "Depósitos con una manzana habitada cerca"); g.letra(c.chico ? "Límite" : "Límite urbano", a, c.y0 - 7, "right", 400, "#43526A", 12); g.letra("Colegios", b, c.y0 - 7, "right", 400, "#43526A", 12);
  for (let q = 0; q <= tope; q += paso) {g.raya(X(q), c.y0 - 2, X(q), c.y1, "#DCE2E8"); g.letra(N(q), X(q), c.y0 - 7, "center", 400, "#43526A", 12)}
  c.v.forEach((o, i) => {const y = c.y0 + (i + .5) * c.h, gr = Math.min(13, c.h * .6); g.fillStyle = "#A9CDCF"; g.fillRect(c.x0, y - gr / 2, X(o.q[1]) - c.x0, gr); g.fillStyle = "#0F5C63"; g.fillRect(c.x0, y - gr / 2, X(o.q[0]) - c.x0, gr); g.letra(o.q[3], a, y + ft * .34, "right", 500, "#13233A", ft); g.letra(o.q[4], b, y + ft * .34, "right", 500, "#13233A", ft)});
}
function donde(ev) {const r = $("escena").getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, f = enTrama.find(p => x >= p.x && y >= p.y && y < p.y + p.h); return f ? {x, y, o: f.o} : null}
$("toque").addEventListener("pointermove", ev => {if (ev.pointerType === "touch") return; const q = donde(ev); $("toque").style.cursor = q ? "pointer" : ""; if ((q?.o || null) !== sobre) {sobre = q?.o || null; resaltar(); dibujar()} q ? nota(q.x, q.y, notaDe(q.o)) : ocultar()});
$("toque").addEventListener("pointerleave", () => {sobre = null; resaltar(); dibujar(); ocultar()});
$("toque").addEventListener("click", ev => {const q = donde(ev); if (q) modo === 5 ? abrirCaso() : q.o === sel ? cerrarFicha() : elegir(q.o)});

// ---------- Textos ----------
const junta = (v, f) => v.reduce((s, o) => s + f(o), 0);
function textos() {ponerTextos(); vestir()}
function ponerTextos() {
  ponerRiesgo(modo === 0 ? K() : MODOS[modo].k); const en = region ? `, ${region}` : "", v = C.filter(enReg), M = METALES[metal], L = LUGARES[lugar];
  if (modo === 0) {
    const u = v.filter(med), n = junta(u, o => muestra(o).k), s = junta(u, o => med(o)[3]), nac = DATA.nac[L.k][M.k];
    $("titulo").textContent = `${M.n} ${L.t}${en}`;
    $("lectura").textContent = !n ? "No hay muestras de este tipo en la región." : `En ${N(s)} de ${cuantos(n, "muestra", "muestras")} ${L.m} hay más de ${cifra(G())} gramos ${M.de} por tonelada, la guía que usa Canadá para el suelo de casas y parques. Chile todavía no tiene una norma de suelo.${region ? "" : M.k === "as" ? ` En ${N(DATA.nac[L.k].piso)} muestras el valor es 10 o menos, y 10 parece ser lo mínimo que distingue el laboratorio.` : ` La mitad de las muestras tiene ${dosis(nac[0], M.k)} o menos.`}`;
  } else if (modo === 1) {
    const R = metros(DATA.distancias[dis]), q = region ? DATA.regiones[region][dis] : DATA.suma[dis], a = DATA.abandonados[dis], m = filas()[0];
    $("titulo").textContent = `Quién vive cerca de un relave${en}`;
    $("lectura").textContent = q[2] < 50 ? `Menos de 50 personas viven a menos de ${R} de un depósito.` : `${q[0] < 50 ? "Hasta" : `Entre ${GENTE(q[0])} y`} ${GENTE(q[2])} personas viven a menos de ${R} de un depósito de relaves.${region ? "" : ` Cerca de uno abandonado son entre ${GENTE(a[0])} y ${GENTE(a[2])}.`}${m && m.v[dis][0] >= 50 ? ` La comuna con más vecinos es ${m.n}, entre ${GENTE(m.v[dis][0])} y ${GENTE(m.v[dis][2])}.` : ""} El rango existe porque el censo no dice en qué punto vive cada persona.`;
  } else if (modo === 5) {
    textosSuelo();
  } else if (modo === 4) {
    const n = junta(CIU, o => PLANES[o.c].dep), a = PLANES[4103];
    $("titulo").textContent = sel ? `Qué permite el plan de ${sel.n}` : "Qué dice el plan de la ciudad";
    $("lectura").textContent = sel ? `${PLANES[sel.c].dep} relaves tocan la ciudad y ${PLANES[sel.c].ab} están abandonados. A 100 metros o menos hay ${D(PLANES[sel.c].casas[1])} hectáreas donde el plan permite construir casas.` : `En Copiapó, Andacollo e Illapel hay ${n} relaves que tocan la ciudad. Solo el plan de Andacollo marca en toda la ciudad una zona sin construcción por los relaves, y cubre ${D(a.zr2[1])} de las ${D(junta(Object.values(a.rel), v => v))} hectáreas que ocupan. En los textos revisados, ninguno fija una distancia entre una casa y un relave.`;
  } else if (modo === 3) {
    const q = region ? [0, 1, 2, 3, 4].map(j => junta(v, o => o.q[j])) : DATA.cerca, n = junta(v, o => o.t);
    $("titulo").textContent = `Dónde medir primero${en}`;
    $("lectura").textContent = `${N(q[0])} de ${cuantos(n, "depósito", "depósitos")} ${q[0] === 1 ? "tiene" : "tienen"} una manzana habitada a 100 metros o menos${q[2] ? `, y ${N(q[2])} de ellos ${q[2] === 1 ? "está abandonado" : "están abandonados"}` : ""}. ${cuantos(q[3], "toca", "tocan")} un límite urbano. Hay ${cuantos(q[4], "colegio", "colegios")} a 500 metros o menos.${region ? "" : ` La guía de 2025 del Ministerio del Medio Ambiente da prioridad media o alta a un sitio con una zona poblada a 500 metros o menos. Aquí ${N(DATA.cerca[1])} depósitos tienen una manzana habitada a esa distancia.`}`;
  } else {
    const n = junta(v, o => o.t), e = [0, 1, 2, 3].map(j => junta(v, o => o.e[j]));
    $("titulo").textContent = `Depósitos de relaves${en}`;
    $("lectura").textContent = `Un relave es el material molido que queda después de sacar el metal. ${region ? "En esta región" : "En el país"} hay ${cuantos(n, "depósito", "depósitos")} en ${cuantos(v.filter(o => o.t).length, "comuna", "comunas")}. ${cuantos(e[0], "está activo", "están activos")}, ${cuantos(e[1], "inactivo", "inactivos")} y ${cuantos(e[2], "abandonado", "abandonados")}.${region ? "" : " No se cuentan los eliminados ni los que están en construcción."}`;
  }
  const i = (col, extra = "") => `<i style="background:${col};${extra}"></i>`, redondo = "border-radius:50%;width:.85rem;height:.85rem;";
  $("leyenda").innerHTML = modo === 0 ? `<b>Mediana de la comuna frente a la guía de ${cifra(G())}</b><div class="puntos">${CLASES.map(q => `<span>${i(q[2])}${q[1]}</span>`).join("")}<span>${i(POCAS)}Menos de ${MINIMO} muestras</span></div><small>En el gráfico la barra va del 10 al 90 % de las muestras y el punto es la mediana.</small>`
    : modo === 1 ? `<b>Personas cerca</b><div class="puntos"><span>${i("rgba(90,58,110,.35)")}Entre lo mínimo y lo máximo</span><span>${i(GENTEC, redondo)}Estimación por superficie</span></div><small>El círculo va al centro de la comuna y no sobre un depósito.</small>`
    : modo === 5 ? leyendaSuelo(i)
    : modo === 4 ? `<b>Lo que permite el plan</b><div class="puntos">${Object.values(REGLA).map(q => `<span>${i(q[1])}${q[0]}</span>`).join("")}</div><small>${sel ? "Cada manzana habitada lleva el color de la regla de su suelo. No se marca la ubicación de los relaves." : "Elige una ciudad para ver sus manzanas."}</small><hr><b>Suelo para casas cerca de un relave</b><div class="cortes"><span>${i("#143F54")}A 100 metros o menos</span><span>${i("#8FB4C5")}A 500 metros o menos</span><span>${i("#DCE5EA")}Más lejos</span></div>`
    : modo === 3 ? `<b>Manzana habitada más cercana</b><div class="puntos"><span>${i("#0F5C63")}A 100 metros o menos</span><span>${i("#A9CDCF")}A 500 metros o menos</span></div><small>En el mapa, el círculo indica cuántos depósitos hay a 100 metros o menos. No marca su ubicación.</small>`
    : `<b>Estado del depósito</b><div class="puntos">${ESTADOS.map(q => `<span>${i(q[1])}${q[0]}</span>`).join("")}</div><small>En el mapa, el tamaño del círculo indica cuántos hay en la comuna. No marca su ubicación.</small>`;
  document.querySelectorAll(".modos button").forEach((b, j) => {b.setAttribute("aria-pressed", j === modo); if (j === modo) b.parentElement.scrollLeft = Math.max(0, b.offsetLeft - b.parentElement.offsetLeft - 60)});
  $("region").value = region; $("metal").value = metal; $("lugar").value = lugar; $("dis").value = dis; $("metal-l").hidden = $("lugar-l").hidden = modo !== 0; $("dis-l").hidden = modo !== 1; $("region").parentElement.hidden = modo >= 4; $("todo").textContent = modo === 5 ? "Ver toda la zona" : "Ver todo Chile";
}
// En el celular el gráfico ocupa solo lo que necesita
const alto = () => {if (modo === 4) {$("escena").style.height = movil.matches ? $("mapa").offsetHeight + 60 + 3 * 230 + "px" : ""; return} const n = filas().length, a = $("mapa").offsetHeight + 90 + (modo === 5 ? n * 40 : Math.min(n, 21) * 26); $("escena").style.height = movil.matches ? a + "px" : ""};
function guardar() {const p = new URLSearchParams(); if (modo) p.set("vista", MODOS[modo].k); if (!modo && metal) p.set("metal", simple(METALES[metal].n)); if (!modo && lugar) p.set("muestra", "entorno"); if (modo === 1 && dis !== 1) p.set("metros", DATA.distancias[dis]); if (region) p.set("region", simple(region)); if (sel) p.set("comuna", simple(sel.n)); vistaEnlace(p)}
function refrescar(ms) {ocultar(); textos(); ficha(); alto(); pintar(); if (ms !== undefined) encuadrar(ms); dibujar(); guardar()}
function elegir(o, tabla) {if (modo === 4 && !esCiudad(o)) {if (!tabla) return; modo = 3} if (modo === 5) modo = 3; sel = o; sobre = null; if (region && o.r !== region) region = ""; $("ficha").scrollTop = 0; refrescar(900)}
function cerrarFicha() {sel = null; refrescar(900)}
function abrirCaso() {if (sel) return cerrarFicha(); sel = CASO; sobre = null; $("ficha").scrollTop = 0; refrescar(900)}

// ---------- Ficha ----------
const enRegion = r => ({Metropolitana: "Región Metropolitana", Maule: "Región del Maule"}[r] || `Región de ${r}`);
function tablaMetal(o, L) {
  const m = o.m[L.k]; if (!m) return ""; const uno = m.k === 1;
  return `<h3>${L.b}, ${cuantos(m.k, "muestra", "muestras")}</h3><table class="est"><thead><tr><th>Gramos por tonelada</th><th>${uno ? "Valor" : "Mediana"}</th>${uno ? "" : "<th>10 a 90 %</th>"}<th>Sobre la guía</th></tr></thead><tbody>${METALES.map(q => {const z = m[q.k]; return `<tr><td>${q.n}</td><td>${breve(z[0], q.k)}</td>${uno ? "" : `<td>${rango(z, q.k)}</td>`}<td class="${z[3] ? "so" : ""}">${uno ? z[3] ? "Sí" : "No" : z[3]}</td></tr>`}).join("")}</tbody></table>${m.k < MINIMO ? `<p class="fuentes">Son pocas muestras y no describen bien a la comuna.</p>` : ""}`;
}
function ficha() {
  const f = $("ficha"), o = sel; f.hidden = !o; $("app").classList.toggle("con-ficha", !!o); if (!o) return; const arriba = f.scrollTop;
  if (o.caso) {f.innerHTML = `<button class="cerrar">Cerrar</button><h2>El suelo de Graneros</h2><p class="sub">Región de O'Higgins</p>${fichaSuelo()}<p class="alerta">Pasar una guía no prueba que alguien esté enfermo. Dice que conviene medir de nuevo, y en la superficie.</p>`; f.scrollTop = arriba; return}
  const metales = Object.keys(o.m).length ? `${LUGARES.map(L => tablaMetal(o, L)).join("")}<p class="fuentes">Guía canadiense para suelo de casas y parques, en gramos por tonelada. ${METALES.map(q => `${q.n} ${cifra(DATA.guia[q.k])}`).join(", ")}. Es una referencia y no una norma chilena. La columna 10 a 90 % deja fuera los valores más bajos y más altos.</p>` : `<h3>Metales</h3><p>El registro no trae muestras de esta comuna. Eso no significa que no haya metales.</p>`;
  const personas = `<h3>Personas que viven cerca de un depósito</h3><table class="est"><thead><tr><th>A menos de</th><th>Mínimo</th><th>Estimación</th><th>Máximo</th></tr></thead><tbody>${o.v.map((q, j) => `<tr><td>${metros(DATA.distancias[j])}</td>${q.map(z => `<td>${suelta(z)}</td>`).join("")}</tr>`).join("")}</tbody></table><p class="fuentes">El mínimo cuenta las manzanas y entidades rurales que quedan enteras dentro de esa distancia. El máximo suma todas las que toca. Son vecinos de la comuna, aunque el depósito esté al otro lado del límite. En la comuna viven ${N(o.h)} personas.</p>`;
  const deps = o.t ? `<h3>${cuantos(o.t, "depósito", "depósitos")}</h3><dl class="datos">${ESTADOS.map((e, j) => o.e[j] ? `<dt>${e[0]}</dt><dd>${o.e[j]}</dd>` : "").join("")}<dt>Superficie que cubren</dt><dd>${o.ha < 10 ? D(o.ha) : N(o.ha)} ha</dd></dl>` : `<h3>Depósitos</h3><p>El catastro no tiene depósitos en esta comuna.${Object.keys(o.m).length ? " Sí hay muestras del programa tomadas aquí." : " Aparece porque hay uno cerca, en una comuna vecina."}</p>`;
  const cerca = `<h3>Qué tiene al lado</h3><dl class="datos"><dt>Depósitos con una manzana habitada a 100 metros o menos</dt><dd>${o.q[0]}</dd><dt>De ellos, abandonados</dt><dd>${o.q[2]}</dd><dt>Con una manzana habitada a 500 metros o menos</dt><dd>${o.q[1]}</dd><dt>Tocan un límite urbano</dt><dd>${o.q[3]}</dd><dt>Colegios a 500 metros o menos, 2021</dt><dd>${o.q[4]}</dd></dl>`;
  f.innerHTML = `<button class="cerrar">Cerrar</button><h2>${o.n}</h2><p class="sub">${enRegion(o.r)}</p>${modo === 4 ? fichaPlan(o) : modo === 3 ? cerca + metales + personas + deps : modo === 1 ? personas + deps + metales : modo === 2 ? deps + personas + metales : metales + personas + deps}<p class="alerta">Los metales se midieron en el relave y en sedimentos. No es el suelo de las casas ni lo que llega a las personas.</p>`; f.scrollTop = arriba;
}
function tabla() {
  $("tabla").tBodies[0].innerHTML = [...C].sort((a, b) => ORDEN.indexOf(a.r) - ORDEN.indexOf(b.r) || a.n.localeCompare(b.n, "es")).map(o => {const m = o.m.rel, s = o.m.sed; return `<tr data-c="${o.i}"><td><button>${o.n}</button></td><td class="izq">${o.r}</td><td>${o.t || ""}</td><td>${o.e[2] || ""}</td><td>${gente(o.v[1])}</td><td>${m ? m.k : ""}</td>${["as", "pb", "cu"].map(k => `<td>${m ? dosis(m[k][0], k) : ""}</td>`).join("")}<td>${s ? s.k : ""}</td>${["as", "pb", "cu"].map(k => `<td>${s ? dosis(s[k][0], k) : ""}</td>`).join("")}</tr>`}).join("");
}
function descargar() {
  const cab = ["codigo_comuna", "comuna", "region", "depositos", "activos", "inactivos", "abandonados", "en_revision", "superficie_ha", "manzana_habitada_a_100m", "manzana_habitada_a_500m", "a_100m_y_abandonados", "tocan_limite_urbano", "colegios_a_500m", ...DATA.distancias.flatMap(R => ["minimo", "estimacion", "maximo"].map(q => `personas_${R}m_${q}`)), ...LUGARES.flatMap(L => [`muestras_${L.k === "rel" ? "relave" : "entorno"}`, ...METALES.flatMap(q => ["mediana", "p10", "p90", "sobre_guia"].map(z => `${simple(q.n)}_${L.k === "rel" ? "relave" : "entorno"}_${z}`))])];
  csv([cab, ...C.map(o => [o.c, o.n, o.r, o.t, ...o.e, o.ha, ...o.q, ...o.v.flat().map(z => z < 50 ? "menos de 50" : z), ...LUGARES.flatMap(L => {const m = o.m[L.k]; return m ? [m.k, ...METALES.flatMap(q => m[q.k])] : ["", ...METALES.flatMap(() => ["", "", "", ""])]})])], "nadir-relaves-por-comuna.csv");
}

// ---------- Arranque ----------
document.querySelector(".modos").innerHTML = MODOS.map((m, i) => `<button data-modo="${i}">${m.b}</button>`).join("");
$("region").innerHTML = `<option value="">Todo Chile</option>` + ORDEN.map(r => `<option>${r}</option>`).join(""); $("dis").innerHTML = DATA.distancias.map((R, i) => `<option value="${i}">${metros(R)}</option>`).join("");
$("metal").innerHTML = METALES.map((m, i) => `<option value="${i}">${m.n}</option>`).join(""); $("lugar").innerHTML = LUGARES.map((m, i) => `<option value="${i}">${m.b}</option>`).join(""); $("docs").innerHTML = [...FUENTES, ART, ...Object.values(DOCP)].map(f => `<li><a href="${f[1]}">${f[0]}</a></li>`).join("");
{const r = DATA.nac.rel, s = DATA.nac.sed, c = {corte: CORTE, total: DATA.total, vigentes: DATA.vigentes, limite: DATA.cerca[3], fuera: DATA.total - DATA.vigentes, muestras: r.k + s.k, rel: r.k, sed: s.k, comrel: r.com, comsed: s.com, piso: r.piso + s.piso, pocas: C.filter(o => o.m.rel && o.m.rel.k < MINIMO).length}; document.querySelectorAll("[data-c]").forEach(e => {const v = c[e.dataset.c]; if (v !== undefined) e.textContent = typeof v === "number" ? N(v) : v})}
document.addEventListener("click", ev => {
  const fila = ev.target.closest("tr[data-c]"); if (fila) {$("v-comunas").close(); return elegir(C[+fila.dataset.c], true)}
  const b = ev.target.closest("button"); if (!b) return;
  if (b.dataset.modo) {const antes = modo; modo = +b.dataset.modo; if (modo === 5 || antes === 5) {sel = sobre = null; if (modo === 5) region = ""; return refrescar(900)} if (modo === 4) {region = ""; if (!esCiudad(sel)) sel = null} if (sel && (modo === 4) !== (antes === 4)) return refrescar(900); refrescar(sel ? undefined : 700)}
  else if (b.dataset.vista) {tabla(); $("v-" + b.dataset.vista).showModal()}
  else if (b.classList.contains("cerrar")) {const d = b.closest("dialog"); d ? d.close() : cerrarFicha()}
  else if (b.id === "mas" || b.id === "menos") map?.[b.id === "mas" ? "zoomIn" : "zoomOut"]();
  else if (b.id === "todo") {sel = null; region = ""; refrescar(900)}
  else if (b.id === "lamina" && listo) {const c = caja(), corte = c.chico ? 0 : Math.max(0, c.y0 - 54), hacer = () => hacerLamina(corte, c.f ? c.W - c.f : c.W, modo === 5 ? "Valdés Durán y otros, 2022, 10.1007/s10653-021-01098-4, CC BY 4.0. Relieve GEBCO 2024. Nadir, Camilo López Barra." : modo === 4 ? "Planes reguladores, Ministerio de Vivienda y Urbanismo, Sernageomin, INE Censo 2024. Nadir, Camilo López Barra." : "Sernageomin, INE Censo 2024. Relieve GEBCO 2024. Nadir, Camilo López Barra.", `nadir-relaves-${modo ? MODOS[modo].k : simple(METALES[metal].n) + (lugar ? "-entorno" : "")}${sel ? "-" + simple(sel.n) : region ? "-" + simple(region) : ""}.png`); if (c.chico) hacer(); else {encuadrar(0, c.y0 + 6); map.once("idle", () => {pintarLienzo(); hacer(); map.once("idle", () => encuadrar(0))})}}
  else if (b.id === "csv") descargar();
  else if (b.id === "csv-suelo") descargarSuelo();
  else if (b.id === "ver-caso") abrirCaso();
});
$("region").addEventListener("change", ev => {region = ev.target.value; sel = null; refrescar(900)}); $("metal").addEventListener("change", ev => {metal = +ev.target.value; refrescar()}); $("lugar").addEventListener("change", ev => {lugar = +ev.target.value; refrescar()}); $("dis").addEventListener("change", ev => {dis = +ev.target.value; refrescar()});
addEventListener("keydown", ev => {if (ev.key === "Escape" && sel && !document.querySelector("dialog[open]")) cerrarFicha()});
const leerEnlace = () => {
  const p = new URLSearchParams(location.hash.slice(1)); modo = Math.max(0, MODOS.findIndex(m => m.k === p.get("vista"))); metal = Math.max(0, METALES.findIndex(m => simple(m.n) === p.get("metal"))); lugar = p.get("muestra") === "entorno" ? 1 : 0; const d = DATA.distancias.indexOf(+p.get("metros")); dis = d < 0 ? 1 : d;
  region = ORDEN.find(r => simple(r) === p.get("region")) || ""; sel = C.find(o => simple(o.n) === p.get("comuna")) || null; if (modo === 5) {region = ""; sel = p.has("comuna") ? CASO : null} if (modo === 4) {region = ""; if (!esCiudad(sel)) sel = null} if (sel && region && sel.r !== region) region = "";
};
leerEnlace(); textos(); ficha(); alto(); movil.addEventListener("change", alto);
new ResizeObserver(() => {if (!listo) return; map.resize(); encuadrar(0); dibujar()}).observe($("escena"));
addEventListener("hashchange", () => {leerEnlace(); refrescar(0)});
conFuente(() => {try {iniciar()} catch (e) {sinMapa()}});
