"use strict";
const $ = id => document.getElementById(id);
const F = (v, n) => v.toLocaleString("es-CL", {minimumFractionDigits: n, maximumFractionDigits: n}), N = v => F(Math.round(v), 0);
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const movil = matchMedia("(max-width:860px),(max-aspect-ratio:1/1)"), quieto = matchMedia("(prefers-reduced-motion:reduce)");
const T0 = Date.UTC(1960, 0, 1), anioDe = d => new Date(T0 + d * 864e5).getUTCFullYear();
const A0 = 1965, A1 = +DATA.ultima.slice(0, 4), NA = A1 - A0 + 1, IM = Object.fromEntries(DATA.medidas.map((m, i) => [m, i]));

// ---------- Datos ----------
const E = DATA.estaciones.map((e, i) => {let s = 0; const dias = e.d.map(q => s += q), f = dias.map(q => new Date(T0 + q * 864e5)); return {...e, i, dias, s: DATA.ssub[e.q][0], a: f.map(q => q.getUTCFullYear()), l: f.map(q => q.getUTCFullYear() * 12 + q.getUTCMonth()), v: e.v.map(c => c ? c.split(",").map(q => q === "" ? null : +q) : e.d.map(() => null))}});
const CIEGO = Object.fromEntries(DATA.medidas.map(m => [m, new Set(DATA.ciego[m] || [])]));
const mitad = v => v < 0 ? -v / 2 : v;
// Mediana con valores bajo el límite de detección. Devuelve null si no se puede saber.
function med(l, m) {
  if (!l.length) return null; const s = [...l].sort((a, b) => mitad(a) - mitad(b)), n = s.length, c = n % 2 ? [s[n >> 1]] : [s[n / 2 - 1], s[n / 2]];
  if (m !== "ph" && c.some(v => v < 0 && -v > MEDIDAS[m].norma)) return null;
  return c.reduce((p, q) => p + mitad(q), 0) / c.length;
}
const clase = (v, m = md) => m === "ph" ? ACIDO.filter(l => v < l).length : VECES.filter(k => v / MEDIDAS[m].norma > k).length;
const cache = {}, MIN = t => t === 1 ? 1 : 3, orden = m => (p, q) => m === "ph" ? p - q : q - p;
// Cada grupo guarda todas las muestras y aparte las de meses en que el laboratorio sí podía medir bajo la norma
function resumen(g, m, n) {
  if (g.b.length >= n) return {v: med(g.b, m), n: g.b.length}; if (g.t.length >= n) return {v: med(g.t, m), n: g.t.length}; return {v: null, n: 0};
}
function grupos(m) {
  return cache["g" + m] ||= E.map(e => {const g = Array.from({length: NA}, () => ({t: [], b: []})); e.v[IM[m]].forEach((v, i) => {if (v === null || e.a[i] < A0) return; const q = g[e.a[i] - A0]; q.t.push(v); if (!CIEGO[m].has(e.l[i])) q.b.push(v)}); return g});
}
function serie(m) {
  const k = m + tp; if (cache[k]) return cache[k];
  const anual = cache["a" + m] ||= grupos(m).map(g => ({g, m: g.map(q => resumen(q, m, 1).v)})), mios = E.filter(e => e.t === tp).map(e => e.i), hay = (i, y) => anual[i].g[y].t.length > 0;
  const con = Array.from({length: NA}, (_, y) => mios.filter(i => anual[i].m[y] !== null).length), pide = tp ? 15 : 60, fin = A0 + Math.max(con.findLastIndex(n => n >= pide), con.findLastIndex(n => n >= 5) - (con.some(n => n >= pide) ? NA : 0));
  const desde = 2005, largo = fin - desde + 1, comp = mios.filter(i => {let n = 0; for (let y = desde; y <= fin; y++) n += hay(i, y - A0); return n >= largo * .8});
  const pct = Array.from({length: NA}, (_, y) => {const l = comp.filter(i => hay(i, y)), c = l.map(i => anual[i].m[y]).filter(v => v !== null); return {n: c.length, p: c.length >= 20 && c.length >= l.length * .95 ? c.filter(v => clase(v, m) > 0).length / c.length * 100 : null}});
  if (comp.length < Math.max(...con) * .15) pct.forEach(q => q.p = null);
  return cache[k] = {anual, con, fin, comp, pct, desde};
}
const vent = {};
function ventana(m, a) {const k = m + a; return vent[k] ||= grupos(m).map((g, i) => {const w = g.slice(Math.max(0, a - 4 - A0), a - A0 + 1); return resumen({t: w.flatMap(q => q.t), b: w.flatMap(q => q.b)}, m, MIN(E[i].t))})}
const franjas = {};
function franja(m, paso) {
  const k = m + paso + "t" + tp; if (franjas[k]) return franjas[k]; const r = new Map(), {anual} = serie(m), peor = (a, b) => a === null ? b : b === null ? a : m === "ph" ? Math.min(a, b) : Math.max(a, b);
  E.forEach((e, i) => {if (e.t !== tp) return; const b = Math.floor(e.y / paso); let f = r.get(b); if (!f) r.set(b, f = Array.from({length: NA}, () => [null, -1])); anual[i].m.forEach((v, y) => {const p = peor(f[y][0], v); if (p !== f[y][0]) f[y] = [p, i]})});
  return franjas[k] = r;
}

// ---------- Estado ----------
let tp = 0, sb = "", pg = 0, md = "cu", modo = "pais", cu = "043", a = A1, elegida = null, map = null, listo = false, reloj = 0, raton = null, fija = false;
const dec = (v, m = md) => m === "ph" ? F(v, 1) : v >= 100 ? N(v) : v >= 1 ? F(v, 1) : v >= .1 ? F(v, 2) : F(v, 3), con = (v, m = md) => dec(v, m) + (MEDIDAS[m].u ? "\u00a0" + MEDIDAS[m].u : "");
const corto = m => MEDIDAS[m].c || MEDIDAS[m].n, bajo = m => m === "ph" ? "pH" : corto(m).toLowerCase(), nombreC = k => CUENCAS[k] || "Otra cuenca";
const periodo = () => `${a - 4} a ${a}`, peorV = l => l.reduce((p, q) => (md === "ph" ? q.v < p.v : q.v > p.v) ? q : p);
const conDato = () => ventana(md, a).map((q, i) => ({...q, i})).filter(q => q.v !== null && E[q.i].t === tp);
const deCuenca = (k, t = tp) => E.filter(e => e.k === k && e.t === t), enSub = e => !sb || (sb[0] === "s" ? e.s === +sb.slice(1) : e.q === +sb.slice(1)), foco = () => deCuenca(cu).filter(enSub), sinSaber = l => {const w = ventana(md, a); return l.filter(e => w[e.i].v === null && w[e.i].n > 0).length};
const MAXF = () => movil.matches ? 14 : Math.max(6, Math.min(16, Math.floor(($("escena").clientHeight - margenes().top - margenes().bottom) / 36)));
function filas() {
  const {anual} = serie(md), l = foco().map(e => {const v = anual[e.i].m.filter(x => x !== null); return {e, n: v.length, r: anual[e.i].m.slice(2015 - A0).some(x => x !== null), p: v.length ? (md === "ph" ? -Math.min(...v) : [...v].sort((x, y) => y - x)[Math.min(1, v.length - 1)]) : null}}).filter(q => q.n).sort((x, y) => y.r - x.r || y.p - x.p).map(q => q.e);
  const t = MAXF(), n = Math.max(1, Math.ceil(l.length / t)); if (elegida && fija) {const i = l.indexOf(elegida); if (i >= 0) pg = Math.floor(i / t); fija = false} pg = Math.min(pg, n - 1);
  return {f: l.slice(pg * t, (pg + 1) * t).sort((x, y) => y.z - x.z), total: l.length, t, n};
}
function ranking() {
  const g = {}; for (const q of conDato()) (g[E[q.i].k] ||= []).push(q);
  return Object.entries(g).map(([k, l]) => ({k, n: l.length, s: l.filter(q => clase(q.v) > 0).length, p: peorV(l)})).filter(q => CUENCAS[q.k]).sort((x, y) => (md === "ph" ? x.p.v - y.p.v : y.p.v - x.p.v));
}

