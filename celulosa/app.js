"use strict";
// ---------- Datos ----------
const A0 = 1987, A1 = 2026, P0 = 2006, NP = 19, MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const fechaDec = s => {const [a, m, d] = s.split("-").map(Number); return a + (m - 1 + (d - 1) / 31) / 12};
const E = DATA.estaciones.map((e, i) => ({...e, i, s: MEDIDAS.map(m => e.s[m.k].map(([f, v]) => ({f, a: +f.slice(0, 4), t: fechaDec(f), v: Math.abs(v), bajo: v < 0})))}));
const C = DATA.cisnes, cisAnio = a => a < 2000 || a > 2025 ? null : C.slice((a - 2000) * 12, (a - 2000) * 12 + 12).reduce((s, v) => s + v, 0) / 12;
const G = DATA.plantas.map((p, i) => ({...p, i, v: CARGAS.map(c => {const t = p.t[c.k], vecino = (k, d) => {for (let j = k + d; j >= 0 && j < NP; j += d) if (t[j] !== null) return t[j]; return null}; return t.map((v, k) => {if (v === null) return null; const w = [vecino(k, -1), vecino(k, 1)].filter(q => q !== null); return {v, raro: w.length === 2 && v > 5 * Math.max(...w)}})})}));
const muestras = (lado, m, f = () => true) => E.filter(e => e.t === lado).flatMap(e => e.s[m].filter(f).map(w => w.v));
const PARTIDA = 2004.1;

// ---------- Estado ----------
let modo = "rio", med = 0, anio = null, hito = null, est = null, carga = 0, planta = null, panel = "", map = null, listo = false, raton = null, toca = [];
const enRio = () => modo === "rio";

