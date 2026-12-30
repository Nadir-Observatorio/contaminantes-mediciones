"use strict";
const $ = id => document.getElementById(id);
const N = v => Math.round(v).toLocaleString("es-CL"), D = (v, n = 1) => v.toLocaleString("es-CL", {minimumFractionDigits: n, maximumFractionDigits: n});
const P = v => (v > 0 && v < 9.95 ? D(v) : N(v)) + "\u00a0%";
const TON = v => v === 0 ? "0" : v < 1 ? D(v, v < .1 ? 3 : 2) : v < 10 ? D(v) : N(v);
const movil = matchMedia("(max-width:860px),(max-aspect-ratio:1/1)"), quieto = matchMedia("(prefers-reduced-motion:reduce)");

// ---------- Datos ----------
const NT = TRAMOS.length, decirTramo = i => `${TRAMOS[i][0]} a ${TRAMOS[i][1]}`, tramoDe = a => TRAMOS.findIndex(t => a >= t[0] && a <= t[1]);
const REG = r => +Object.keys(REGIONES).find(k => +k && r.startsWith(REGIONES[k]));
const clasede = (m, v) => {if (v <= 0) return 0; const q = MEDIDAS[m].lim.findIndex(l => v <= l); return q < 0 ? 3 : q};
const E = DATA.estaciones.map(([cod, n, x, y, b, r, s], i) => {
  const o = {i, cod, n, x, y, b: DATA.cuerpos[b], r: REG(r), fuera: x === null || !!FUERA[DATA.cuerpos[b]]};
  o.s = s.map((q, m) => {const v = []; for (let k = 0; k < q.length; k += 2) {const a = 1993 + Math.floor(q[k] / 2); v.push({a, t: q[k], v: q[k + 1], c: clasede(m, q[k + 1])})} return v});
  o.max = o.s.map((v, m) => TRAMOS.map((_, k) => {const q = v.filter(w => tramoDe(w.a) === k); return q.length ? q.reduce((p, w) => w.c > p.c || w.c === p.c && w.v > p.v ? w : p) : null}));
  o.peor = o.max.map(v => v.reduce((p, w) => w && (!p || w.c > p.c || w.c === p.c && w.v > p.v) ? w : p, null));
  return o;
});
const CUERPO = new Map(); E.forEach(e => {if (!CUERPO.has(e.b)) CUERPO.set(e.b, {b: e.b, e: [], r: e.r}); CUERPO.get(e.b).e.push(e)});
for (const c of CUERPO.values()) {const u = c.e.filter(e => e.x !== null), x = u.map(e => e.x), y = u.map(e => e.y); c.caja = [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; c.y = (c.caja[1] + c.caja[3]) / 2; c.x = (c.caja[0] + c.caja[2]) / 2; c.fuera = !!FUERA[c.b]; const L = u.sort((p, q) => p.x - q.x); L.forEach((e, i) => {e.puesto = i - (L.length - 1) / 2})}
const sobre = (m, w) => w.v > MEDIDAS[m].umbral;
const cuenta = (est, m, k = -1) => {let n = 0, s = 0; for (const e of est) for (const w of e.s[m]) if (k < 0 || tramoDe(w.a) === k) {n++; s += sobre(m, w)} return {n, s, pct: n ? s / n * 100 : 0}};
const G = DATA.descargas.map(([x, y, r, com, g, d, t], i) => ({i, x, y, r: REG(r) || 0, com, g, d, t, reg: r}));
const km = (a, b) => {const q = Math.PI / 180, dx = (a.x - b.x) * Math.cos((a.y + b.y) / 2 * q), dy = a.y - b.y; return Math.hypot(dx, dy) * 111.2};

// ---------- Estado ----------
let modo = "medido", med = 0, carga = 0, per = -1, rub = -1, zona = 0, cuerpo = null, est = null, map = null, listo = false, raton = null;
const enMedido = () => modo === "medido", enZona = e => !zona || e.r === zona, columnas = () => enMedido() ? NT : DATA.grupos.length;
const total = (g, z = zona) => G.filter(q => q.g === g && (!z || q.r === z)).reduce((s, q) => s + q.t[carga], 0);

// ---------- Mapa ----------
const punto = (c, p) => ({type: "Feature", properties: p, geometry: {type: "Point", coordinates: c}}), fc = f => ({type: "FeatureCollection", features: f});
function estilo() {
  const s = {version: 8, sources: {}, layers: []}, geo = (id, data) => {s.sources[id] = {type: "geojson", data, tolerance: .2}}, capa = (id, type, source, paint, layout = {}, o = {}) => s.layers.push({id, type, ...(source ? {source} : {}), paint, layout, ...o});
  capa("fondo", "background", null, {"background-color": "#97B8CB"});
  RELIEVE.forEach((r, i) => {s.sources["rel" + i] = {type: "image", url: r.url, coordinates: r.c}; capa("rel" + i, "raster", "rel" + i, {"raster-fade-duration": 0}, {}, rangoRelieve(r))});
  geo("vecinos", BASE.vecinos); capa("vecinos", "fill", "vecinos", {"fill-color": "#E9EDF0", "fill-opacity": .72, "fill-antialias": false});
  geo("regiones", BASE.regiones); capa("tierra", "fill", "regiones", {"fill-color": "#EDF0EE", "fill-antialias": false, "fill-opacity": ["interpolate", ["linear"], ["zoom"], 7.4, 0, 9.4, .85]}, {}, {minzoom: 7.4});
  geo("lagos", BASE.lagos); capa("lagos", "fill", "lagos", {"fill-color": "#A9C7D7"});
  geo("rutas", BASE.rutas); capa("rutas", "line", "rutas", {"line-color": "#fff", "line-width": ["interpolate", ["linear"], ["zoom"], 6, .6, 10, 2.6]}, {"line-cap": "round"}, {minzoom: 6});
  geo("borde", fc(Array.from({length: 12}, (_, i) => ({type: "Feature", properties: {o: 1 - i / 12}, geometry: {type: "Polygon", coordinates: [[[-124, -5.9 - i * .6], [-30, -5.9 - i * .6], [-30, -6.5 - i * .6], [-124, -6.5 - i * .6], [-124, -5.9 - i * .6]]]}})))); capa("borde", "fill", "borde", {"fill-color": "#97B8CB", "fill-opacity": ["get", "o"], "fill-antialias": false}, {}, {maxzoom: 5});
  capa("costa", "line", "regiones", {"line-color": "#5B6B80", "line-width": ["interpolate", ["linear"], ["zoom"], 4, .3, 9, 1.2], "line-opacity": ["interpolate", ["linear"], ["zoom"], 3, .25, 6.5, .75]});
  geo("emi", fc(DATA.emisarios.map(([x, y]) => punto([x, y], {}))));
  geo("pts", fc([]));
  const r = ["interpolate", ["linear"], ["zoom"]];
  capa("pts", "circle", "pts", {"circle-radius": [...r, 2.5, ["*", .55, ["get", "z"]], 6, ["get", "z"], 10, ["*", 1.9, ["get", "z"]]], "circle-color": ["get", "k"], "circle-opacity": ["get", "a"], "circle-stroke-color": ["case", ["<", ["get", "a"], .5], "#43526A", "#fff"], "circle-stroke-width": [...r, 3, .4, 7, 1]}, {"circle-sort-key": ["get", "o"]});
  capa("emi", "circle", "emi", {"circle-radius": [...r, 3, 1.1, 9, 3.4], "circle-color": "#fff", "circle-stroke-color": "#0B1A2E", "circle-stroke-width": [...r, 3, .6, 9, 1.4]}, {visibility: "none"});
  capa("eleg", "circle", "pts", {"circle-radius": 13, "circle-color": "rgba(0,0,0,0)", "circle-stroke-color": "#0B1A2E", "circle-stroke-width": 2.5}, {}, {filter: ["==", ["get", "i"], -1]});
  const texto = (tam, extra = {}) => ({"text-font": ["Jost"], "text-size": tam, "text-max-width": 7, ...extra}), halo = {"text-color": "#13233A", "text-halo-color": "rgba(255,255,255,.9)", "text-halo-width": 1.5};
  geo("mares", fc([punto([-79.5, -33.5], {n: "Océano Pacífico"})])); capa("mares", "symbol", "mares", {...halo, "text-color": "#245672"}, texto([...r, 2.5, 12, 7, 15], {"text-field": ["get", "n"]}));
  geo("cuerpos", fc([...CUERPO.values()].filter(c => !c.fuera).map(c => punto([c.x, c.y], {n: c.b}))));
  capa("cuerpos", "symbol", "cuerpos", {...halo, "text-color": "#1B4B66"}, texto([...r, 5, 12.5, 9, 16], {"text-field": ["get", "n"], "text-variable-anchor": ["right", "left"], "text-radial-offset": 1.1}), {minzoom: 5});
  geo("ciudades", BASE.ciudades); const filtro = {filter: ["<=", ["get", "r"], ["step", ["zoom"], 3, 3.6, 4, 5, 6, 6.2, 7, 7, 8]]};
  capa("ciudades-p", "circle", "ciudades", {"circle-radius": 2.3, "circle-color": "#13233A", "circle-stroke-color": "#fff", "circle-stroke-width": 1}, {}, filtro);
  capa("ciudades", "symbol", "ciudades", halo, texto([...r, 3, 12.5, 8, 15], {"text-field": ["get", "n"], ...nombres(), "symbol-sort-key": ["get", "r"]}), filtro);
  return s;
}
const wDe = e => per < 0 ? e.peor[med] : e.max[med][per];
const mayor = c => Math.max(...G.map(q => q.t[c])), radio = v => 2.2 + 17 * Math.sqrt(v / mayor(carga));
function puntosMapa() {
  if (enMedido()) return fc(E.filter(e => !e.fuera && e.s[med].length).map(e => {const w = wDe(e); return punto([e.x, e.y], {i: e.i, k: w ? CLASES[w.c] : VACIO, a: w ? .95 : .35, z: w ? 3.3 + w.c * 1.1 : 2.2, o: w ? w.c + 1 : 0})}));
  return fc(G.filter(q => q.x !== null && (rub < 0 || q.g === rub) && q.t[carga] > 0).map(q => punto([q.x, q.y], {i: q.i, k: AZUL, a: .72, z: radio(q.t[carga]), o: -q.t[carga]})));
}
function margenes() {
  if (movil.matches) return {top: 22, bottom: enMedido() ? 106 : 118};
  const p = $("portada"); return {top: p.offsetTop + p.offsetHeight + 20, bottom: enMedido() ? 140 : 140};
}
const banda = z => {if (!z) return [-55.7, -17.6]; const y = E.filter(e => e.r === z && !e.fuera).map(e => e.y); const a = Math.min(...y), b = Math.max(...y), m = Math.max(.12, (b - a) * .08); return [a - m, b + m]};
function encuadrar(ms = 900) {
  if (!listo) return;
  const p = margenes(), W = $("mapa").clientWidth, H = $("mapa").clientHeight, my = l => Math.log(Math.tan(Math.PI / 4 + l * Math.PI / 360)), alto = Math.max(60, H - p.top - p.bottom); if (H < 80 || W < 40) return;
  let [sur, norte] = banda(zona), cx = -72.2, ancho = 0; const b = cuerpo && CUERPO.get(cuerpo);
  if (zona) {const x = E.filter(e => e.r === zona && !e.fuera).map(e => e.x); cx = (Math.min(...x) + Math.max(...x)) / 2; ancho = Math.max(...x) - Math.min(...x)}
  if (b && !b.fuera) {const [o, s, e, n] = b.caja, m = Math.max(.025, (n - s) * .15); sur = s - m; norte = n + m; cx = (o + e) / 2; ancho = Math.max(.03, e - o)}
  // La latitud manda para que el mapa y el gráfico calcen
  const y0 = my(norte), y1 = my(sur); let z = Math.log2(alto / (y0 - y1) * 2 * Math.PI / 512); if (ancho) z = Math.min(z, Math.log2(Math.max(40, W - 90) / ancho * 360 / 512)); z = Math.min(z, 11);
  const esc = 512 * 2 ** z / (2 * Math.PI), cy = (y0 + y1) / 2 + (p.top - p.bottom) / 2 / esc, cam = {center: [cx, (2 * Math.atan(Math.exp(cy)) - Math.PI / 2) * 180 / Math.PI], zoom: z};
  quieto.matches || !ms ? map.jumpTo(cam) : map.easeTo({...cam, duration: ms});
}
const valor = (m, w) => `${w.v <= 0 ? "menos de " : ""}${Math.abs(w.v).toLocaleString("es-CL", {maximumFractionDigits: MEDIDAS[m].dec})} ${MEDIDAS[m].u}`;
const notaEst = (e, w, extra) => `<b>${e.n}</b>${e.b}<br>${w ? `Máximo de ${valor(med, w)}, en ${w.a}` : extra || "Sin medición"}`;
const notaDes = q => `<b>${TON(q.t[carga])} toneladas de ${DATA.cargas[carga].toLowerCase()}</b>${DATA.grupos[q.g]}, ${q.com}`;
function iniciar() {
  map = new maplibregl.Map({container: "mapa", style: estilo(), center: [-72, -40], zoom: 3, minZoom: 1.6, maxZoom: 12.5, attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false, maxPitch: 0, fadeDuration: quieto.matches ? 0 : 150, canvasContextAttributes: {preserveDrawingBuffer: !movil.matches}, maxBounds: [[-179, -80], [40, 60]], renderWorldCopies: false, cooperativeGestures: movil.matches, locale: {"CooperativeGesturesHandler.MobileHelpText": "Usa dos dedos para mover el mapa", "CooperativeGesturesHandler.WindowsHelpText": "Usa Ctrl y la rueda para acercar", "CooperativeGesturesHandler.MacHelpText": "Usa ⌘ y la rueda para acercar"}});
  map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation(); window.mapa = map;
  map.on("load", () => {listo = true; map.moveLayer("ciudades"); pintar(); encuadrar(0); resaltar(); dibujar(); document.body.dataset.listo = "1"});
  map.on("move", dibujar);
  const cerca = p => {const L = enMedido() ? E : G, f = map.queryRenderedFeatures([[p.x - 8, p.y - 8], [p.x + 8, p.y + 8]], {layers: ["pts"]}).map(q => L[q.properties.i]), dd = e => {const q = map.project([e.x, e.y]); return Math.hypot(q.x - p.x, q.y - p.y)}; return f.sort((a, b) => dd(a) - dd(b))[0]};
  map.on("mousemove", e => {
    if (movil.matches) return; const q = cerca(e.point); map.getCanvas().style.cursor = q && enMedido() ? "pointer" : ""; raton = {lat: map.unproject(e.point).lat}; dibujar();
    q ? nota(e.point.x, e.point.y, enMedido() ? notaEst(q, wDe(q)) : notaDes(q)) : ocultar();
  });
  map.on("mouseout", () => {raton = null; ocultar(); dibujar()});
  map.on("click", e => {const q = cerca(e.point); if (!q) return; enMedido() ? elegir(q.b, q) : nota(e.point.x, e.point.y, notaDes(q))});
}

// ---------- Gráfico. Cada columna es el mapa angostado, con la misma latitud ----------
function caja() {
  const W = $("escena").clientWidth, H = $("escena").clientHeight, m = $("mapa").clientWidth, p = margenes(), chico = movil.matches, f = !chico && !$("ficha").hidden ? $("ficha").offsetWidth : 0;
  return {W, H, m, x0: m + (chico ? 32 : 58), x1: W - (chico ? 6 : f ? f + 18 : 26), y0: p.top, y1: H - p.bottom, chico, f};
}
let pedido = 0;
const dibujar = () => {if (!pedido) pedido = requestAnimationFrame(() => {pedido = 0; pintarLienzo()})};
// La costa cruza de este a oeste, así que cada punto se ubica según su distancia a una línea que la sigue
const COSTA = [[-18, -70.35], [-23.5, -70.5], [-27, -70.9], [-30, -71.45], [-33.5, -71.65], [-37, -73.15], [-39, -73.3], [-41.5, -72.9], [-44, -73], [-46, -73.2], [-50, -73.8], [-53, -71], [-55, -68.4]];
const costa = y => {let i = 1; while (i < COSTA.length - 1 && y < COSTA[i][0]) i++; const [a, b] = [COSTA[i - 1], COSTA[i]], f = Math.min(1, Math.max(0, (a[0] - y) / (a[0] - b[0]))); return a[1] + f * (b[1] - a[1])};
function enCol(c, k, q) {
  const b = map.getBounds(), w = (c.x1 - c.x0) / columnas(), a = c.chico ? 3 : 7, span = b.getEast() - b.getWest(), mezcla = Math.min(1, Math.max(0, (map.getZoom() - 5) / 1.5));
  const lejos = q.puesto === undefined ? .5 + (q.x - costa(q.y)) / 2.4 : .5 + q.puesto / 12.5, cerca = (q.x - b.getWest()) / span, f = lejos * (1 - mezcla) + cerca * mezcla; return c.x0 + k * w + a + Math.min(1.02, Math.max(-.02, f)) * (w - 2 * a);
}
function pintarLienzo() {
  if (!listo) return;
  const cv = $("lienzo"), k = devicePixelRatio || 1, c = caja(), g = cv.getContext("2d"), {W, H, x0, x1, y0, y1, m, chico} = c, n = columnas(), w = (x1 - x0) / n;
  if (cv.width !== Math.round(W * k) || cv.height !== Math.round(H * k)) {cv.width = Math.round(W * k); cv.height = Math.round(H * k)}
  g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
  const py = l => map.project([-72, l]).y, tam = chico ? 12 : 13.5, z = map.getZoom(), sel = enMedido() ? per : rub, b = map.getBounds();
  const letra = (s, x, y, al = "left", peso = 400, col = "#43526A", tm = tam) => {g.font = `${peso} ${tm}px Jost`; g.textAlign = al; g.fillStyle = col; g.fillText(s, x, y)};
  const disco = (x, y, r, col, borde) => {g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = col; g.fill(); if (borde) {g.strokeStyle = borde; g.lineWidth = .8; g.stroke()}};
  const dentro = q => q.x !== null && !q.fuera && (z < 5 || q.x > b.getWest() && q.x < b.getEast());
  g.fillStyle = "#fff"; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
  const hay = Array.from({length: n}, (_, i) => !enMedido() || cuenta(E, med, i).n > 0);
  for (let i = 0; i < n; i++) {
    if (i % 2 || i === sel) {g.fillStyle = i === sel ? "#E3EAF0" : "#EEF2F5"; g.fillRect(x0 + i * w, y0, w, y1 - y0)}
    if (!hay[i]) {g.save(); g.beginPath(); g.rect(x0 + i * w, y0, w, y1 - y0); g.clip(); g.strokeStyle = "#C9D2DB"; g.lineWidth = 1; for (let q = -(y1 - y0); q < w; q += 8) {g.beginPath(); g.moveTo(x0 + i * w + q, y1); g.lineTo(x0 + i * w + q + y1 - y0, y0); g.stroke()} g.restore()}
  }
  const crece = Math.max(0, Math.min(1, (z - 4) / 5));
  if (enMedido()) {
    for (let cl = 0; cl < 4; cl++) for (const e of E) {
      if (!dentro(e)) continue; const y = py(e.y); if (y < y0 - 8 || y > y1 + 8) continue;
      g.globalAlpha = !enZona(e) || cuerpo && !FUERA[cuerpo] && e.b !== cuerpo ? .16 : 1;
      e.max[med].forEach((v, i) => {if (v && v.c === cl) disco(enCol(c, i, e), y, (chico ? 1.2 : 1.8) + cl * (chico ? .35 : .55) + 3.4 * crece * (chico ? .5 : 1), CLASES[cl], cl > 1 || crece > .35 ? "#fff" : null)});
    }
    g.globalAlpha = 1;
    if (est && !est.fuera) {const y = py(est.y); g.strokeStyle = "#13233A"; g.lineWidth = 1.6; est.max[med].forEach((v, i) => {g.globalAlpha = v ? 1 : .25; g.beginPath(); g.arc(enCol(c, i, est), y, 6 + 4 * crece, 0, 7); g.stroke()}); g.globalAlpha = 1}
  } else for (const q of [...G].sort((a, b) => b.t[carga] - a.t[carga])) {
    if (!dentro(q) || !(q.t[carga] > 0)) continue; const y = py(q.y); if (y < y0 - 20 || y > y1 + 20) continue;
    g.globalAlpha = enZona(q) ? .72 : .12; disco(enCol(c, q.g, q), y, radio(q.t[carga]) * (chico ? .5 : .8) * (1 + .5 * crece), AZUL, "#fff");
  }
  g.globalAlpha = 1; g.restore();
  // Latitudes compartidas con el mapa
  const paso = z < 3.6 ? 5 : z < 5.4 ? 2 : z < 6.6 ? 1 : z < 8 ? .5 : z < 9.8 ? .1 : .05, dec = paso < .1 ? 2 : paso < 1 ? 1 : 0;
  for (let i = Math.floor(-17 / paso); i >= -57 / paso; i--) {const l = i * paso, y = py(l); if (y < y0 + 4 || y > y1 - 2) continue; g.fillStyle = "#13233A"; g.globalAlpha = .55; g.fillRect(x0 - 5, y, 5, 1); g.fillRect(m, y, 5, 1); g.globalAlpha = 1; letra(D(-l, dec) + "°", x0 - 8, y + 4.5, "right")}
  // Barras
  const alto = chico ? 28 : 36, base = y1 + (chico ? enMedido() ? 82 : 94 : 104), v = Array.from({length: n}, (_, i) => enMedido() ? cuenta(E.filter(enZona), med, i) : {n: 1, pct: total(i)}), mx = Math.max(...v.map(o => o.pct)) || 1;
  v.forEach((o, i) => {
    if (!o.n) return letra(w < 62 ? "" : "Sin datos", x0 + (i + .5) * w, base - 5, "center");
    const h = o.pct / mx * alto; g.fillStyle = enMedido() ? CLASES[2] : AZUL; g.globalAlpha = sel < 0 || sel === i ? 1 : .4; g.fillRect(x0 + i * w + (chico ? 2 : 6), base - h, w - (chico ? 4 : 12), h); g.globalAlpha = 1;
    letra(enMedido() ? chico ? (o.pct && o.pct < 9.95 ? D(o.pct) : N(o.pct)) : P(o.pct) : chico && o.pct > 9999 ? N(o.pct / 1000) + "k" : TON(o.pct), x0 + (i + .5) * w, base - h - 4, "center", 500, "#13233A", chico ? 11 : tam);
  });
  g.fillStyle = "#9FAEBD"; g.fillRect(x0, base, x1 - x0, 1);
  const lugar = zona ? `, ${REGIONES[zona]}` : ""; letra((enMedido() ? MEDIDAS[med].barra : `Toneladas en 2024`) + lugar, x0, base + (chico ? 15 : 19));
  if (raton) {const y = py(raton.lat); if (y > y0 && y < y1) {g.globalAlpha = .5; g.fillStyle = "#13233A"; g.fillRect(0, y, x1, 1); g.globalAlpha = 1}}
  const p = $("periodos"); p.style.left = x0 + "px"; p.style.width = x1 - x0 + "px"; p.style.top = y1 + 3 + "px";
}
function enGrafico(ev) {
  const r = $("escena").getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, c = caja(); if (!listo || x < c.x0 || x > c.x1 || y < c.y0 || y > c.H - 4) return null;
  return {x, y, c, lat: map.unproject([10, y]).lat, dentro: y <= c.y1, u: Math.min(columnas() - 1, Math.floor((x - c.x0) / (c.x1 - c.x0) * columnas()))};
}
function masCerca(p) {
  let m = null, md = 12; const b = map.getBounds(), z = map.getZoom();
  for (const q of enMedido() ? E : G) {if (q.x === null || q.fuera || !enZona(q) || z >= 5 && (q.x < b.getWest() || q.x > b.getEast())) continue; const w = enMedido() ? q.max[med][p.u] : q.g === p.u && q.t[carga] > 0; if (!w) continue; const d = Math.hypot(enCol(p.c, p.u, q) - p.x, map.project([-72, q.y]).y - p.y) - (enMedido() ? w.c * 2 : radio(q.t[carga]) * .5); if (d < md) {md = d; m = q}}
  return m;
}
$("toque").addEventListener("pointermove", ev => {
  const p = enGrafico(ev); if (!p) {raton = null; ocultar(); return dibujar()} if (ev.pointerType === "touch") return;
  raton = p.dentro ? {lat: p.lat} : null; dibujar(); $("toque").style.cursor = "crosshair"; const q = p.dentro && masCerca(p);
  if (q) {$("toque").style.cursor = "pointer"; return nota(p.x, p.y, enMedido() ? notaEst(q, q.max[med][p.u]) : notaDes(q))}
  if (p.dentro) return ocultar();
  if (enMedido()) {const o = cuenta(E.filter(enZona), med, p.u); return nota(p.x, p.y - 100, `<b>${decirTramo(p.u)}</b>${o.n ? `${N(o.s)} de ${N(o.n)} muestras` : "La base no trae esta medida"}`)}
  nota(p.x, p.y - 100, `<b>${DATA.grupos[p.u]}</b>${G.filter(q => q.g === p.u && enZona(q)).length} establecimientos, ${TON(total(p.u))} toneladas`);
});
$("toque").addEventListener("pointerleave", () => {raton = null; ocultar(); dibujar()});
$("toque").addEventListener("pointerdown", ev => {const p = enGrafico(ev); if (!p) return; const q = p.dentro && masCerca(p); if (q) return enMedido() ? elegir(q.b, q) : nota(p.x, p.y, notaDes(q)); ponerCol(p.u)});
function nota(x, y, h) {
  const e = $("nota"); e.innerHTML = h; e.hidden = false; const W = $("escena").clientWidth, H = $("escena").clientHeight, w = e.offsetWidth, a = e.offsetHeight;
  e.style.left = Math.max(4, x + 16 + w > W ? x - w - 16 : x + 16) + "px"; e.style.top = Math.max(4, Math.min(H - a - 8, y + 14)) + "px";
}
const ocultar = () => {$("nota").hidden = true};

// ---------- Textos ----------
const juntar = v => v.length < 2 ? v[0] : v.slice(0, -1).join(", ") + " y " + v.at(-1);
const enDe = z => z ? ` en ${REGIONES[z]}` : "";
const peores = (m, k, z = zona) => [...CUERPO.values()].filter(c => !z || c.r === z).map(c => ({c, ...cuenta(c.e, m, k)})).filter(o => o.s && o.n >= (k < 0 ? 30 : 8)).sort((a, b) => b.pct - a.pct);
function textos() {ponerTextos(); vestir()}
function ponerTextos() {
  ponerRiesgo(enMedido() ? "m" + med : "descargas");
  const M = MEDIDAS[med];
  if (enMedido()) {
    const v = TRAMOS.map((_, i) => ({i, ...cuenta(E.filter(enZona), med, i)})).filter(o => o.n), a = v[0], b = v.at(-1);
    $("titulo").textContent = per < 0 ? `${M.t}${enDe(zona)}` : `${M.n}, ${decirTramo(per)}${zona ? ", " + REGIONES[zona] : ""}`;
    if (!v.length) $("lectura").textContent = "La base no trae esta medida en la zona elegida.";
    else if (per < 0) {
      const pq = peores(med, -1).slice(0, 2);
      $("lectura").innerHTML = `Entre ${decirTramo(a.i).replace(" a ", " y ")}, el ${P(a.pct)} de las muestras estuvo ${M.frase}. Entre ${decirTramo(b.i).replace(" a ", " y ")} fue el ${P(b.pct)}. ${pq.length ? `En todo el registro, las proporciones más altas son las de ${juntar(pq.map(o => `${o.c.b} (${P(o.pct)})`))}.` : ""}${M.aviso ? " " + M.aviso : ""}`;
    } else {
      const o = cuenta(E.filter(enZona), med, per), q = peores(med, per)[0];
      $("lectura").innerHTML = o.n ? `${N(o.s)} de ${N(o.n)} muestras estuvieron ${M.frase}.${q ? ` La proporción más alta fue la de ${q.c.b}, con ${N(q.s)} de ${N(q.n)}.` : ""}` : "La base no trae esta medida en este período.";
    }
    const et = [`Hasta ${N(M.lim[0]) === "0" ? D(M.lim[0]) : N(M.lim[0])}`, ...[1, 2].map(i => `Hasta ${M.lim[i] < 1 ? D(M.lim[i]) : N(M.lim[i])}`), `Más de ${N(M.lim[2])}`];
    $("leyenda").innerHTML = `<b>${M.n}, máximo ${per < 0 ? "de todo el registro" : "de " + decirTramo(per)}, en ${M.u}</b><div class="puntos">${CLASES.map((k, i) => `<span><i style="background:${k}"></i>${et[i]}</span>`).join("")}${per < 0 ? "" : `<span><i style="background:rgba(132,147,165,.35);box-shadow:inset 0 0 0 1px #43526A"></i>Sin medición</span>`}</div>${per < 0 ? "" : `<button id="juntos">Ver todos los períodos juntos</button>`}`;
  } else {
    const c = DATA.cargas[carga].toLowerCase(), t = DATA.grupos.map((n, i) => ({n, v: total(i), k: G.filter(q => q.g === i && enZona(q)).length})), suma = t.reduce((s, q) => s + q.v, 0), o = [...t].sort((a, b) => b.v - a.v), top = G.filter(enZona).sort((a, b) => b.t[carga] - a.t[carga])[0];
    $("titulo").textContent = rub < 0 ? `Lo que la industria descarga al mar${enDe(zona)}` : `${DATA.grupos[rub]}${enDe(zona)}`;
    $("lectura").innerHTML = rub < 0 ? suma ? `En 2024, ${N(t.reduce((s, q) => s + q.k, 0))} establecimientos declararon descargas al mar, con ${TON(suma)} toneladas de ${c}. El ${P(o[0].v / suma * 100)} corresponde a ${o[0].n.toLowerCase()}${o[0].n === "Termoeléctricas" ? ", que toman agua de mar para enfriar y la devuelven en volúmenes muy grandes" : ""}. ${o[0].n === "Termoeléctricas" ? "No incluye las aguas servidas de las ciudades." : "No incluye las aguas servidas de las ciudades."}` : `No hay ${c} declarados al mar en esta zona.`
      : `${t[rub].k} ${t[rub].k === 1 ? "establecimiento declaró" : "establecimientos declararon"} ${TON(t[rub].v)} toneladas de ${c} en 2024${suma ? `, el ${P(t[rub].v / suma * 100)} del total` : ""}.`;
    const mm = mayor(carga), ref = [mm, mm / 10].map(v => {const e = 10 ** Math.floor(Math.log10(v)); return Math.floor(v / e) * e});
    $("leyenda").innerHTML = `<b>${DATA.cargas[carga]}, toneladas declaradas en 2024</b><div class="puntos">${ref.map(v => `<span><i style="background:${AZUL};opacity:.75;width:${radio(v) * 1.5}px;height:${radio(v) * 1.5}px"></i>${TON(v)} t</span>`).join("")}<span><i style="background:#fff;box-shadow:inset 0 0 0 1.5px #0B1A2E;width:.55rem;height:.55rem"></i>Emisario industrial</span></div>${rub < 0 ? "" : `<button id="juntos">Ver todos los rubros</button>`}`;
  }
  document.querySelectorAll(".modos button").forEach(b => b.setAttribute("aria-pressed", b.dataset.modo === modo));
  $("caja-medida").hidden = !enMedido(); $("caja-carga").hidden = enMedido(); $("medida").value = med; $("carga").value = carga; $("zona").value = zona; botones();
}
function botones() {
  const p = $("periodos"), sel = enMedido() ? per : rub, chico = movil.matches || !$("ficha").hidden || innerWidth < 1250; p.classList.toggle("rubros", !enMedido());
  const n = enMedido() ? TRAMOS.map(t => movil.matches ? `${String(t[0]).slice(2)}` : chico ? `${String(t[0]).slice(2)}\u2011${String(t[1]).slice(2)}` : `${t[0]}\u2011${String(t[1]).slice(2)}`) : movil.matches ? ["Term", "Pesc", "Acui", "Celu", "Mina", "Quím", "Otro"] : DATA.grupos;
  p.innerHTML = n.map((t, i) => `<button data-p="${i}" aria-pressed="${i === sel}" aria-label="${enMedido() ? decirTramo(i) : DATA.grupos[i]}" ${enMedido() && !cuenta(E, med, i).n ? "disabled" : ""}>${t}</button>`).join("");
}
function pintar() {if (!listo) return; map.getSource("pts").setData(puntosMapa()); map.setLayoutProperty("emi", "visibility", enMedido() ? "none" : "visible")}
function guardar() {
  const p = new URLSearchParams(); if (enMedido()) {if (med) p.set("medida", med); if (per >= 0) p.set("desde", TRAMOS[per][0])} else {p.set("descargas", carga); if (rub >= 0) p.set("rubro", rub)}
  if (zona) p.set("zona", zona); if (cuerpo) p.set("bahia", cuerpo); if (est) p.set("estacion", est.cod);
  try {history.replaceState(null, "", [...p].length ? "#" + p : location.pathname + location.search)} catch (e) { /* un archivo local puede impedirlo */ }
}
let altoAntes = 0;
function refrescar(ms) {ocultar(); textos(); pintar(); ficha(); resaltar(); const h = $("portada").offsetHeight; if (ms !== undefined || h !== altoAntes) encuadrar(ms || 0); altoAntes = h; dibujar(); guardar()}
function ponerCol(i) {if (enMedido()) {if (!cuenta(E, med, i).n) return; per = i === per ? -1 : i} else rub = i === rub ? -1 : i; refrescar()}
function ponerModo(m) {modo = m; cuerpo = est = null; refrescar(0)}
function ponerZona(z) {zona = z; cuerpo = est = null; refrescar(900)}
function ponerMedida(m) {med = m; if (per >= 0 && !cuenta(E, med, per).n) per = -1; refrescar()}

// ---------- Ficha de bahía ----------
function grafico(b) {
  const M = MEDIDAS[med], W = 350, H = 190, x0 = 46, x1 = W - 6, y0 = 10, y1 = H - 24, v = b.e.flatMap(e => e.s[med].map(w => ({e, ...w}))); if (!v.length) return `<p class="fuentes">La base no trae ${M.corto} en este lugar.</p>`;
  const lo = Math.log10(M.lim[0] / 10), hi = Math.max(Math.log10(M.lim[2] * 1.6), Math.log10(Math.max(...v.map(w => Math.abs(w.v))) * 1.2)), Y = q => y1 - (Math.log10(Math.max(Math.abs(q), 10 ** lo)) - lo) / (hi - lo) * (y1 - y0), X = t => x0 + t / 62 * (x1 - x0);
  let s = ""; for (let e = Math.ceil(lo); e <= hi; e++) s += `<line x1="${x0}" x2="${x1}" y1="${Y(10 ** e)}" y2="${Y(10 ** e)}" stroke="#E1E6EB"/><text x="${x0 - 5}" y="${Y(10 ** e) + 4}" text-anchor="end">${e < 0 ? D(10 ** e, -e) : N(10 ** e)}</text>`;
  for (const a of [1995, 2005, 2015]) s += `<text x="${X((a - 1993) * 2)}" y="${H - 6}" text-anchor="middle">${a}</text>`;
  s += `<line x1="${x0}" x2="${x1}" y1="${Y(M.umbral)}" y2="${Y(M.umbral)}" stroke="#13233A" stroke-dasharray="5 4"/>`;
  v.sort((p, q) => p.c - q.c).forEach(w => {const yo = !est || w.e === est; s += `<circle cx="${X(w.t + .5).toFixed(1)}" cy="${Y(w.v).toFixed(1)}" r="${yo ? 3.2 : 2.2}" fill="${w.v <= 0 ? "#fff" : CLASES[w.c]}" stroke="${w.v <= 0 ? "#6E8595" : "#fff"}" stroke-width="${w.v <= 0 ? 1.1 : .6}" opacity="${yo ? .9 : .15}"/>`});
  return `<svg class="serie" viewBox="0 0 ${W} ${H}" role="img" aria-label="${M.n} en cada muestra">${s}</svg><p class="fuentes">Cada punto es una muestra, en ${M.u}. La línea cortada marca ${M.umbral < 1 ? D(M.umbral) : N(M.umbral)}. Los vacíos quedaron bajo lo que el laboratorio podía medir.</p>`;
}
function ficha() {
  const f = $("ficha"), b = cuerpo && CUERPO.get(cuerpo); f.hidden = !b; $("app").classList.toggle("con-ficha", !!b); if (!b) return;
  const M = MEDIDAS[med], o = cuenta(b.e, med), alto = f.scrollTop, L = [...b.e].sort((p, q) => (q.y ?? -90) - (p.y ?? -90)).map(e => ({e, ...cuenta([e], med)})).filter(q => q.n), ind = b.fuera ? [] : G.filter(q => q.x !== null && b.e.some(e => e.x !== null && km(e, q) <= 5)), gr = DATA.grupos.map((n, i) => [n, ind.filter(q => q.g === i).length]).filter(q => q[1]), cx = CONTEXTO[b.b];
  f.innerHTML = `<button class="cerrar">Cerrar</button><h2>${b.b}</h2><p class="sub">Región de ${REGIONES[b.r]}, ${b.e.length} ${b.e.length === 1 ? "estación" : "estaciones"}. ${FUERA[b.b] || ""}</p>
    ${o.n ? `<p><b>${N(o.s)}</b> de ${N(o.n)} muestras estuvieron ${M.frase}.</p>` : ""}
    <h3>${M.n}${est ? ` en ${est.n}` : ""}</h3>${grafico(b)}
    ${cx ? `<div class="contexto"><p>${cx[0]}</p><p class="fuentes">Fuente, <a href="${cx[2]}">${cx[1]}</a>.</p></div>` : ""}
    ${L.length ? `<h3>Por estación, de norte a sur</h3><table class="est"><thead><tr><th>Estación</th><th>Muestras</th><th>Sobre ${M.umbral < 1 ? D(M.umbral) : N(M.umbral)}</th></tr></thead><tbody>${L.map(q => `<tr ${q.e === est ? "data-si" : ""}><td><button data-e="${q.e.i}" aria-pressed="${q.e === est}">${q.e.n}</button></td><td>${q.n}</td><td>${q.s}</td></tr>`).join("")}</tbody></table>` : ""}
    ${b.fuera ? "" : `<h3>Descargas industriales a 5 km o menos</h3><p>${ind.length ? `${ind.length} ${ind.length === 1 ? "establecimiento" : "establecimientos"} en 2024. ${gr.map(q => `${q[0]}, ${q[1]}`).join(". ")}.` : "Ninguna en el registro de 2024."}</p><p class="fuentes">No incluye los emisarios de aguas servidas. Estar cerca no prueba que una descarga explique una medición.</p>`}`;
  f.scrollTop = alto;
}
function resaltar() {if (listo) map.setFilter("eleg", ["==", ["get", "i"], enMedido() && est ? est.i : -1])}
function elegir(b, e) {const nuevo = b !== cuerpo; cuerpo = b; est = e; if (zona && CUERPO.get(b).r !== zona) zona = 0; if (nuevo) $("ficha").scrollTop = 0; refrescar(nuevo ? 900 : undefined)}
function cerrarFicha() {cuerpo = est = null; refrescar(900)}

// ---------- Vistas y descargas ----------
const bajar = (blob, n) => {const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4e3)};
const csv = (f, n) => bajar(new Blob(["\ufeff" + f.map(r => r.join(";")).join("\r\n")], {type: "text/csv"}), n);
const simple = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-");
const orden = () => [...CUERPO.values()].map(c => ({c, ...cuenta(c.e, med), v: TRAMOS.map((_, i) => cuenta(c.e, med, i))})).filter(o => o.n).sort((a, b) => b.c.y - a.c.y);
function tabla() {
  const M = MEDIDAS[med], t = orden();
  $("t-medida").textContent = `${M.n}. Porcentaje de muestras sobre ${M.umbral < 1 ? D(M.umbral) : N(M.umbral)} ${M.u}, de norte a sur. Entre paréntesis, el número de muestras. Con pocas muestras un solo resultado cambia mucho el porcentaje. Para ver otra medida, elígela en el mapa.`;
  $("tabla-b").tHead.innerHTML = `<tr><th>Bahía</th><th class="izq">Región</th><th class="izq">Todo el registro</th>${TRAMOS.map((k, i) => cuenta(E, med, i).n ? `<th>${k[0]}\u2011${String(k[1]).slice(2)}</th>` : "").join("")}</tr>`;
  const mx = Math.max(...t.map(o => o.pct));
  $("tabla-b").tBodies[0].innerHTML = t.map(o => `<tr data-b="${o.c.b}"><td><button>${o.c.b}</button></td><td class="izq">${REGIONES[o.c.r]}</td><td class="izq" style="white-space:nowrap"><span class="barra" style="width:${o.pct / mx * 6}rem"></span>${P(o.pct)} (${o.n})</td>${o.v.map((q, i) => cuenta(E, med, i).n ? `<td style="white-space:nowrap">${q.n ? `${P(q.pct)} (${q.n})` : ""}</td>` : "").join("")}</tr>`).join("");
}
function lamina() {
  map.once("render", () => {
    const k = devicePixelRatio || 1, H = $("escena").clientHeight, cab = 128, pie = 34, cv = document.createElement("canvas"), g = cv.getContext("2d"), c = caja(), W = c.f ? c.x1 + 18 : c.W, corte = c.y0 - 14, util = H - corte;
    cv.width = W * k; cv.height = (util + cab + pie) * k; g.scale(k, k); g.fillStyle = "#F4F7F9"; g.fillRect(0, 0, W, cv.height);
    const y = cab - corte; g.save(); g.beginPath(); g.rect(0, cab, W, util); g.clip(); g.drawImage(map.getCanvas(), 0, y, $("mapa").clientWidth, $("mapa").clientHeight); g.drawImage($("lienzo"), 0, y, c.W, H);
    g.textAlign = "center"; g.font = "400 14px Jost"; g.fillStyle = "#13233A"; const n = columnas(), an = (c.x1 - c.x0) / n;
    (enMedido() ? TRAMOS.map(t => `${an < 62 ? String(t[0]).slice(2) : t[0]}-${String(t[1]).slice(2)}`) : DATA.grupos).forEach((p, i) => {const w = p.split(" "); let l = "", f = 0; for (const q of w) {if (l && g.measureText(l + " " + q).width > an - 4) {g.fillText(l, c.x0 + (i + .5) * an, y + c.y1 + 18 + 16 * f++); l = q} else l = l ? l + " " + q : q} g.fillText(l, c.x0 + (i + .5) * an, y + c.y1 + 18 + 16 * f)});
    g.restore(); g.textAlign = "left"; g.fillStyle = "#13233A"; g.font = "500 32px Jost"; g.fillText($("titulo").textContent + (cuerpo ? `, ${cuerpo}` : ""), 20, 42); g.font = "400 16px Jost";
    const pal = $("lectura").textContent.split(" "); let l = "", yy = 68; for (const w of pal) {if (g.measureText(l + w).width > W - 40) {g.fillText(l, 20, yy); l = ""; yy += 20} l += w + " "} g.fillText(l, 20, yy);
    let x = W - 20; g.font = "400 14px Jost"; g.textAlign = "right"; if (enMedido()) {for (const s of [...$("leyenda").querySelectorAll(".puntos span")].reverse()) {g.fillStyle = "#43526A"; g.fillText(s.textContent, x, 38); x -= g.measureText(s.textContent).width + 11; g.beginPath(); g.arc(x, 33.5, 5.5, 0, 7); g.fillStyle = getComputedStyle(s.firstChild).backgroundColor; g.fill(); x -= 18} g.fillStyle = "#43526A"; g.fillText(`Máximo por estación, ${MEDIDAS[med].u}`, W - 20, 17)}
    else {g.fillStyle = "#43526A"; g.fillText(`${DATA.cargas[carga]}, el tamaño crece con las toneladas`, W - 20, 17)}
    g.textAlign = "left"; g.fillStyle = "#43526A"; g.fillText(`${enMedido() ? "Datos de Directemar, publicados por el Ministerio del Medio Ambiente." : "Datos del RETC 2024 y de la SMA."} Relieve GEBCO 2024. Nadir, Camilo López Barra.`, 20, util + cab + 22);
    cv.toBlob(b => bajar(b, `nadir-mar-${simple(enMedido() ? MEDIDAS[med].n : "descargas " + DATA.cargas[carga])}${enMedido() ? per < 0 ? "" : "-" + TRAMOS[per].join("-") : rub < 0 ? "" : "-" + simple(DATA.grupos[rub])}${cuerpo ? "-" + simple(cuerpo) : zona ? "-" + simple(REGIONES[zona]) : ""}.png`));
  }); map.triggerRepaint();
}