// ---------- Mapa ----------
const punto = (c, p) => ({type: "Feature", properties: p, geometry: {type: "Point", coordinates: c}}), fc = f => ({type: "FeatureCollection", features: f});
function estilo() {
  const s = {version: 8, sources: {}, layers: []}, geo = (id, data) => {s.sources[id] = {type: "geojson", data, tolerance: .2}}, capa = (id, type, source, paint, layout = {}, o = {}) => s.layers.push({id, type, ...(source ? {source} : {}), paint, layout, ...o}), z = (...p) => ["interpolate", ["linear"], ["zoom"], ...p];
  capa("fondo", "background", null, {"background-color": "#97B8CB"});
  RELIEVE.forEach((r, i) => {s.sources["rel" + i] = {type: "image", url: r.url, coordinates: r.c}; capa("rel" + i, "raster", "rel" + i, {"raster-fade-duration": 0}, {}, rangoRelieve(r))});
  geo("vecinos", BASE.vecinos); capa("vecinos", "fill", "vecinos", {"fill-color": "#E9EDF0", "fill-opacity": .72, "fill-antialias": false});
  geo("regiones", BASE.regiones); capa("tierra", "fill", "regiones", {"fill-color": "#EDF0EE", "fill-antialias": false, "fill-opacity": z(6, 0, 8.5, .8)}, {}, {minzoom: 6});
  geo("rios", BASE.rios); capa("rios", "line", "rios", {"line-color": "#6FA6C2", "line-width": z(3, .35, 6, 1, 9, 2.4), "line-opacity": z(3, .7, 6, 1)}, {"line-join": "round"});
  geo("lagos", BASE.lagos); capa("lagos", "fill", "lagos", {"fill-color": "#A9C7D7"});
  capa("costa", "line", "regiones", {"line-color": "#5B6B80", "line-width": z(3, .3, 9, 1.1), "line-opacity": z(3, .12, 6, .7)});
  geo("est", fc([])); const cl = ["get", "c"], r = (p, q) => ["interpolate", ["linear"], cl, -1, p * .6, 0, p, 5, q], vacio = ["<", cl, 0];
  capa("est", "circle", "est", {"circle-radius": z(3, r(1.7, 6.5), 6, r(3.4, 11), 9, r(6, 17)), "circle-color": ["match", cl, ...COLOR.flatMap((c, i) => [i, c]), "rgba(255,255,255,.6)"], "circle-stroke-color": ["case", vacio, "#5B6B80", "#fff"], "circle-stroke-width": ["case", vacio, .5, .9], "circle-opacity": ["case", ["==", ["get", "f"], 1], .28, .95], "circle-stroke-opacity": ["case", ["==", ["get", "f"], 1], .3, 1]}, {"circle-sort-key": cl});
  capa("eleg", "circle", "est", {"circle-radius": 15, "circle-color": "rgba(0,0,0,0)", "circle-stroke-color": "#0B1A2E", "circle-stroke-width": 2.5}, {}, {filter: ["==", ["get", "i"], -1]});
  geo("ciudades", BASE.ciudades); const filtro = {filter: ["<=", ["get", "r"], ["step", ["zoom"], 3, 4, 5, 5.4, 6, 6.4, 7, 7.4, 8]]};
  capa("ciudades", "symbol", "ciudades", {"text-color": "#13233A", "text-halo-color": "rgba(255,255,255,.9)", "text-halo-width": 1.5}, {"text-font": ["Jost"], "text-size": z(3, 12, 8, 15), "text-field": ["get", "n"], ...nombres(), "text-max-width": 7, "symbol-sort-key": ["get", "r"]}, filtro);
  return s;
}
function pintar() {
  if (!listo) return; const v = ventana(md, a); map.getSource("est").setData(fc(E.filter(e => e.t === tp).map(e => punto([e.x, e.y], {i: e.i, c: v[e.i].v === null ? -1 : clase(v[e.i].v), f: modo === "cuenca" && (e.k !== cu || !enSub(e)) ? 1 : 0}))));
}
function margenes() {if (movil.matches) return {top: 26, bottom: modo === "pais" ? 92 : 26}; const p = $("portada"); return {top: p.offsetTop + p.offsetHeight + 32, bottom: modo === "pais" ? 176 : 96}}
function encuadrar(ms = 900) {
  if (!listo) return; let cam;
  if (modo === "pais") {
    const p = margenes(), H = $("mapa").clientHeight, my = l => Math.log(Math.tan(Math.PI / 4 + l * Math.PI / 360)), y0 = my(-17.2), y1 = my(-55.1), esc = (H - p.top - p.bottom) / (y0 - y1), cy = (y0 + y1) / 2 + (p.top - p.bottom) / 2 / esc;
    cam = {center: [-71.3, (2 * Math.atan(Math.exp(cy)) - Math.PI / 2) * 180 / Math.PI], zoom: Math.log2(esc * 2 * Math.PI / 512)};
  } else {
    const l = foco().length ? foco() : E.filter(e => e.k === cu), x = l.map(e => e.x), y = l.map(e => e.y), b = [[Math.min(...x) - .05, Math.min(...y) - .05], [Math.max(...x) + .05, Math.max(...y) + .05]];
    cam = map.cameraForBounds(b, {padding: movil.matches ? 26 : {top: 150, bottom: 80, left: 38, right: 44}, maxZoom: 10});
  }
  if (quieto.matches || !ms) map.jumpTo(cam); else map.easeTo({...cam, duration: ms});
}
function iniciar() {
  map = new maplibregl.Map({container: "mapa", style: estilo(), center: [-71.3, -38], zoom: 3, minZoom: 1.2, maxZoom: 11, attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false, maxPitch: 0, fadeDuration: quieto.matches ? 0 : 150, canvasContextAttributes: {preserveDrawingBuffer: !movil.matches}, maxBounds: [[-179, -80], [40, 60]], renderWorldCopies: false, cooperativeGestures: movil.matches, locale: {"CooperativeGesturesHandler.MobileHelpText": "Usa dos dedos para mover el mapa", "CooperativeGesturesHandler.WindowsHelpText": "Usa Ctrl y la rueda para acercar", "CooperativeGesturesHandler.MacHelpText": "Usa ⌘ y la rueda para acercar"}});
  map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation(); window.mapa = map;
  map.on("load", () => {listo = true; map.moveLayer("ciudades"); pintar(); encuadrar(0); if (elegida) map.setFilter("eleg", ["==", ["get", "i"], elegida.i]); dibujar(); document.body.dataset.listo = "1"}); map.on("move", dibujar);
  const cerca = p => {const f = map.queryRenderedFeatures([[p.x - 8, p.y - 8], [p.x + 8, p.y + 8]], {layers: ["est"]}).map(q => E[q.properties.i]), dd = e => {const q = map.project([e.x, e.y]); return Math.hypot(q.x - p.x, q.y - p.y)}; return f.sort((x, y) => dd(x) - dd(y))[0]};
  map.on("mousemove", e => {if (movil.matches) return; const s = cerca(e.point); map.getCanvas().style.cursor = s ? "pointer" : ""; raton = modo === "pais" ? map.unproject(e.point).lat : null; dibujar(); if (!s) return ocultar(); const q = ventana(md, a)[s.i]; nota(e.point.x, e.point.y, `<b>${s.n}</b>${nombreC(s.k)}<br>${q.v === null ? "Sin dato suficiente" : `${con(q.v)}, mediana ${periodo()}`}`)});
  map.on("mouseout", () => {raton = null; ocultar(); dibujar()}); map.on("click", e => {const s = cerca(e.point); if (s) elegir(s)});
}