// ---------- Mapa ----------
function armar(geo, capa, donde) {
  if (donde === "terreno") {
    geo("grandes", BASE.grandes); capa("grandes", "line", "grandes", {"line-color": "#4F87A6", "line-width": [...Z, 5, .8, 8, 2]}, {"line-cap": "round"}, {maxzoom: 8.6});
    geo("agua", BASE.agua); capa("agua", "fill", "agua", {"fill-color": "#8FB7CC"}, {}, {minzoom: 7.5});
    geo("cauces", BASE.cauces); capa("cauces", "line", "cauces", {"line-color": "#7FA9C0", "line-width": [...Z, 8, .4, 11, 1.4], "line-opacity": .8}, {"line-cap": "round"}, {minzoom: 7.6});
    capa("cruces", "line", "cauces", {"line-color": "#2F6E92", "line-width": [...Z, 7.5, 1.4, 11, 4]}, {"line-cap": "round", "line-join": "round"}, {minzoom: 7.6, filter: ["==", ["get", "n"], "Río Cruces"]});
    capa("cruces-n", "symbol", "cauces", {...halo, "text-color": "#1B4B66"}, {"text-font": ["Jost"], "text-size": 14, "symbol-placement": "line", "text-field": ["get", "n"], "symbol-spacing": 420}, {minzoom: 8, filter: ["==", ["get", "n"], "Río Cruces"]});
    capa("grandes-n", "symbol", "grandes", {...halo, "text-color": "#1B4B66"}, {"text-font": ["Jost"], "text-size": 13, "symbol-placement": "line", "text-field": ["case", ["==", ["get", "n"], "Río Biobio"], "Río Biobío", ["get", "n"]], "symbol-spacing": 500}, {minzoom: 5.4, maxzoom: 8});
    return;
  }
  geo("pts", fc([])); geo("fijos", fc([]));
  capa("cisne", "circle", "fijos", {"circle-radius": ["get", "z"], "circle-color": CISNE, "circle-opacity": .14, "circle-stroke-color": CISNE, "circle-stroke-width": 1.6}, {}, {filter: ["==", ["get", "k"], "cisne"]});
  capa("planta", "circle", "fijos", {"circle-radius": 21, "circle-color": "rgba(255,255,255,.35)", "circle-stroke-color": ORO, "circle-stroke-width": 3}, {}, {filter: ["==", ["get", "k"], "planta"]});
  capa("pts", "circle", "pts", {"circle-radius": ["get", "z"], "circle-color": ["get", "k"], "circle-opacity": ["get", "a"], "circle-stroke-color": "#fff", "circle-stroke-width": 1.4}, {"circle-sort-key": ["get", "o"]});
  capa("eleg", "circle", "pts", {"circle-radius": ["+", 5, ["get", "z"]], "circle-color": "rgba(0,0,0,0)", "circle-stroke-color": "#0B1A2E", "circle-stroke-width": 2.5}, {}, {filter: ["==", ["get", "i"], -1]});
  capa("fijos-n", "symbol", "fijos", halo, texto(14, {"text-field": ["get", "n"], "text-anchor": "left", "text-offset": ["get", "d"], "text-max-width": 9}));
  capa("pts-n", "symbol", "pts", halo, texto(12.5, {"text-field": ["get", "n"], "text-anchor": ["get", "an"], "text-offset": ["get", "of"], "text-max-width": 10, "text-justify": "auto", "symbol-sort-key": ["get", "o"]}));
}
const ROTULO = [["bottom", [0, -.9]], ["bottom", [0, -1.9]], ["top", [0, 1.9]], ["bottom", [-.6, -.9]], ["top", [-.4, 1]], ["right", [-1, 0]], ["right", [-1, .4]]];
const enAnio = w => anio === null ? w.a >= 2005 : w.a === anio;
const medEst = e => mediana(e.s[med].filter(enAnio).map(w => w.v));
const mayor = () => Math.max(...G.flatMap(p => p.v[carga].filter(w => w && !w.raro).map(w => w.v)));
const ultimo = p => p.v[carga][NP - 1], valPlanta = p => anio === null ? ultimo(p) : p.v[carga][anio - P0];
function datosMapa() {
  if (enRio()) {
    const M = MEDIDAS[med], c = anio === null ? null : cisAnio(anio);
    return [fc(E.map(e => {const v = medEst(e), hay = v === v; return punto([e.x, e.y], {i: e.i, k: LADO[e.t].c, a: hay ? .95 : .3, z: hay ? 4.5 + 11 * Math.sqrt(Math.min(1, v / (M.tope * .7))) : 4, o: hay ? -v : 0, n: e.n, an: ROTULO[e.i][0], of: ROTULO[e.i][1]})})),
      fc([punto([-72.90274, -39.56067], {k: "planta", n: "Planta de celulosa", d: [1.7, .3]}), punto([-73.2, -39.69], {k: "cisne", z: c === null ? 26 : 8 + 26 * Math.sqrt(c / 13006), n: c === null ? "Santuario del río Cruces" : `Santuario, ${N(c)} cisnes al mes`, d: [2.2, 0]})])];
  }
  const mx = mayor(); return [fc(G.map(p => {const w = valPlanta(p); return punto([p.x, p.y], {i: p.i, k: ORO, a: w && !w.raro ? .85 : .3, z: w && !w.raro ? 4 + 17 * Math.sqrt(w.v / mx) : 4, o: w ? -w.v : 0, n: p.n, an: "bottom", of: [0, -.75]})})), fc([])];
}
function margenes() {
  if (movil.matches) return {top: enRio() ? 16 : 26, bottom: 46};
  const p = $("portada"); return {top: p.offsetTop + p.offsetHeight + (enRio() ? 60 : 38), bottom: 92};
}
function encuadrar(ms = 700) {
  if (!listo) return; const W = $("mapa").clientWidth, H = $("mapa").clientHeight, p = margenes(); if (H < 80 || W < 40) return;
  if (enRio()) return map.fitBounds([[-73.36, -39.86], [-72.56, -39.3]], {padding: movil.matches ? 8 : {top: 130, bottom: 70, left: 26, right: 30}, duration: quieto.matches ? 0 : ms});
  // En la vista de plantas la latitud del mapa y la del gráfico son la misma
  const my = l => Math.log(Math.tan(Math.PI / 4 + l * Math.PI / 360)), y0 = my(-34.75), y1 = my(-39.8), alto = Math.max(60, H - p.top - p.bottom), z = Math.log2(alto / (y0 - y1) * 2 * Math.PI / 512), esc = 512 * 2 ** z / (2 * Math.PI), cy = (y0 + y1) / 2 + (p.top - p.bottom) / 2 / esc, cam = {center: [-72.35, (2 * Math.atan(Math.exp(cy)) - Math.PI / 2) * 180 / Math.PI], zoom: z};
  quieto.matches || !ms ? map.jumpTo(cam) : map.easeTo({...cam, duration: ms});
}
const cifra = (v, m = med) => `${D(v, MEDIDAS[m].dec)} ${MEDIDAS[m].u}`;
const notaEst = e => {const v = medEst(e), n = e.s[med].filter(enAnio).length; return `<b>${e.n}</b>${LADO[e.t].n}<br>${n ? `${MEDIDAS[med].n}, mediana de ${cifra(v)} ${anio === null ? "desde 2005" : "en " + anio}, ${n} ${n === 1 ? "muestra" : "muestras"}` : `Sin muestras${anio === null ? "" : " en " + anio}`}`};
const notaPla = (p, a = anio ?? 2024) => {const w = p.v[carga][a - P0]; return `<b>${p.n}, ${a}</b>${p.r}<br>${w ? `${TON(w.v)} toneladas de ${CARGAS[carga].n.toLowerCase()}${w.raro ? ". Es más de cinco veces lo que declaró antes y después, y puede ser un error de declaración" : ""}` : "Sin declaración en el registro"}`};
function iniciar() {
  map = nuevoMapa(armar);
  map.on("load", () => {listo = true; pintar(); encuadrar(0); dibujar(); document.body.dataset.listo = "1"});
  map.on("move", dibujar);
  const cerca = p => {const f = map.queryRenderedFeatures([[p.x - 9, p.y - 9], [p.x + 9, p.y + 9]], {layers: ["pts"]}); return f.length ? (enRio() ? E : G)[f[0].properties.i] : null};
  map.on("mousemove", e => {if (movil.matches) return; const q = cerca(e.point); map.getCanvas().style.cursor = q ? "pointer" : ""; q ? nota(e.point.x, e.point.y, enRio() ? notaEst(q) : notaPla(q)) : ocultar()});
  map.on("mouseout", ocultar);
  map.on("click", e => {const q = cerca(e.point); if (q) enRio() ? verEst(q) : verPlanta(q)});
}
function pintar() {
  if (!listo) return; const [a, b] = datosMapa(); map.getSource("pts").setData(a); map.getSource("fijos").setData(b);
  map.setFilter("eleg", ["==", ["get", "i"], enRio() ? est ? est.i : -1 : planta ? planta.i : -1]);
  map.setLayoutProperty("pts-n", "text-size", enRio() ? 12.5 : 15);
}