// ---------- Arranque ----------
$("medida").innerHTML = MEDIDAS.map((m, i) => `<option value="${i}">${m.n}</option>`).join(""); $("carga").innerHTML = DATA.cargas.map((m, i) => `<option value="${i}">${m}</option>`).join(""); $("zona").innerHTML = Object.entries(REGIONES).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");
$("medidas").innerHTML = MEDIDAS.map(m => `<p><b>${m.n}.</b> ${m.e} ${m.q}</p>`).join(""); $("docs").innerHTML = FUENTES.map(f => `<li><a href="${f[1]}">${f[0]}</a></li>`).join("");
$("tabla-r").tBodies[0].innerHTML = Object.entries(DATA.raros).map(([n, [t, d]]) => `<tr><td>${n}</td><td>${N(t)}</td><td>${N(d)} veces, ${D(d / t * 100, 2)} %</td></tr>`).join("");
{
  const col = [0, 1, 2, 3, 4, 5, 6, 7], fijas = E.filter(e => col.every(i => e.max[0][i])), CIFRAS = {usadas: DATA.usadas, estaciones: E.length, cuerpos: CUERPO.size, fijas: fijas.length, fijas0: P(cuenta(fijas, 0, 0).pct), fijas1: P(cuenta(fijas, 0, 7).pct), establecimientos: G.length, emisarios: DATA.emisarios_mar, sinLugar: DATA.sin_lugar};
  document.querySelectorAll("[data-c]").forEach(e => {const v = CIFRAS[e.dataset.c]; if (v !== undefined) e.textContent = typeof v === "number" ? N(v) : v});
}
document.addEventListener("click", ev => {
  const fila = ev.target.closest("tr[data-b]"); if (fila) {$("v-bahias").close(); if (!enMedido()) modo = "medido"; per = -1; cuerpo = null; return elegir(fila.dataset.b, null)}
  const b = ev.target.closest("button"); if (!b) return;
  if (b.dataset.modo) ponerModo(b.dataset.modo);
  else if (b.dataset.p) {const i = b.dataset.p; ponerCol(+i); $("periodos").querySelector(`[data-p="${i}"]`)?.focus({preventScroll: true})}
  else if (b.id === "juntos") {per = rub = -1; refrescar()}
  else if (b.dataset.e) {const e = E[+b.dataset.e]; est = est === e ? null : e; refrescar(); $("ficha").querySelector(`[data-e="${e.i}"]`)?.focus({preventScroll: true})}
  else if (b.dataset.vista) {tabla(); $("v-" + b.dataset.vista).showModal()}
  else if (b.classList.contains("cerrar")) {const d = b.closest("dialog"); d ? d.close() : cerrarFicha()}
  else if (b.id === "mas" || b.id === "menos") map?.[b.id === "mas" ? "zoomIn" : "zoomOut"]();
  else if (b.id === "todo") ponerZona(0);
  else if (b.id === "lamina" && listo) lamina();
  else if (b.id === "csv-b") csv([["bahia", "region", "medida", "umbral", "muestras", "sobre_umbral", "porcentaje", ...TRAMOS.flatMap(t => [`muestras_${t.join("_")}`, `sobre_${t.join("_")}`])], ...orden().map(o => [o.c.b, REGIONES[o.c.r], MEDIDAS[med].n, MEDIDAS[med].umbral, o.n, o.s, o.pct.toFixed(1), ...o.v.flatMap(q => [q.n, q.s])])], `nadir-mar-bahias-${simple(MEDIDAS[med].n)}.csv`);
  else if (b.id === "csv-m") csv([["estacion", "nombre", "bahia", "region", "latitud", "longitud", "anio", "semestre", "bajo_limite", "valor", "unidad"], ...E.flatMap(e => e.s[med].map(w => [e.cod, e.n, e.b, REGIONES[e.r], e.y ?? "", e.x ?? "", w.a, w.t % 2 + 1, w.v <= 0 ? "si" : "no", Math.abs(w.v), MEDIDAS[med].u]))], `nadir-mar-mediciones-${simple(MEDIDAS[med].n)}.csv`);
});
$("medida").addEventListener("change", ev => ponerMedida(+ev.target.value)); $("carga").addEventListener("change", ev => {carga = +ev.target.value; refrescar()}); $("zona").addEventListener("change", ev => ponerZona(+ev.target.value));
addEventListener("keydown", ev => {if (ev.key === "Escape" && !$("ficha").hidden && !document.querySelector("dialog[open]")) cerrarFicha()});
const leerEnlace = () => {
  const p = new URLSearchParams(location.hash.slice(1)); modo = p.has("descargas") ? "descargas" : "medido"; carga = DATA.cargas[+p.get("descargas")] ? +p.get("descargas") : 0; rub = p.has("rubro") && DATA.grupos[+p.get("rubro")] ? +p.get("rubro") : -1;
  med = MEDIDAS[+p.get("medida")] ? +p.get("medida") : 0; per = TRAMOS.findIndex(t => t[0] === +p.get("desde")); if (per >= 0 && !cuenta(E, med, per).n) per = -1; zona = REGIONES[+p.get("zona")] ? +p.get("zona") : 0;
  est = enMedido() && E.find(e => e.cod === p.get("estacion")) || null; cuerpo = est ? est.b : enMedido() && CUERPO.has(p.get("bahia")) ? p.get("bahia") : null;
};
leerEnlace(); ficha(); textos(); altoAntes = $("portada").offsetHeight;
let anchoAntes = innerWidth;
new ResizeObserver(() => {if (!listo) return; map.resize(); const cambia = innerWidth !== anchoAntes; anchoAntes = innerWidth; botones(); if (cambia || !movil.matches) encuadrar(0); dibujar()}).observe($("escena"));
addEventListener("hashchange", () => {leerEnlace(); refrescar(0)});
document.fonts.load("500 16px Jost").finally(() => document.fonts.load("400 16px Jost").finally(() => {
  try {iniciar()} catch (e) {$("mapa").innerHTML = "<p style='padding:1rem'>Este navegador no puede dibujar el mapa porque tiene desactivada la aceleración gráfica (WebGL). Las cifras están en la vista Bahías.</p>"}
}));