// ---------- Gráficos ----------
function caja() {
  const W = $("escena").clientWidth, H = $("escena").clientHeight, chico = movil.matches, pais = modo === "pais", m = chico && !pais ? 0 : $("mapa").clientWidth, p = margenes();
  return {W, H, m, chico, pais, y0: chico && !pais ? $("mapa").clientHeight + 26 : p.top, y1: H - p.bottom, x0: m + (chico ? (pais ? 34 : 12) : pais ? 52 : 62), x1: W - (chico ? 10 : $("panel").offsetWidth + 26)};
}
const equis = (c, y) => c.x0 + (y - A0) / NA * (c.x1 - c.x0);
let pedido = 0;
const dibujar = () => {if (!pedido) pedido = requestAnimationFrame(() => {pedido = 0; pintarLienzo()})};
function pintarLienzo() {
  if (!listo) return;
  const cv = $("lienzo"), k = devicePixelRatio || 1, c = caja(), g = cv.getContext("2d"), {W, H, m, chico, pais, x0, x1, y0, y1} = c, tinta = "#13233A", gris = "#43526A", s = serie(md), an = (x1 - x0) / NA;
  if (cv.width !== Math.round(W * k) || cv.height !== Math.round(H * k)) {cv.width = Math.round(W * k); cv.height = Math.round(H * k)}
  g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); const tam = chico ? 12 : 13.5;
  const letra = (t, x, y, al = "left", peso = 400, col = gris, tm = tam) => {g.font = `${peso} ${tm}px Jost`; g.textAlign = al; g.fillStyle = col; g.fillText(t, x, y)};
  const recorta = (t, w, tm, peso) => {g.font = `${peso} ${tm}px Jost`; if (g.measureText(t).width <= w) return t; while (t.length > 4 && g.measureText(t + "…").width > w) t = t.slice(0, -1); return t.trimEnd() + "…"};
  const xa = Math.max(x0, equis(c, a - 4)), xb = equis(c, a + 1);
  if (pais) {
    const fn = map.project([-71, -7]).y, ft = map.project([-71, -15]).y; if (ft > 0) {const q = g.createLinearGradient(0, fn, 0, ft); q.addColorStop(0, "#97B8CB"); q.addColorStop(1, "rgba(151,184,203,0)"); g.fillStyle = q; g.fillRect(0, 0, m, ft)}
    const py = l => map.project([-71, l]).y, z = map.getZoom(), paso = z < 4.4 ? .5 : z < 6 ? .25 : .1;
    g.fillStyle = "#fff"; g.fillRect(x0, y0, x1 - x0, y1 - y0); g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
    g.fillStyle = "#EEF2F5"; for (let y = 1970; y <= A1; y += 20) g.fillRect(equis(c, y), y0, an * 10, y1 - y0);
    for (const [b, f] of franja(md, paso)) {const ya = py((b + 1) * paso), h = Math.max(2, py(b * paso) - ya); if (ya > y1 || ya + h < y0) continue; f.forEach(([v], y) => {if (v !== null) {const q = clase(v); g.fillStyle = q ? COLOR[q] : "#C4DAE7"; g.fillRect(x0 + y * an, ya, an + .2, h - .4)}})}
    g.restore();
    const pl = z < 4.4 ? 5 : z < 6 ? 2 : 1; for (let l = -15; l >= -57; l -= pl) {const y = py(l); if (y < y0 + 4 || y > y1 - 2) continue; g.globalAlpha = .55; g.fillStyle = tinta; g.fillRect(x0 - 5, y, 5, 1); g.fillRect(m, y, 5, 1); g.globalAlpha = 1; letra(-l + "°", x0 - 8, y + 4.5, "right")}
    // Porcentaje de estaciones comparables
    const alto = chico ? 30 : 58, base = y1 + (chico ? 68 : 84), mx = Math.max(10, ...s.pct.map(q => q.p || 0));
    s.pct.forEach((q, y) => {if (q.p === null) return; const h = q.p / mx * alto; g.globalAlpha = A0 + y >= s.desde && A0 + y <= s.fin ? 1 : .32; g.fillStyle = COLOR[4]; g.fillRect(x0 + y * an + (chico ? .2 : .8), base - h, an - (chico ? .4 : 1.6), h); g.globalAlpha = 1});
    g.fillStyle = "#9FAEBD"; g.fillRect(x0, base, x1 - x0, 1); const q = s.pct[a - A0]; if (q.p !== null) letra(N(q.p) + " %", Math.min(x1 - 14, xb - an / 2), base - q.p / mx * alto - 5, "center", 500, tinta);
    letra(!s.pct.some(q => q.p !== null) ? (chico ? "Sin % comparable" : "Sin estaciones comparables para un porcentaje") : chico ? "Sobre la norma, %" : `${s.comp.length} ${G().e} comparables, % sobre la norma de riego`, x0, y1 + 16);
    for (let y = 1970; y <= A1; y += 10) letra(y, equis(c, y + .5), base + 16, "center");
    if (raton !== null) {const y = py(raton); if (y > y0 && y < y1) {g.globalAlpha = .5; g.fillStyle = tinta; g.fillRect(0, y, x1, 1); g.globalAlpha = 1}}
  } else {
    const {f} = filas(), alto = (y1 - y0) / Math.max(f.length, 1), cab = Math.min(18, alto * .5), v = ventana(md, a), sello = (n, x, y, r) => {g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = tinta; g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 1.6; g.stroke(); letra(n, x, y + r * .4, "center", 600, "#fff", r * 1.2)};
    if (!chico) f.forEach((e, i) => {const q = map.project([e.x, e.y]), y = y0 + (i + .5) * alto; if (q.x > m || q.y < 0 || q.y > H) return; for (const [w, col, al] of [[3.2, "#fff", .75], [elegida === e ? 2.2 : 1, tinta, elegida === e ? 1 : .5]]) {g.beginPath(); g.moveTo(q.x, q.y); g.bezierCurveTo(q.x + (m - q.x) * .55, q.y, m - (m - q.x) * .2, y, x0 - 36, y); g.strokeStyle = col; g.lineWidth = w; g.globalAlpha = al; g.stroke()} g.globalAlpha = 1});
    f.forEach((e, i) => {
      const y = y0 + i * alto, h = Math.max(6, alto - cab - 5), yy = y + cab; g.fillStyle = "#fff"; g.fillRect(x0, yy, x1 - x0, h);
      s.anual[e.i].m.forEach((q, j) => {if (q !== null) {g.fillStyle = COLOR[clase(q)]; g.fillRect(x0 + j * an, yy, an - .3, h)}}); g.strokeStyle = tinta; g.lineWidth = 1.3; g.strokeRect(xa, yy - .5, xb - xa, h + 1);
      if (!chico) sello(i + 1, x0 - 24, y + alto / 2, 9.5); else sello(i + 1, x0 + 8, y + cab - 9, 7.5);
      const q = v[e.i].v, val = q === null ? "sin dato" : con(q); letra(val, x1, yy - 5, "right", 500, q === null ? "#6B7889" : tinta, chico ? 12.5 : 14); const w = g.measureText(val).width, lx = chico ? 21 : 0;
      letra(recorta(e.n, x1 - x0 - w - 14 - lx, chico ? 12.5 : 14, elegida === e ? 600 : 500), x0 + lx, yy - 5, "left", elegida === e ? 600 : 500, tinta, chico ? 12.5 : 14);
    });
    for (let y = 1970; y <= A1; y += 10) letra(y, equis(c, y + .5), y1 + 16, "center");
    if (!f.length) letra("Aquí no hay datos de esta medida.", x0, y0 + 30, "left", 400, tinta, 16);
    f.map((e, i) => [e, i]).reverse().forEach(([e, i]) => {const q = map.project([e.x, e.y]); if (q.x < m - 5 || chico && q.y < $("mapa").clientHeight - 6) sello(i + 1, q.x, q.y, chico ? 8.5 : 10)});
  }
  if (pais) {g.strokeStyle = tinta; g.lineWidth = 1.4; g.strokeRect(xa, y0, xb - xa, y1 - y0)} letra(periodo(), Math.max(x0 + 38, Math.min(x1 - 38, (xa + xb) / 2)), y0 - 8, "center", 500, tinta, chico ? 13 : 15);
}
function enGrafico(ev) {
  const r = $("escena").getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, c = caja(); if (!listo || x < c.x0 - 40 || x > c.x1 || y < c.y0 - 20 || y > c.H - 8) return null;
  return {x, y, c, anio: Math.max(A0, Math.min(A1, A0 + Math.floor((x - c.x0) / (c.x1 - c.x0) * NA))), dentro: y >= c.y0 && y <= c.y1};
}
let arrastra = false;
$("toque").addEventListener("pointermove", ev => {
  const p = enGrafico(ev); if (!p) {raton = null; ocultar(); return dibujar()} if (arrastra) poner(p.anio); if (ev.pointerType === "touch") return; const s = serie(md);
  if (p.c.pais) {
    raton = p.dentro ? map.unproject([10, p.y]).lat : null; dibujar();
    if (!p.dentro) {const q = s.pct[p.anio - A0]; return nota(p.x, p.y, `<b>${p.anio}</b>${q.p !== null ? `${N(q.p)} % de ${q.n} estaciones comparables` : "Sin porcentaje comparable"}`)}
    const z = map.getZoom(), paso = z < 4.4 ? .5 : z < 6 ? .25 : .1, f = franja(md, paso).get(Math.floor(raton / paso)), q = f && f[p.anio - A0]; $("toque").style.cursor = q && q[1] >= 0 ? "pointer" : "crosshair";
    return nota(p.x, p.y, q && q[1] >= 0 ? `<b>${con(q[0])}</b>${E[q[1]].n}<br>${nombreC(E[q[1]].k)}, mediana de ${p.anio}` : `<b>${F(-raton, 1)}° S, ${p.anio}</b>Sin datos`);
  }
  const {f} = filas(), i = Math.floor((p.y - p.c.y0) / ((p.c.y1 - p.c.y0) / f.length)), e = f[i]; if (!e || !p.dentro) return ocultar(); $("toque").style.cursor = "pointer";
  const q = s.anual[e.i], v = q.m[p.anio - A0], n = q.g[p.anio - A0].t.length; nota(p.x, p.y, `<b>${e.n}</b>${v === null ? `${p.anio}, ${n ? "bajo un límite de detección mayor que la norma" : "sin muestras"}` : `${con(v)} en ${p.anio}, ${n} ${n === 1 ? "muestra" : "muestras"}`}`);
});
$("toque").addEventListener("pointerleave", () => {raton = null; ocultar(); dibujar()});
$("toque").addEventListener("pointerdown", ev => {
  const p = enGrafico(ev); if (!p) return; parar();
  if (!p.c.pais && p.dentro) {const {f} = filas(), al = (p.c.y1 - p.c.y0) / f.length, i = Math.floor((p.y - p.c.y0) / al); if (f[i] && (p.x < p.c.x0 || p.y - p.c.y0 - i * al < Math.min(18, al * .5))) return elegir(f[i])}
  arrastra = ev.pointerType !== "touch"; poner(p.anio);
});
addEventListener("pointerup", () => {if (arrastra) guardar(); arrastra = false});
function nota(x, y, h) {const e = $("nota"); e.innerHTML = h; e.hidden = false; const W = $("escena").clientWidth, H = $("escena").clientHeight, w = e.offsetWidth, q = e.offsetHeight; e.style.left = Math.max(4, x + 16 + w > W ? x - w - 16 : x + 16) + "px"; e.style.top = Math.min(H - q - 8, y + 14) + "px"}
function ocultar() {$("nota").hidden = true}