// ---------- Gráfico ----------
function caja() {
  const W = $("escena").clientWidth, H = $("escena").clientHeight, chico = movil.matches, p = margenes(), m = $("mapa").clientWidth, f = !chico && !$("ficha").hidden ? $("ficha").offsetWidth : 0;
  if (chico && enRio()) {const t = $("mapa").offsetHeight; return {W, H, m: 0, x0: 40, x1: W - 10, y0: t + 46, y1: H - 28, chico, f}}
  return {W, H, m, x0: m + (enRio() ? 64 : chico ? 14 : 168), x1: W - (f ? f + 20 : chico ? 6 : 28), y0: p.top, y1: H - p.bottom, chico, f};
}
let pedido = 0;
const dibujar = () => {if (!pedido) pedido = requestAnimationFrame(() => {pedido = 0; if (listo) enRio() ? pintarRio() : pintarPlantas()})};
const X = (c, t) => c.x0 + (t - A0) / (A1 - A0) * (c.x1 - c.x0);
function tiras(c) {const h = c.y1 - c.y0, sep = c.chico ? 48 : 54, a = (h - sep) * .44; return {ca: c.y0, cb: c.y0 + a, ma: c.y0 + a + sep, mb: c.y1}}
function pintarRio() {
  const c = caja(), g = lienzo($("lienzo"), c.W, c.H), t = tiras(c), M = MEDIDAS[med], tam = c.chico ? 12 : 13.5, {x0, x1} = c;
  const yc = v => t.cb - v / 24000 * (t.cb - t.ca), ym = v => t.mb - Math.min(v, M.tope) / M.tope * (t.mb - t.ma);
  g.fillStyle = "#fff"; g.fillRect(x0, t.ca, x1 - x0, t.cb - t.ca); g.fillRect(x0, t.ma, x1 - x0, t.mb - t.ma);
  if (anio !== null) {g.fillStyle = "#E3EAF0"; for (const [a, b] of [[t.ca, t.cb], [t.ma, t.mb]]) g.fillRect(X(c, anio), a, X(c, 1 + A0) - x0, b - a)}
  for (const v of [5000, 10000, 15000, 20000]) {g.raya(x0, yc(v), x1, yc(v), "#E6EBEF"); g.letra(c.chico ? v / 1000 + " mil" : N(v), x0 - 7, yc(v) + 4.5, "right", 400, "#43526A", tam)}
  for (let v = 0; v <= M.tope; v += M.paso) {g.raya(x0, ym(v), x1, ym(v), v ? "#E6EBEF" : "#9FAEBD"); g.letra(N(v), x0 - 7, ym(v) + 4.5, "right", 400, "#43526A", tam)}
  g.raya(x0, t.cb, x1, t.cb, "#9FAEBD");
  // Sin censo publicado antes de 2000 en esta fuente
  g.save(); g.beginPath(); g.rect(x0, t.ca, X(c, 2000) - x0, t.cb - t.ca); g.clip(); for (let q = x0 - (t.cb - t.ca); q < X(c, 2000); q += 9) g.raya(q, t.cb, q + t.cb - t.ca, t.ca, "#DCE2E8"); g.restore();
  if (!c.chico) {g.fillStyle = "#fff"; const xm = (x0 + X(c, 2000)) / 2, w = 116; g.fillRect(xm - w / 2, (t.ca + t.cb) / 2 - 18, w, 26); g.fillRect(xm - w / 2, (t.ca + t.cb) / 2 - 4, w, 20); g.letra("El censo usado", xm, (t.ca + t.cb) / 2 - 8, "center", 400, "#43526A", tam - .5); g.letra("parte en 2000", xm, (t.ca + t.cb) / 2 + 9, "center", 400, "#43526A", tam - .5)}
  g.beginPath(); g.moveTo(X(c, 2000), t.cb); C.forEach((v, i) => {g.lineTo(X(c, 2000 + i / 12), yc(v)); g.lineTo(X(c, 2000 + (i + 1) / 12), yc(v))}); g.lineTo(X(c, 2026), t.cb); g.closePath(); g.fillStyle = CISNE; g.globalAlpha = .86; g.fill(); g.globalAlpha = 1;
  g.letra("Cisnes de cuello negro en el santuario, censo de cada mes", x0, t.ca - (c.chico ? 26 : 30), "left", 500, "#13233A", c.chico ? 13 : 15);
  g.letra(`${M.n} en el agua del río, ${M.u}`, x0, t.ma - 11, "left", 500, "#13233A", c.chico ? 13 : 15);
  // Norma
  g.raya(x0, ym(M.norma), X(c, 2025.08), ym(M.norma), "#8493A5", 1, [2, 5]); g.raya(X(c, 2025.08), ym(M.norma), x1, ym(M.norma), "#13233A", 2);
  g.letra(`Límite desde 2025, ${M.norma}`, x0 + 6, ym(M.norma) - 6, "left", 400, "#43526A", tam);
  // Muestras y mediana de cada año
  const r = c.chico ? 2 : 3;
  for (const l of [0, 1]) for (const e of E) if (e.t === l) for (const w of e.s[med]) {const x = X(c, w.t); g.globalAlpha = est && est !== e ? .12 : anio !== null && w.a !== anio ? .3 : .75; if (w.v > M.tope) {g.beginPath(); g.moveTo(x, t.ma + 1); g.lineTo(x - 4, t.ma + 8); g.lineTo(x + 4, t.ma + 8); g.fillStyle = LADO[l].c; g.fill()} else w.bajo ? g.disco(x, ym(w.v), r - .4, "#fff", LADO[l].c, 1.1) : g.disco(x, ym(w.v), r, LADO[l].c)}
  g.globalAlpha = 1;
  if (!est) for (const l of [0, 1]) for (let a = A0; a < A1; a++) {const v = muestras(l, med, w => w.a === a); if (v.length > 1) {g.raya(X(c, a + .06), ym(mediana(v)), X(c, a + .94), ym(mediana(v)), "#fff", 5); g.raya(X(c, a + .06), ym(mediana(v)), X(c, a + .94), ym(mediana(v)), LADO[l].c, 3)}}
  // Hitos
  toca = []; const alto = [-99, -99]; HITOS.forEach((h, i) => {
    const x = X(c, h[0]), si = hito === i; if (!h[1] && !si) return; g.raya(x, t.ca - 4, x, t.mb, si ? "#13233A" : "#8A97A6", si ? 1.8 : 1, si ? [] : [4, 4]); if (!h[1]) return;
    g.font = `${si ? 500 : 400} ${tam}px Jost`; const w = g.measureText(h[1]).width, der = x + w + 6 > x1, desde = der ? x - w - 6 : x - 4, f = alto[0] + 8 < desde ? 0 : alto[1] + 8 < desde ? 1 : -1, xt = der ? x + 3 : x - 3, y = t.ca - 6; if (f < 0) return;
    const yy = f ? y + 20 : y; if (f) {g.fillStyle = "rgba(255,255,255,.9)"; g.fillRect(der ? xt - w - 3 : xt - 2, yy - 13, w + 5, 17)}
    g.letra(h[1], f ? der ? x - 4 : x + 4 : xt, yy, der ? "right" : "left", si ? 500 : 400, "#13233A", tam); alto[f] = der ? x : x + w; toca.push({i, x: der ? x - w : x - 4, y: yy - 15, w: w + 8, h: 21});
  });
  for (let a = 1990; a <= 2025; a += c.chico ? 10 : 5) g.letra(a, X(c, a), t.cb + 18, "center", 400, "#43526A", tam), g.letra(a, X(c, a), t.mb + 18, "center", 400, "#43526A", tam), g.raya(X(c, a), t.cb, X(c, a), t.cb + 5, "#9FAEBD"), g.raya(X(c, a), t.mb, X(c, a), t.mb + 5, "#9FAEBD");
  if (raton) {g.raya(raton.x, t.ca, raton.x, t.mb, "rgba(19,35,58,.5)")}
  const p = $("pista"); if (!c.chico) {p.style.left = x0 + "px"; p.style.right = c.W - x1 + "px"} else p.style.left = p.style.right = "";
}
const filaY = (c, i) => {const h = (c.y1 - c.y0) / G.length; return c.y0 + (i + .5) * h};
function pintarPlantas() {
  const c = caja(), g = lienzo($("lienzo"), c.W, c.H), {x0, x1, y0, y1, m, chico} = c, w = (x1 - x0) / NP, h = (y1 - y0) / G.length, mx = mayor(), tam = chico ? 12 : 13.5, sel = anio === null ? -1 : anio - P0;
  g.fillStyle = "#fff"; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (let i = 0; i < NP; i++) {if (i === sel || i % 2) {g.fillStyle = i === sel ? "#E3EAF0" : "#F3F6F8"; g.fillRect(x0 + i * w, y0, w, y1 - y0)} if (!chico || i % 6 === 0) g.letra(w < 34 ? `${String(P0 + i).slice(chico ? 0 : 2)}` : P0 + i, chico && i === NP - 1 ? x1 : x0 + (i + .5) * w, y1 + 17, chico && i === NP - 1 ? "right" : "center", i === sel ? 500 : 400, i === sel ? "#13233A" : "#43526A", tam)}
  const rm = Math.min(h * .44, w * (chico ? 1.1 : .72), 26), R = v => 1.4 + (rm - 1.4) * Math.sqrt(v / mx);
  G.forEach((p, i) => {
    const y = filaY(c, i), si = planta === p, q = map.project([p.x, p.y]); g.globalAlpha = planta && !si ? .35 : 1;
    if (i) g.raya(x0, y - h / 2, x1, y - h / 2, "#DCE2E8");
    // Del punto del mapa a su fila
    if (q.x > 0 && q.x < m) {g.beginPath(); g.moveTo(q.x, q.y); g.bezierCurveTo(m - 6, q.y, m - 26, y, m + (chico ? 6 : 10), y); g.strokeStyle = si ? "#13233A" : "#6E7D90"; g.lineWidth = si ? 1.6 : .9; g.stroke()}
    if (chico) g.letra(p.n, x0 + 2, y - h / 2 + 14, "left", 500, "#13233A", 12.5); else {g.letra(p.n, m + 16, y - 1, "left", 500, "#13233A", 15.5); g.letra(p.r, m + 16, y + 16, "left", 400, "#43526A", 13.5)}
    p.v[carga].forEach((o, k) => {if (!o) return; const x = x0 + (k + .5) * w, yy = y + (chico ? 6 : 0); if (o.raro) {g.setLineDash([3, 3]); g.disco(x, yy, rm * .8, null, "#C2412D", 1.6); g.setLineDash([])} else {g.globalAlpha *= sel < 0 || sel === k ? 1 : .55; g.disco(x, yy, R(o.v), ORO, "#fff"); g.globalAlpha = planta && !si ? .35 : 1}});
  });
  g.globalAlpha = 1;
  const p = $("pista"); if (!chico) {p.style.left = x0 + "px"; p.style.right = c.W - x1 + "px"} else p.style.left = p.style.right = "";
}
function donde(ev) {
  const r = $("escena").getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, c = caja(); if (!listo || x > c.x1 + 4) return null;
  if (enRio()) {const h = toca.find(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h); if (h) return {x, y, hito: h.i}; if (x < c.x0 || y < c.y0 || y > c.y1 + 22) return null; const t = tiras(c), a = A0 + (x - c.x0) / (c.x1 - c.x0) * (A1 - A0); return {x, y, a: Math.min(2025, Math.floor(a)), t: a, enCisnes: y <= t.cb, c, tr: t}}
  if (y < c.y0 || y > c.y1 + 22 || x < c.m) return null; return {x, y, a: x < c.x0 ? null : P0 + Math.min(NP - 1, Math.floor((x - c.x0) / (c.x1 - c.x0) * NP)), p: G[Math.min(G.length - 1, Math.max(0, Math.floor((y - c.y0) / (c.y1 - c.y0) * G.length)))]};
}
$("toque").addEventListener("pointermove", ev => {
  if (ev.pointerType === "touch") return; const q = donde(ev); $("toque").style.cursor = q ? "pointer" : ""; if (!q) {raton = null; ocultar(); return dibujar()}
  if (!enRio()) return nota(q.x, q.y, notaPla(q.p, q.a ?? 2024));
  if (q.hito !== undefined) {raton = null; dibujar(); return nota(q.x, q.y, `<b>${HITOS[q.hito][3]}</b>${HITOS[q.hito][2]}`)}
  raton = {x: q.x}; dibujar();
  if (q.enCisnes) {const i = Math.floor((q.t - 2000) * 12); return i >= 0 && i < C.length ? nota(q.x, q.y, `<b>${N(C[i])} cisnes</b>${MESES[i % 12]} de ${2000 + Math.floor(i / 12)}`) : nota(q.x, q.y, "<b>Sin censo</b>El registro usado parte en 2000")}
  const v = [0, 1].map(l => muestras(l, med, w => w.a === q.a)); nota(q.x, q.y, `<b>${MEDIDAS[med].n}, ${q.a}</b>${[1, 0].map(l => `${LADO[l].n}, ${v[l].length ? `mediana de ${cifra(mediana(v[l]))}` : "sin muestras"}`).join("<br>")}`);
});
$("toque").addEventListener("pointerleave", () => {raton = null; ocultar(); dibujar()});
$("toque").addEventListener("click", ev => {const q = donde(ev); if (!q) return; if (q.hito !== undefined) return verHito(q.hito); if (!enRio()) return verPlanta(q.p); ponerAnio(anio === q.a ? null : q.a)});