// ---------- Textos y panel ----------
const sobre = md2 => md2 === "ph" ? "bajo pH 5,5" : "sobre la norma de riego";
const G = () => AGUAS[tp], plural = (n, g = G()) => n === 1 ? g.u : g.e, lista = l => l.join(", ").replace(/, ([^,]*)$/, " y $1"), entre = () => periodo().replace(" a ", " y ");
const nombreSub = v => v[0] === "s" ? DATA.sub[+v.slice(1)][1] : DATA.ssub[+v.slice(1)][1];
function textos() {ponerTextos(); vestir()}
function ponerTextos() {
  ponerRiesgo(md);
  const M = MEDIDAS[md], g = G(), l = conDato(), s = l.filter(q => clase(q.v) > 0), alto = md === "ph" ? "más ácid" + g.f : "más alt" + g.f, art = g.f === "a" ? "La" : "El"; let t;
  if (modo === "pais") {
    $("titulo").textContent = `${M.n} en ${g.en}`; const r = ranking().filter(q => q.s), top = [...r].sort((x, y) => y.s - x.s).slice(0, 3).map(q => nombreC(q.k).replace(/^R(í)/, "r$1")), nose = sinSaber(E.filter(e => e.t === tp));
    t = l.length < 5 ? `Hay muy pocas mediciones de ${bajo(md)} entre ${entre()}. Prueba otro período.` : `Entre ${entre()}, ${s.length} de ${l.length} ${g.e} con datos tuvieron una mediana ${sobre(md)}${s.length ? `, en ${r.length} ${r.length === 1 ? "cuenca" : "cuencas"}` : ""}.${top.length > 1 ? ` Las que más suman son ${lista(top)}.` : ""}`;
    if (nose > l.length * .1) t += ` En otr${g.f}s ${N(nose)} el laboratorio no alcanzó a medir bajo la norma.`;
  } else {
    $("titulo").textContent = sb ? nombreSub(sb) : nombreC(cu); const w = l.filter(q => E[q.i].k === cu && enSub(E[q.i])), u = w.filter(q => clase(q.v) > 0), f = filas(), nose = sinSaber(foco());
    t = w.length ? `Entre ${entre()}, ${u.length} de ${w.length} ${plural(w.length)} ${u.length === 1 && w.length === 1 ? "tuvo" : "tuvieron"} una mediana de ${bajo(md)} ${md === "ph" ? "bajo 5,5" : sobre(md)}. ${art} ${alto} es ${E[peorV(w).i].n}, con ${con(peorV(w).v)}.` : nose ? `En ${nose} ${plural(nose)} el laboratorio no alcanzó a medir ${bajo(md)} bajo la norma entre ${entre()}.` : f.total ? `No hay datos suficientes de ${bajo(md)} entre ${entre()}. Las filas muestran otros años.` : `La base no trae ${bajo(md)} en ${g.en.replace(" de Chile", "")} de esta zona.`;
  }
  $("lectura").textContent = t;
  const lim = md === "ph" ? ["5,5 o más", "4", "menos de 3,5"] : ["bajo la norma", "5 veces", "más de 100"];
  $("leyenda").innerHTML = `<b>${md === "ph" ? "pH, más bajo es más ácido" : `Veces la norma, ${dec(M.norma)} ${M.u}`}</b><div class="rampa">${COLOR.map(q => `<i style="background:${q}"></i>`).join("")}</div><div>${lim.map(q => `<span>${q}</span>`).join("")}</div>`;
  document.querySelectorAll(".modos button").forEach(b => b.setAttribute("aria-pressed", b.dataset.modo === modo)); $("app").className = "en-episodio en-" + modo; $("caja-cuenca").hidden = $("caja-sub").hidden = modo === "pais"; $("todo").textContent = modo === "pais" ? "Centrar Chile" : "Volver a todo Chile";
  if (modo === "cuenca") $("app").style.setProperty("--filas", `${Math.max(12, filas().f.length * 2.7 + 3.5)}rem`);
}
function origen(k, m) {const o = ORIGEN[k], q = o && o[2][m]; return q ? {c: q[0], t: q.slice(2)} : null}
function enlaza(t, u) {return `<p class="fuentes">Fuente <a href="${u}">${t}</a>.</p>`}
function bloqueOrigen() {
  const o = ORIGEN[cu], q = origen(cu, md), x = CONTEXTO[cu], aviso = tp ? `<p class="fuentes">Los estudios tratan sobre todo los ríos de la cuenca.</p>` : ""; let h = `<h3>De dónde viene, ${bajo(md)}</h3>`;
  if (q) h += `<p><b class="cat ${q.c}">${CAT[q.c]}</b> ${q.t}</p>${enlaza(`Informe de la DGA de 2004 sobre ${o[1] || "esta cuenca"}`, `${INFORME}${o[0]}.pdf`)}`;
  else if (o) h += `<p>El <a href="${INFORME}${o[0]}.pdf">informe de la DGA sobre ${o[1] || "esta cuenca"}</a> no explica el origen de esta medida.</p>`;
  if (x) h += `<p>${x[0]}</p>${enlaza(x[1], x[2])}${x[3] ? `<p>${x[3]}</p>${enlaza(x[4], x[5])}` : ""}`;
  if (!o && !x) h += "<p>El estudio de la DGA no tiene un informe para esta cuenca. Aquí se muestra lo medido, sin atribuirle un origen.</p>";
  return h + aviso;
}
function panel() {
  const e = $("panel"), y = e.scrollTop, g = G(), malos = l => {const w = ventana(md, a), c = l.filter(q => w[q.i].v !== null); return {n: c.length, s: c.filter(q => clase(w[q.i].v) > 0).length}}, cuenta = q => q.n ? `${q.s} de ${q.n} ${plural(q.n)}` : "Sin datos en el período";
  if (modo === "pais") {
    const t = ranking(), r = t.filter(q => q.s), bien = t.length - r.length;
    e.innerHTML = `<h2>Dónde se supera</h2><p class="sub">${corto(md)}, ${periodo()}. Toca una cuenca para ver sus ${g.e} y de dónde viene.</p>${r.length ? `<ul class="lista">${r.map(q => {const o = origen(q.k, md); return `<li><button data-cuenca="${q.k}"><b>${nombreC(q.k)}</b><small>${cuenta(q)}${o ? `. Origen ${CAT[o.c].toLowerCase()}` : ""}</small><span class="cuanto">${con(q.p.v)}<i style="background:${COLOR[clase(q.p.v)]}"></i></span></button></li>`}).join("")}</ul><p class="fuentes">El valor es el ${g.f === "a" ? "de la estación" : "del punto"} ${md === "ph" ? "más ácid" : "más alt"}${g.f}. ${bien ? `Otras ${bien} cuencas con datos no superan la referencia. ` : ""}El origen sale de los informes por cuenca de la DGA de 2004.</p>` : `<p>Ninguna cuenca con datos supera la referencia en este período.</p>`}
      ${tp === 1 ? "<h3>No mide si el agua se puede beber</h3><p>La referencia es la norma de riego. La de agua potable es más exigente, por ejemplo diez veces más en arsénico. APR significa agua potable rural, y aquí se muestra el agua del pozo, no la que sale de la llave.</p>" : ""}<h3>Superar la norma no es prueba de contaminación</h3><p>Volcanes, aguas termales y rocas con minerales cargan muchos ríos de forma natural. La minería y las descargas también. En varias cuencas ocurren las dos cosas.</p>`;
  } else {
    const f = filas(), todos = deCuenca(cu), subs = [...new Set(todos.map(q => q.s))].sort((p, q) => p - q), v = m => {const w = ventana(m, a), l = foco().filter(q => w[q.i].v !== null); return {n: l.length, s: l.filter(q => clase(w[q.i].v, m) > 0).length}};
    const boton = (id, l) => `<li><button data-sub="${id}"${sb === id ? ' aria-pressed="true"' : ""}><b>${nombreSub(id)}</b><small>${cuenta(malos(l))}</small></button></li>`, ss = sb ? (sb[0] === "s" ? +sb.slice(1) : DATA.ssub[+sb.slice(1)][0]) : null;
    e.innerHTML = `<h2>${sb ? nombreSub(sb) : nombreC(cu)}</h2><p class="sub">${sb ? `Parte de ${nombreC(cu)}. ` : ""}${foco().length} ${plural(foco().length)} en la base.${f.n > 1 ? ` Se muestran ${f.f.length} de ${f.total}, primero ${g.f === "a" ? "las" : "los"} que tienen datos desde 2015 y luego por valor.` : ""}</p>${f.n > 1 ? `<button class="boton" id="otras">Ver otr${g.f}s, grupo ${(pg + 1) % f.n + 1} de ${f.n}</button>` : ""}
      ${bloqueOrigen()}
      ${ss === null ? (subs.length > 1 ? `<h3>Subcuencas</h3><ul class="lista">${subs.map(q => boton("s" + q, todos.filter(z => z.s === q))).join("")}</ul>` : "") : (() => {const qs = [...new Set(todos.filter(z => z.s === ss).map(z => z.q))]; return `<h3>Subsubcuencas de ${DATA.sub[ss][1]}</h3><ul class="lista">${qs.map(q => boton("q" + q, todos.filter(z => z.q === q))).join("")}<li><button data-sub=""><b>Volver a toda la cuenca</b></button></li></ul>`})()}
      <h3>Todas las medidas, ${periodo()}</h3><ul class="lista">${[...$("medida").options].filter(z => !z.disabled).map(z => z.value).map(m => {const q = v(m); return `<li><button data-medida="${m}"><b>${corto(m)}</b><small>${q.n ? `${q.s} de ${q.n} ${plural(q.n)} ${sobre(m)}` : "Sin datos suficientes"}</small></button></li>`}).join("")}</ul>
      <p class="fuentes">Las filas van de mayor a menor altura sobre el nivel del mar. Toca un nombre para abrir su ficha.</p>`;
  }
  e.scrollTop = y;
}
function subcuencas() {
  const l = deCuenca(cu), subs = [...new Set(l.map(q => q.s))].sort((p, q) => p - q);
  $("sub").innerHTML = `<option value="">Todas</option>` + subs.map(q => {const h = [...new Set(l.filter(z => z.s === q).map(z => z.q))]; return `<optgroup label="${DATA.sub[q][1]}"><option value="s${q}">${h.length > 1 ? "Toda la subcuenca" : DATA.sub[q][1]}</option>${h.length > 1 ? h.map(z => `<option value="q${z}">${DATA.ssub[z][1]}</option>`).join("") : ""}</optgroup>`}).join("");
  if (sb && ![...$("sub").options].some(q => q.value === sb)) sb = ""; $("sub").value = sb;
}
function guardar() {const p = new URLSearchParams({medida: md, hasta: a}); if (tp) p.set("agua", G().h); if (modo === "cuenca") p.set("cuenca", cu); if (modo === "cuenca" && sb) p.set("sub", sb); if (elegida) p.set("estacion", elegida.c); try {history.replaceState(null, "", "#" + p)} catch (e) { /* un archivo local puede impedirlo */ }}
function poner(y, rodando) {a = Math.max(A0 + 4, Math.min(A1, y)); $("mes").value = a; $("fecha").textContent = periodo(); $("mes").setAttribute("aria-valuetext", periodo()); textos(); panel(); pintar(); dibujar(); if (elegida) ficha(); if (!rodando) guardar()}
function parar() {clearInterval(reloj); reloj = 0; $("icono").setAttribute("d", "M7 4l13 8-13 8z"); $("tocar").setAttribute("aria-label", "Reproducir")}
function rodar() {
  if (reloj) {parar(); return guardar()} if (a >= A1) a = 1974; $("icono").setAttribute("d", "M6 4h4v16H6zM14 4h4v16h-4z"); $("tocar").setAttribute("aria-label", "Pausar");
  reloj = setInterval(() => {if (a >= A1) return parar(); poner(a + 1, true)}, 420);
}
function ponerModo(m, k, ms) {parar(); modo = m; pg = 0; if (k && k !== cu) sb = ""; if (k) cu = k; cuencas(); cerrarFicha(); ocultar(); textos(); panel(); $("panel").scrollTop = 0; pintar(); if (listo) map.resize(); encuadrar(ms); dibujar(); guardar()}
function cuencas() {const l = Object.entries(CUENCAS).filter(([k]) => deCuenca(k).length); if (!l.some(([k]) => k === cu)) {cu = l[0][0]; sb = ""} $("cuenca").innerHTML = l.map(([k, n]) => `<option value="${k}">${n}</option>`).join(""); $("cuenca").value = cu; subcuencas()}
function medidas() {
  const l = E.filter(e => e.t === tp), si = m => l.filter(e => grupos(m)[e.i].slice(2005 - A0).some(q => q.t.length)).length >= 5, ok = Object.keys(MEDIDAS).filter(si);
  [...$("medida").options].forEach(o => o.disabled = !ok.includes(o.value)); if (!ok.includes(md)) md = "ce"; $("medida").value = md;
}
function ponerAgua(t) {tp = t; $("agua").value = t; pg = 0; medidas(); const f = serie(md).fin; a = f >= A0 + 4 ? f : A1; cerrarFicha(); cuencas(); poner(a); encuadrar(0)}
function ponerSub(v) {sb = v; pg = 0; $("sub").value = v; cerrarFicha(); poner(a); $("panel").scrollTop = 0; encuadrar()}
function ponerMedida(m) {pg = 0; const alFinal = a >= serie(md).fin; md = m; $("medida").value = m; const f = serie(m).fin; if (alFinal || a > f) a = f; poner(a); encuadrar(0)}