// ---------- Textos ----------
function textos() {ponerTextos(); vestir()}
function ponerTextos() {
  ponerRiesgo(enRio() ? MEDIDAS[med].k : "plantas");
  const M = MEDIDAS[med], rio = enRio();
  if (rio) {
    const ruc = E.find(e => e.n === "Rucaco").s[med], antes = ruc.filter(w => w.t < PARTIDA).map(w => w.v), des = ruc.filter(w => w.t >= PARTIDA).map(w => w.v), arr = muestras(0, med);
    if (anio === null) {
      $("titulo").textContent = "Los cisnes y el agua del río Cruces";
      $("lectura").textContent = `En Rucaco, la primera estación río abajo de la planta de celulosa, ${M.k === "conductividad" ? "la" : "el"} ${M.n.toLowerCase()} tenía una mediana de ${cifra(mediana(antes))} antes de 2004 y de ${cifra(mediana(des))} desde entonces. ${M.k === "sulfato" ? `Río arriba de la planta es de ${cifra(mediana(arr))} o menos, porque muchas muestras quedan bajo lo que el laboratorio puede medir.` : `Río arriba de la planta es de ${cifra(mediana(arr))}.`} Los cisnes del santuario pasaron de un promedio de ${N(cisAnio(2003))} en 2003 a ${N(cisAnio(2005))} en 2005, llegaron a ${N(Math.max(...C))} en mayo de 2020 y promediaron ${N(cisAnio(2025))} en 2025.`;
    } else {
      const c = cisAnio(anio), v = [0, 1].map(l => muestras(l, med, w => w.a === anio)); $("titulo").textContent = `El río Cruces en ${anio}`;
      $("lectura").textContent = `${c === null ? "El censo usado parte en 2000." : `El santuario tuvo en promedio ${N(c)} cisnes al mes.`} ${v[1].length ? `${M.n} río abajo de la planta, mediana de ${cifra(mediana(v[1]))} en ${v[1].length} ${v[1].length === 1 ? "muestra" : "muestras"}.` : `Sin muestras de ${M.n.toLowerCase()} en Rucaco ni más abajo.`} ${v[0].length ? `Río arriba, ${cifra(mediana(v[0]))} en ${v[0].length}.` : "Río arriba no se midió."}`;
      if (anio < 2004) $("lectura").textContent = $("lectura").textContent.replace("río abajo de la planta", "en Rucaco, antes de que existiera la planta").replace("Río arriba no se midió.", "");
    }
    $("leyenda").innerHTML = `<div class="puntos">${LADO.map(l => `<span><i style="background:${l.c}"></i>${l.n}</span>`).join("")}<span><i style="background:#fff;box-shadow:inset 0 0 0 1.5px #43526A"></i>Bajo lo medible</span></div><small>El tamaño en el mapa sigue la mediana de ${M.n.toLowerCase()}.</small>`;
  } else {
    const a = anio ?? 2024, K = CARGAS[carga], v = G.map(p => ({p, w: p.v[carga][a - P0]})).filter(q => q.w && !q.w.raro).sort((x, y) => y.w.v - x.w.v), s = v.reduce((t, q) => t + q.w.v, 0), raros = G.filter(p => p.v[carga][a - P0]?.raro);
    $("titulo").textContent = `Lo que descargan las plantas de celulosa${anio === null ? "" : `, ${anio}`}`;
    $("lectura").textContent = v.length ? `${["", "Una", "Dos", "Tres", "Cuatro", "Cinco", "Seis", "Siete", "Las ocho"][v.length]} ${v.length === 1 ? "planta declaró" : "plantas declararon"} ${TON(s)} toneladas de ${K.n.toLowerCase()} en ${a}. ${v.length > 1 ? `${juntar(v.slice(0, 2).map(q => `${q.p.n} (${TON(q.w.v)})`))} son las que más declararon.` : ""}${raros.length ? ` No se suma ${juntar(raros.map(p => p.n))}, con ${raros.length === 1 ? "un valor" : "valores"} que ${raros.length === 1 ? "parece" : "parecen"} error de declaración.` : ""} Donde falta un círculo, el registro no trae el dato.` : `El registro no trae ${K.n.toLowerCase()} para ${a}.`;
    const mx = mayor(), ref = [mx, mx / 10].map(q => {const e = 10 ** Math.floor(Math.log10(q)); return Math.floor(q / e) * e});
    $("leyenda").innerHTML = `<b>${K.n}, toneladas por año</b><div class="puntos">${ref.map((q, i) => `<span><i style="background:${ORO};width:${[1.3, .55][i]}rem;height:${[1.3, .55][i]}rem"></i>${TON(q)} t</span>`).join("")}<span><i style="background:#fff;border:1.5px dashed #C2412D"></i>Dato dudoso</span></div>`;
  }
  document.querySelectorAll(".modos button").forEach(b => b.setAttribute("aria-pressed", b.dataset.modo === modo)); $("app").classList.toggle("rio", rio);
  $("caja-medida").hidden = !rio; $("caja-carga").hidden = rio; $("cronologia").hidden = !rio; $("medida").value = med; $("carga").value = carga;
  const r = $("anio"); r.classList.toggle("claro", anio === null); r.min = rio ? A0 : P0; r.max = rio ? 2025 : 2024; r.value = anio ?? r.max; $("anio-n").textContent = anio ?? (rio ? "Todos los años" : "2024"); $("quitar").hidden = anio === null; r.setAttribute("aria-valuetext", anio ?? "Todos los años");
}
function guardar() {
  const p = new URLSearchParams(); if (!enRio()) p.set("plantas", CARGAS[carga].k); else if (med) p.set("medida", MEDIDAS[med].k);
  if (anio !== null) p.set("anio", anio); if (planta) p.set("planta", simple(planta.n)); if (est) p.set("estacion", est.cod); if (panel === "historia") p.set("hito", hito ?? "todos"); vistaEnlace(p);
}
let altoAntes = 0;
function refrescar(ms) {ocultar(); textos(); ficha(); pintar(); const h = $("portada").offsetHeight; if (ms !== undefined || h !== altoAntes && !enRio()) encuadrar(ms || 0); altoAntes = h; dibujar(); guardar()}
const ponerAnio = a => {anio = a; refrescar()};
const verEst = e => {est = est === e ? null : e; panel = est ? "est" : ""; hito = null; refrescar()};
const verHito = i => {hito = i; est = null; panel = "historia"; refrescar(); $("ficha").querySelector("[data-si]")?.scrollIntoView({block: "nearest"})};
const verPlanta = p => {planta = planta === p ? null : p; panel = planta ? "planta" : ""; refrescar()};
const cerrarFicha = () => {est = planta = hito = null; panel = ""; refrescar()};
const ponerModo = m => {modo = m; anio = est = planta = hito = null; panel = ""; refrescar(0)};