// ---------- Ficha de la estación ----------
function ficha() {
  const f = $("ficha"), e = elegida; f.hidden = !e; if (!e) return; const j = IM[md], l = e.v[j].map((v, i) => [v, e.a[i], i]).filter(q => q[0] !== null), M = MEDIDAS[md];
  let h = `<button class="cerrar">Cerrar</button><h2>${e.n}</h2><p class="sub">${DATA.ssub[e.q][1]}, en ${nombreC(e.k)}. ${F(-e.y, 2)}° S, ${F(-e.x, 2)}° O, ${N(e.z)} m de altura. Código DGA ${e.c}.</p>`;
  if (l.length) {
    const W = 330, H = 150, v = l.map(q => mitad(q[0])), log = md !== "ph", t = log ? Math.log10 : x => x, lo = t(Math.min(...v, M.norma)) - (log ? .15 : .3), hi = t(Math.max(...v, M.norma)) + (log ? .15 : .3), px = y => 4 + (y - A0) / NA * (W - 8), py = x => H - (t(x) - lo) / (hi - lo) * H;
    const dias = e.dias, yn = py(M.norma);
    h += `<h3>${corto(md)}, ${l.length} muestras desde ${l[0][1]}</h3><svg viewBox="0 -4 ${W} ${H + 24}" width="100%" role="img" aria-label="Muestras de ${bajo(md)} en el tiempo"><rect width="${W}" height="${H}" fill="#F4F7F9"/><line x1="0" x2="${W}" y1="${yn}" y2="${yn}" stroke="#2C6E93" stroke-dasharray="5 4"/><text x="5" y="${yn < 16 ? yn + 13 : yn - 4}" font-size="12" fill="#1F5877">norma de riego ${md === "ph" ? "desde 5,5" : dec(M.norma)}</text>${l.map(([q, , i]) => `<circle cx="${px(1960 + dias[i] / 365.25).toFixed(1)}" cy="${py(mitad(q)).toFixed(1)}" r="2.4" fill="${COLOR[clase(mitad(q))]}" fill-opacity="${q < 0 ? .35 : .85}"/>`).join("")}${[1970, 1990, 2010].map(y => `<text x="${px(y)}" y="${H + 16}" font-size="12" fill="#43526A" text-anchor="middle">${y}</text>`).join("")}</svg><dl class="datos">`;
    for (let y = 1970; y <= A1; y += 10) {const w = l.filter(r => r[1] >= y && r[1] < y + 10), q = w.map(r => r[0]); if (q.length >= MIN(e.t)) {const r = resumen({t: q, b: w.filter(z => !CIEGO[md].has(e.l[z[2]])).map(z => z[0])}, md, MIN(e.t)).v; h += `<dt>${y} a ${Math.min(y + 9, A1)}, ${q.length} muestras</dt><dd>${r === null ? "No se sabe" : con(r)}</dd>`}}
    h += `</dl><p class="fuentes">Medianas por década.${l.some(q => q[0] < 0) ? " Los puntos claros están bajo el límite de detección." : ""}</p>`;
  } else h += `<p>Esta estación no tiene ${bajo(md)} en la base.</p>`;
  if (modo === "pais" && CUENCAS[e.k]) h += `<button class="boton" data-cuenca="${e.k}">Ver ${nombreC(e.k)}</button>`; f.innerHTML = h;
}
function elegir(e) {elegida = e; fija = true; if (modo === "cuenca" && (e.k !== cu || !enSub(e)) && CUENCAS[e.k]) {if (e.k !== cu) {cu = e.k} sb = ""; cuencas(); textos(); panel(); pintar(); encuadrar()} ficha(); $("ficha").scrollTop = 0; if (listo) map.setFilter("eleg", ["==", ["get", "i"], e.i]); dibujar(); guardar()}
function cerrarFicha() {elegida = null; ficha(); if (listo) map.setFilter("eleg", ["==", ["get", "i"], -1]); dibujar()}