// ---------- Ficha ----------
function ejes(W, H, x0, y1, marcas, Yf, xs) {return marcas.map(v => `<line x1="${x0}" x2="${W - 4}" y1="${Yf(v)}" y2="${Yf(v)}" stroke="#E1E6EB"/><text x="${x0 - 5}" y="${Yf(v) + 4}" text-anchor="end">${v < 1 && v > 0 ? D(v, v < .1 ? 2 : 1) : N(v)}</text>`).join("") + xs.map(([x, t]) => `<text x="${Math.min(x, W - 14)}" y="${H - 5}" text-anchor="middle">${t}</text>`).join("")}
function ficha() {
  const f = $("ficha"); f.hidden = !panel; $("app").classList.toggle("con-ficha", !!panel); if (!panel) return; const arriba = f.scrollTop, W = 350, H = 200;
  if (panel === "historia") f.innerHTML = `<button class="cerrar">Cerrar</button><h2>Lo que pasó en el río</h2><p class="sub">Los hechos, con su fuente. Que dos cosas coincidan en el tiempo no prueba que una cause la otra.</p><ul class="hitos">${HITOS.map((h, i) => `<li ${hito === i ? "data-si" : ""}><button data-h="${i}" aria-expanded="${hito === i}"><span>${Math.floor(h[0])}</span><span>${h[3]}</span></button>${hito === i ? `<div class="cuerpo"><p>${h[4]}</p><p class="fuentes">${h[2]}. Fuente, <a href="${h[6]}">${h[5]}</a>.</p></div>` : ""}</li>`).join("")}</ul>`;
  else if (panel === "est") {
    const M = MEDIDAS[med], v = est.s[med], rige = est.t === 1 || est.i === 1, top = Math.max(rige ? M.norma * 1.15 : M.paso, Math.min(M.tope, Math.max(...v.map(w => w.v)) * 1.05)), Y = q => 174 - Math.min(q, top) / top * 162, Xx = t => 40 + (t - A0) / (A1 - A0) * (W - 46), mm = Array.from({length: 12}, (_, k) => mediana(v.filter(w => +w.f.slice(5, 7) === k + 1 && w.a >= 2005).map(w => w.v)));
    const sec = v.filter(w => w.a >= 2005 && [1, 2, 3, 4].includes(+w.f.slice(5, 7))).map(w => w.v), llu = v.filter(w => w.a >= 2005 && [6, 7, 8, 9].includes(+w.f.slice(5, 7))).map(w => w.v), fuera = v.filter(w => w.v > top).length;
    f.innerHTML = `<button class="cerrar">Cerrar</button><h2>${est.n}</h2><p class="sub">Río Cruces. ${LADO[est.t].n}. ${v.length} muestras de ${M.n.toLowerCase()}, de ${v[0].a} a ${v.at(-1).a}.</p>
      <h3>${M.n}, cada muestra</h3><svg class="serie" viewBox="0 0 ${W} ${H}" role="img" aria-label="${M.n} en cada muestra">${ejes(W, H, 40, 174, Array.from({length: Math.floor(top / M.paso) + 1}, (_, i) => i * M.paso), Y, [1990, 2000, 2010, 2020].map(a => [Xx(a), a]))}${rige ? `<line x1="40" x2="${W - 4}" y1="${Y(M.norma)}" y2="${Y(M.norma)}" stroke="#13233A" stroke-dasharray="5 4"/>` : ""}${v.map(w => `<circle cx="${Xx(w.t).toFixed(1)}" cy="${Y(w.v).toFixed(1)}" r="3" fill="${w.bajo ? "#fff" : LADO[est.t].c}" stroke="${w.bajo ? LADO[est.t].c : "#fff"}" stroke-width="${w.bajo ? 1.1 : .6}"/>`).join("")}</svg>
      <p class="fuentes">En ${M.u}. ${rige ? `La línea cortada es el límite que rige desde 2025, ${M.norma}.` : "En este tramo no rige el límite del gráfico principal."} Los vacíos quedaron bajo lo que el laboratorio podía medir.${fuera ? ` ${fuera} ${fuera === 1 ? "muestra sale" : "muestras salen"} de la escala y ${fuera === 1 ? "queda" : "quedan"} en el borde.` : ""}</p>
      ${sec.length > 3 && llu.length > 3 ? `<h3>Cambia con el caudal</h3><p>Entre enero y abril la mediana es de ${cifra(mediana(sec))}. Entre junio y septiembre, con más lluvia, es de ${cifra(mediana(llu))}. ${est.t === 1 ? "Con menos agua en el río, una misma descarga queda menos diluida." : ""}</p>` : ""}
      ${est.t === 2 ? "<p>Aquí llega la marea. El agua salobre sube las sales, así que esta estación no se compara con las demás.</p>" : ""}<p>${M.e}</p>`;
  } else {
    const p = planta, K = CARGAS[carga], v = p.v[carga], ok = v.filter(w => w && !w.raro).map(w => w.v), top = Math.max(...ok, 1e-6) * 1.05, Y = q => 174 - Math.min(q, top) / top * 158, w = (W - 50) / NP, e = 10 ** Math.floor(Math.log10(top)), paso = top / e > 5 ? 2 * e : top / e > 2 ? e : e / 2, u = ultimo(p), raros = v.map((q, i) => q?.raro ? `${P0 + i} (${TON(q.v)} t)` : "").filter(Boolean);
    f.innerHTML = `<button class="cerrar">Cerrar</button><h2>Planta ${p.n}</h2><p class="sub">Comuna de ${p.com}. Descarga ${p.r === "Mar" ? "al mar" : p.r === "Cuenca del Biobío" ? "en la cuenca del Biobío" : p.r.replace("Río", "al río")}.</p>
      <h3>${K.n}, toneladas declaradas</h3>${ok.length ? `<svg class="serie" viewBox="0 0 ${W} ${H}" role="img" aria-label="${K.n} declarado por año">${ejes(W, H, 46, 174, Array.from({length: Math.floor(top / paso) + 1}, (_, i) => i * paso), Y, [2006, 2012, 2018, 2024].map(a => [46 + (a - P0 + .5) * w, a]))}${v.map((q, i) => q ? q.raro ? `<rect x="${46 + i * w + 1.5}" y="12" width="${w - 3}" height="162" fill="none" stroke="#C2412D" stroke-dasharray="3 3"/>` : `<rect x="${46 + i * w + 1.5}" y="${Y(q.v)}" width="${w - 3}" height="${174 - Y(q.v)}" fill="${ORO}" opacity="${anio === null || anio - P0 === i ? 1 : .45}"/>` : "").join("")}</svg>` : `<p>El registro no trae ${K.n.toLowerCase()} para esta planta.</p>`}
      ${raros.length ? `<p class="fuentes">Dato dudoso en ${juntar(raros)}. Es más de cinco veces lo declarado en los años vecinos.</p>` : ""}
      <h3>Declarado en 2024</h3><dl class="datos">${CARGAS.map((k, i) => `<dt>${k.n}</dt><dd>${p.v[i][NP - 1] ? TON(p.v[i][NP - 1].v) + " t" : "Sin dato"}</dd>`).join("")}</dl>
      ${p.n === "Valdivia" ? `<button class="boton" data-modo="rio">Ver el río Cruces</button>` : ""}<p class="fuentes" style="margin-top:1rem">Toneladas que la planta informa a la autoridad. Dependen de la concentración y del volumen, así que no dicen por sí solas cuánto cambia el agua que las recibe.</p>`;
  }
  f.scrollTop = arriba;
}

// ---------- Tablas ----------
function tabla() {
  $("tabla-a").tBodies[0].innerHTML = Array.from({length: 2025 - A0 + 1}, (_, i) => {const a = 2025 - i, c = cisAnio(a), m = c === null ? null : C.slice((a - 2000) * 12, (a - 2000) * 12 + 12); return `<tr data-a="${a}"><td><button>${a}</button></td><td>${c === null ? "" : N(c)}</td><td>${m ? `${N(Math.min(...m))} a ${N(Math.max(...m))}` : ""}</td>${MEDIDAS.flatMap((M, k) => [0, 1].map(l => {const v = muestras(l, k, w => w.a === a); return `<td>${v.length ? `${D(mediana(v), M.dec)} (${v.length})` : ""}</td>`})).join("")}</tr>`}).join("");
}

// ---------- Arranque ----------
$("medida").innerHTML = MEDIDAS.map((m, i) => `<option value="${i}">${m.n}</option>`).join(""); $("carga").innerHTML = CARGAS.map((m, i) => `<option value="${i}">${m.n}</option>`).join("");
$("docs").innerHTML = FUENTES.map(f => `<li><a href="${f[1]}">${f[0]}</a></li>`).join(""); $("medidas").innerHTML = MEDIDAS.map(m => `<p><b>${m.n}.</b> ${m.e}</p>`).join("");
{
  const r = E.find(e => e.n === "Rucaco").s[0], CIF = {muestras: E.reduce((s, e) => s + e.s.reduce((t, v) => t + v.length, 0), 0), antes: r.filter(w => w.t < PARTIDA).length, despues: r.filter(w => w.t >= PARTIDA).length, raros: G.reduce((s, p) => s + p.v.reduce((t, v) => t + v.filter(w => w?.raro).length, 0), 0), declaraciones: G.reduce((s, p) => s + p.v.reduce((t, v) => t + v.filter(Boolean).length, 0), 0)};
  document.querySelectorAll("[data-c]").forEach(e => {e.textContent = N(CIF[e.dataset.c])});
}
document.addEventListener("click", ev => {
  const fila = ev.target.closest("tr[data-a]"); if (fila) {$("v-anios").close(); modo = "rio"; planta = null; panel = ""; anio = +fila.dataset.a; return refrescar(0)}
  const b = ev.target.closest("button"); if (!b) return;
  if (b.dataset.modo) ponerModo(b.dataset.modo);
  else if (b.dataset.h) {const i = +b.dataset.h; hito = hito === i ? null : i; refrescar(); $("ficha").querySelector(`[data-h="${i}"]`)?.focus({preventScroll: true})}
  else if (b.id === "cronologia") {panel = panel === "historia" ? "" : "historia"; est = hito = null; refrescar()}
  else if (b.id === "quitar") {ponerAnio(null); $("anio").focus({preventScroll: true})}
  else if (b.dataset.vista) {tabla(); $("v-" + b.dataset.vista).showModal()}
  else if (b.classList.contains("cerrar")) {const d = b.closest("dialog"); d ? d.close() : cerrarFicha()}
  else if (b.id === "mas" || b.id === "menos") map?.[b.id === "mas" ? "zoomIn" : "zoomOut"]();
  else if (b.id === "todo") encuadrar(700);
  else if (b.id === "lamina" && listo) {const c = caja(); hacerLamina(c.chico ? 0 : Math.max(0, c.y0 - 50), c.f ? c.x1 + 20 : c.W, `${enRio() ? "Datos de la Dirección General de Aguas y de los censos del santuario." : "Datos del Registro de Emisiones y Transferencias de Contaminantes."} Cauces de la BCN. Nadir, Camilo López Barra.`, `nadir-celulosa-${enRio() ? "rio-cruces-" + MEDIDAS[med].k : "plantas-" + CARGAS[carga].k}${anio === null ? "" : "-" + anio}.png`)}
  else if (b.id === "csv-c") csv([["anio", "mes", "cisnes"], ...C.map((v, i) => [2000 + Math.floor(i / 12), i % 12 + 1, v])], "nadir-cisnes-rio-cruces.csv");
  else if (b.id === "csv-m") csv([["estacion", "tramo", "latitud", "longitud", "fecha", "medida", "unidad", "bajo_limite", "valor"], ...E.flatMap(e => MEDIDAS.flatMap((m, k) => e.s[k].map(w => [e.n, LADO[e.t].n, e.y, e.x, w.f, m.n, m.u, w.bajo ? "si" : "no", w.v])))], "nadir-agua-rio-cruces.csv");
  else if (b.id === "csv-p") csv([["planta", "comuna", "receptor", "latitud", "longitud", "anio", "contaminante", "toneladas", "dudoso"], ...G.flatMap(p => CARGAS.flatMap((k, i) => p.v[i].flatMap((w, a) => w ? [[p.n, p.com, p.r, p.y, p.x, P0 + a, k.n, w.v, w.raro ? "si" : "no"]] : [])))], "nadir-descargas-celulosa.csv");
});
$("medida").addEventListener("change", ev => {med = +ev.target.value; refrescar()}); $("carga").addEventListener("change", ev => {carga = +ev.target.value; refrescar()}); $("anio").addEventListener("input", ev => ponerAnio(+ev.target.value));
addEventListener("keydown", ev => {if (ev.key === "Escape" && panel && !document.querySelector("dialog[open]")) cerrarFicha()});
const leerEnlace = () => {
  const p = new URLSearchParams(location.hash.slice(1)), i = (l, k) => Math.max(0, l.findIndex(q => q.k === k)); modo = p.has("plantas") ? "plantas" : "rio"; carga = i(CARGAS, p.get("plantas")); med = i(MEDIDAS, p.get("medida"));
  const a = +p.get("anio"); anio = Number.isInteger(a) && a >= (enRio() ? A0 : P0) && a <= (enRio() ? 2025 : 2024) ? a : null; planta = !enRio() && G.find(q => simple(q.n) === p.get("planta")) || null; est = enRio() && E.find(e => e.cod === p.get("estacion")) || null;
  hito = null; panel = planta ? "planta" : est ? "est" : ""; if (enRio() && p.has("hito")) {panel = "historia"; est = null; hito = HITOS[p.get("hito")] ? +p.get("hito") : null}
};
leerEnlace(); textos(); ficha(); altoAntes = $("portada").offsetHeight;
new ResizeObserver(() => {if (!listo) return; map.resize(); encuadrar(0); dibujar()}).observe($("escena"));
addEventListener("hashchange", () => {leerEnlace(); refrescar(0)});
conFuente(() => {try {iniciar()} catch (e) {sinMapa()}});