// ---------- Vistas y descargas ----------
const bajar = (b, n) => {const q = document.createElement("a"); q.href = URL.createObjectURL(b); q.download = n; q.click(); setTimeout(() => URL.revokeObjectURL(q.href), 4e3)};
function tablas() {
  const l = conDato().sort((x, y) => md === "ph" ? x.v - y.v : y.v - x.v), t = l.slice(0, 40);
  $("cuerpo-datos").innerHTML = `<p>${corto(md)}, mediana de ${periodo()} en ${G().e} con ${tp === 1 ? "una muestra" : "tres muestras"} o más. La tabla muestra las ${t.length} ${md === "ph" ? "más ácidas" : "más altas"} de ${l.length}. El archivo trae ríos, pozos y lagos con todas las medidas de ese período.</p><button id="csv" class="boton">Descargar ${periodo()}</button><div class="caja" style="margin-top:1rem"><table><thead><tr><th>Estación</th><th style="text-align:left">Cuenca</th><th>${MEDIDAS[md].u || "pH"}</th><th>Muestras</th><th>${md === "ph" ? "" : "Veces la norma"}</th></tr></thead><tbody>${t.map(q => `<tr><td>${E[q.i].n}</td><td style="text-align:left">${nombreC(E[q.i].k)}</td><td>${dec(q.v)}</td><td>${q.n}</td><td>${md === "ph" ? "" : F(q.v / MEDIDAS[md].norma, 1)}</td></tr>`).join("")}</tbody></table></div>`;
}
function csv() {
  const ms = Object.keys(MEDIDAS), w = ms.map(m => ventana(m, a)), f = [["codigo_dga", "tipo", "estacion", "cuenca", "subcuenca", "subsubcuenca", "longitud", "latitud", "altura_m", ...ms.flatMap(m => [`${m}_mediana`, `${m}_muestras`])], ...E.map((e, i) => [e.c, AGUAS[e.t].h, e.n, nombreC(e.k), DATA.sub[e.s][1], DATA.ssub[e.q][1], e.x, e.y, e.z, ...w.flatMap(q => [q[i].v === null ? "" : +q[i].v.toPrecision(4), q[i].n])])];
  bajar(new Blob(["\ufeff" + f.map(r => r.join(";")).join("\r\n")], {type: "text/csv"}), `nadir-agua-${a - 4}-${a}.csv`);
}
function lamina() {
  map.once("render", () => {
    const k = devicePixelRatio || 1, c = caja(), W = c.x1 + 26, sup = c.chico && !c.pais ? 0 : c.y0 - 28, cab = 126, pie = 34, H = c.H - sup, cv = document.createElement("canvas"), g = cv.getContext("2d"); cv.width = W * k; cv.height = (H + cab + pie) * k; g.scale(k, k); g.fillStyle = "#F4F7F9"; g.fillRect(0, 0, W, H + cab + pie);
    g.save(); g.beginPath(); g.rect(0, cab, W, H); g.clip(); g.drawImage(map.getCanvas(), 0, cab - sup, $("mapa").clientWidth, $("mapa").clientHeight); g.drawImage($("lienzo"), 0, cab - sup, c.W, c.H); g.restore();
    const an = c.chico ? W - 32 : W - 330; g.fillStyle = "#13233A"; g.font = "500 28px Jost"; g.fillText(modo === "pais" ? $("titulo").textContent : `${$("titulo").textContent}, ${bajo(md)}`, 16, 38); g.font = "400 15px Jost"; let l = "", y = 62; for (const w of $("lectura").textContent.split(" ")) {if (g.measureText(l + w).width > an) {g.fillText(l, 16, y); l = ""; y += 19} l += w + " "} g.fillText(l, 16, y);
    if (!c.chico) {COLOR.forEach((q, i) => {g.fillStyle = q; g.fillRect(W - 290 + i * 45, 46, 44, 13)}); g.fillStyle = "#43526A"; g.font = "400 14px Jost"; g.fillText(md === "ph" ? "pH, más oscuro es más ácido" : `Veces la norma, ${dec(MEDIDAS[md].norma)} ${MEDIDAS[md].u}`, W - 290, 34); g.fillText(md === "ph" ? "5,5 o más" : "bajo la norma", W - 290, 78); g.textAlign = "right"; g.fillText(md === "ph" ? "menos de 3,5" : "más de 100", W - 20, 78); g.textAlign = "left"}
    g.fillStyle = "#43526A"; g.font = `400 ${c.chico ? 10.5 : 13.5}px Jost`; g.fillText("Datos DGA, base nacional de calidad de aguas. Relieve GEBCO 2024, ríos BCN. Nadir, Camilo López Barra.", 16, H + cab + pie - 12);
    cv.toBlob(b => bajar(b, `nadir-${G().h}-${modo === "pais" ? "chile" : cu}-${md}-${a}.png`));
  }); map.triggerRepaint();
}

// ---------- Arranque ----------
$("medida").innerHTML = Object.entries(MEDIDAS).map(([k, m]) => `<option value="${k}">${m.n}</option>`).join("");
$("agua").innerHTML = AGUAS.map((g, i) => `<option value="${i}">${g.n}</option>`).join("");
$("normas").tBodies[0].innerHTML = Object.entries(MEDIDAS).map(([k, m]) => `<tr><td>${m.n}</td><td>${k === "ph" ? "5,5 a 9. El visor destaca solo el agua ácida" : k === "ce" ? "750 µS/cm, hasta ahí sin efectos en los cultivos" : `${dec(m.norma, k)} ${m.u}`}</td></tr>`).join("");
{const v = new Map(); for (const x of Object.values(CONTEXTO)) {v.set(x[2], x[1]); if (x[3]) v.set(x[5], x[4])} $("refs").innerHTML = [...v].map(([u, t]) => `<li><a href="${u}">${t}</a></li>`).join(""); $("informes").innerHTML = Object.entries(ORIGEN).map(([k, o]) => `<a href="${INFORME}${o[0]}.pdf">${o[1] ? o[1].replace(/^(el|los) ./, z => z.slice(-1).toUpperCase()) : nombreC(k)}</a>`).join(", ")}
{const u = new Date(DATA.ultima + "T00:00Z"), C = {...DATA.cuenta, ultima: `${u.getUTCDate()} de ${MESES[u.getUTCMonth()]} de ${u.getUTCFullYear()}`}; document.querySelectorAll("[data-c]").forEach(e => {const v = C[e.dataset.c]; e.textContent = typeof v === "number" ? N(v) : v})}
document.addEventListener("click", ev => {
  const b = ev.target.closest("button"); if (!b) return;
  if (b.dataset.modo) ponerModo(b.dataset.modo);
  else if (b.dataset.cuenca) {ponerModo("cuenca", b.dataset.cuenca); if (movil.matches) scrollTo({top: 0, behavior: quieto.matches ? "auto" : "smooth"})}
  else if (b.dataset.sub !== undefined) {ponerSub(b.dataset.sub); if (movil.matches) scrollTo({top: 0, behavior: quieto.matches ? "auto" : "smooth"})}
  else if (b.id === "otras") {pg = (pg + 1) % filas().n; textos(); panel(); dibujar(); if (movil.matches) $("escena").scrollIntoView({behavior: quieto.matches ? "auto" : "smooth"})}
  else if (b.dataset.medida) ponerMedida(b.dataset.medida);
  else if (b.dataset.vista) {if (b.dataset.vista === "datos") tablas(); parar(); $("v-" + b.dataset.vista).showModal()}
  else if (b.classList.contains("cerrar")) {const d = b.closest("dialog"); d ? d.close() : (cerrarFicha(), guardar())}
  else if (b.id === "tocar") rodar();
  else if (b.id === "mas" || b.id === "menos") map?.[b.id === "mas" ? "zoomIn" : "zoomOut"]();
  else if (b.id === "todo") ponerModo("pais");
  else if (b.id === "lamina" && listo) lamina();
  else if (b.id === "csv") csv();
});
$("mes").min = A0 + 4; $("mes").max = A1; $("mes").addEventListener("input", ev => {parar(); poner(+ev.target.value)});
$("agua").addEventListener("change", ev => ponerAgua(+ev.target.value)); $("sub").addEventListener("change", ev => ponerSub(ev.target.value)); $("medida").addEventListener("change", ev => ponerMedida(ev.target.value)); $("cuenca").addEventListener("change", ev => ponerModo("cuenca", ev.target.value));
addEventListener("keydown", ev => {if (ev.key === "Escape" && elegida && !document.querySelector("dialog[open]")) {cerrarFicha(); guardar()}});
const leer = () => {
  const p = new URLSearchParams(location.hash.slice(1)); if (MEDIDAS[p.get("medida")]) md = p.get("medida"); $("medida").value = md; modo = CUENCAS[p.get("cuenca")] ? "cuenca" : "pais"; if (modo === "cuenca") cu = p.get("cuenca"); tp = Math.max(0, AGUAS.findIndex(g => g.h === p.get("agua"))); $("agua").value = tp; sb = /^[sq]\d+$/.test(p.get("sub") || "") ? p.get("sub") : ""; medidas(); cuencas(); elegida = E.find(e => e.c === p.get("estacion")) || null;
  poner(+p.get("hasta") || serie(md).fin, true); ficha(); if (listo) {map.resize(); encuadrar(0); map.setFilter("eleg", ["==", ["get", "i"], elegida ? elegida.i : -1])}
};
leer(); let antes = innerWidth;
new ResizeObserver(() => {if (!listo) return; map.resize(); const cambia = innerWidth !== antes; antes = innerWidth; if (cambia || !movil.matches) encuadrar(0); dibujar()}).observe($("escena"));
addEventListener("hashchange", leer);
document.fonts.load("500 16px Jost").finally(() => document.fonts.load("400 16px Jost").finally(() => {
  try {iniciar()} catch (e) {$("mapa").innerHTML = "<p style='padding:1rem'>Este navegador no puede dibujar el mapa porque tiene desactivada la aceleración gráfica (WebGL). Las cifras están en la vista Datos.</p>"}
}));
