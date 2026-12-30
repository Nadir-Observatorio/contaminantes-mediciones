"use strict";
const $ = id => document.getElementById(id);
const N = v => Math.round(v).toLocaleString("es-CL"), D = (v, n = 1) => v.toLocaleString("es-CL", {minimumFractionDigits: n, maximumFractionDigits: n});
const movil = matchMedia("(max-width:860px),(max-aspect-ratio:1/1)"), quieto = matchMedia("(prefers-reduced-motion:reduce)");

// ---------- Datos ----------
const PER = DATA.periodos, NP = PER.length, decirPer = i => PER[i].replace("-", " y ");
const C = DATA.centros.map(([c, x, y, r, m, b, a, v, o], i) => {
  const s = PER.map((_, k) => v && v[k] !== "-" ? +v[k] : -1), con = s.filter(q => q >= 0).length;
  return {i, c, x, y, r, m: DATA.comunas[m], b, a, s, o, con, an: s.filter(q => q === 1).length};
});
const LEIDOS = C.filter(c => c.con), BARRIO = new Map();
for (const c of C) if (c.b) {let b = BARRIO.get(c.b); if (!b) BARRIO.set(c.b, b = {b: c.b, c: [], con: 0, an: 0}); b.c.push(c); b.con += c.con; b.an += c.an}
const BARRIOS = [...BARRIO.values()].map(b => {
  const xs = b.c.map(c => c.x), ys = b.c.map(c => c.y), cuenta = f => {const m = new Map(); b.c.forEach(c => m.set(f(c), (m.get(f(c)) || 0) + 1)); return [...m].sort((p, q) => q[1] - p[1]).map(p => p[0])};
  return Object.assign(b, {caja: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], r: cuenta(c => c.r)[0], com: cuenta(c => c.m), pct: b.con ? b.an / b.con * 100 : 0});
});
const oficial = (per, r) => {const an = PER[per].split("-").map(Number), q = DATA.oficial.filter(o => an.includes(o[0]) && (!r || o[1] === r)), a = q.reduce((s, o) => s + o[2], 0), n = q.reduce((s, o) => s + o[3], 0); return {a, n, t: a + n, pct: n / (a + n) * 100}};
const porAnio = (a, r) => {const q = DATA.oficial.filter(o => o[0] === a && (!r || o[1] === r)), x = q.reduce((s, o) => s + o[2], 0), n = q.reduce((s, o) => s + o[3], 0); return {a: x, n, t: x + n, pct: n / (x + n) * 100}};
const ANOF = [...new Set(DATA.oficial.map(o => o[0]))].sort();
const FECHADOS = C.filter(c => c.a), E0 = Math.min(...FECHADOS.map(c => c.a)), E1 = Math.max(...ANOF, ...FECHADOS.map(c => c.a));
const enZona = c => !zona || c.r === zona;
const sinMapa = per => PER[per] === "2022";

// ---------- Estado ----------
let modo = "fondo", per = -1, zona = 0, anio = E1, barrio = null, centro = null, map = null, listo = false, raton = null, reloj = 0;
const enFondo = () => modo === "fondo";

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
  geo("barrios", DATA.barrios);
  capa("barrio-f", "fill", "barrios", {"fill-color": "#0B1A2E", "fill-opacity": 0});
  capa("barrio-l", "line", "barrios", {"line-color": "#24425F", "line-width": ["interpolate", ["linear"], ["zoom"], 6, .5, 9, 1.4], "line-opacity": ["interpolate", ["linear"], ["zoom"], 5.4, 0, 6.6, .55]}, {}, {minzoom: 5.4});
  // El relieve termina en los 28° S. La franja lo funde con el fondo
  geo("borde", fc(Array.from({length: 14}, (_, i) => ({type: "Feature", properties: {o: 1 - i / 14}, geometry: {type: "Polygon", coordinates: [[[-105, -27.8 - i * .35], [-43, -27.8 - i * .35], [-43, -28.15 - i * .35], [-105, -28.15 - i * .35], [-105, -27.8 - i * .35]]]}})))); capa("borde", "fill", "borde", {"fill-color": "#97B8CB", "fill-opacity": ["get", "o"], "fill-antialias": false}, {}, {maxzoom: 6});
  capa("costa", "line", "regiones", {"line-color": "#5B6B80", "line-width": ["interpolate", ["linear"], ["zoom"], 4, .3, 9, 1.2], "line-opacity": ["interpolate", ["linear"], ["zoom"], 4, .28, 6.5, .75]});
  capa("barrio-e", "line", "barrios", {"line-color": "#0B1A2E", "line-width": 2.6}, {}, {filter: ["==", ["get", "b"], ""]});
  geo("cen", fc([]));
  const r = (a, b, c) => ["match", ["get", "t"], 0, a, 1, b, c];
  capa("cen", "circle", "cen", {"circle-radius": ["interpolate", ["linear"], ["zoom"], 3.5, r(1, 1.7, 2.8), 6.5, r(2, 3.6, 5), 10, r(5, 8.5, 10.5)],
    "circle-color": ["get", "k"], "circle-opacity": ["match", ["get", "t"], 0, .35, .95], "circle-stroke-color": ["match", ["get", "t"], 0, "#43526A", "#fff"], "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 4, .25, 7, .9]}, {"circle-sort-key": ["get", "o"]});
  capa("eleg", "circle", "cen", {"circle-radius": 14, "circle-color": "rgba(0,0,0,0)", "circle-stroke-color": "#0B1A2E", "circle-stroke-width": 2.5}, {}, {filter: ["==", ["get", "i"], -1]});
  const texto = (tam, extra = {}) => ({"text-font": ["Jost"], "text-size": tam, "text-max-width": 7, ...extra}), halo = {"text-color": "#13233A", "text-halo-color": "rgba(255,255,255,.9)", "text-halo-width": 1.5};
  geo("mares", fc([["Océano Pacífico", -77.4, -46.6], ["Golfo de Penas", -75.35, -47.35], ["Estrecho de Magallanes", -74.9, -52.75], ["Cabo de Hornos", -67.3, -56.15], ["Golfo Corcovado", -73.35, -43.62]].map(([n, x, y], i) => punto([x, y], {n, i}))));
  capa("mares", "symbol", "mares", {...halo, "text-color": "#245672"}, texto(["interpolate", ["linear"], ["zoom"], 3.5, 12, 7, 15], {"text-field": ["get", "n"]}), {filter: ["<=", ["get", "i"], ["step", ["zoom"], 0, 3.9, 3, 5.5, 4]]});
  geo("rotulos", fc(BARRIOS.map(b => punto([(b.caja[0] + b.caja[2]) / 2, (b.caja[1] + b.caja[3]) / 2], {b: b.b}))));
  capa("rotulos", "symbol", "rotulos", {...halo, "text-color": "#24425F"}, texto(["interpolate", ["linear"], ["zoom"], 6.8, 12, 9, 17], {"text-field": ["get", "b"], "text-variable-anchor": ["center", "top", "bottom", "left", "right"], "text-radial-offset": .8}), {minzoom: 6.8});
  geo("ciudades", fc(BASE.ciudades.features.filter(c => c.geometry.coordinates[1] < -39.5))); const filtro = {filter: ["<=", ["get", "r"], ["step", ["zoom"], 4, 5, 6, 6.2, 7, 7, 8]]};
  capa("ciudades-p", "circle", "ciudades", {"circle-radius": 2.3, "circle-color": "#13233A", "circle-stroke-color": "#fff", "circle-stroke-width": 1}, {}, filtro);
  capa("ciudades", "symbol", "ciudades", halo, texto(["interpolate", ["linear"], ["zoom"], 3.5, 12.5, 8, 15], {"text-field": ["get", "n"], ...nombres(), "symbol-sort-key": ["get", "r"]}), filtro);
  return s;
}
const color = c => per < 0 ? (c.con ? VECES[Math.min(3, c.an)] : VACIO) : c.s[per] < 0 ? VACIO : c.s[per] ? ROJO : VERDE;
const clase = c => per < 0 ? (c.con ? c.an ? 2 : 1 : 0) : c.s[per] < 0 ? 0 : c.s[per] ? 2 : 1;
const puntosMapa = () => fc((enFondo() ? C : FECHADOS.filter(c => c.a <= anio)).map(c => punto([c.x, c.y], enFondo() ? {i: c.i, k: color(c), t: clase(c), o: clase(c) * 10 + c.an} : {i: c.i, k: c.a === anio ? "#D9503F" : "#1F5F86", t: c.a === anio ? 2 : 1, o: c.a})));
function margenes() {
  if (movil.matches) return {top: 26, bottom: enFondo() ? 96 : 88};
  const p = $("portada"); return {top: p.offsetTop + p.offsetHeight + 34, bottom: enFondo() ? 128 : 160};
}
function encuadrar(ms = 900) {
  if (!listo) return;
  const p = margenes(), W = $("mapa").clientWidth, H = $("mapa").clientHeight, my = l => Math.log(Math.tan(Math.PI / 4 + l * Math.PI / 360));
  let [sur, norte] = BANDAS[zona], cx = {0: -72.4, 10: -73.1, 11: -73.7, 12: -72.6}[zona], ancho = 0; const b = barrio && BARRIO.get(barrio);
  if (b) {const [o, s, e, n] = b.caja, m = Math.max(.05, (n - s) * .12); sur = s - m; norte = n + m; cx = (o + e) / 2; ancho = e - o}
  // La latitud manda para que el mapa y el gráfico calcen. El ancho solo la limita al acercar un barrio.
  const y0 = my(norte), y1 = my(sur), alto = Math.max(60, H - p.top - p.bottom); if (H < 80 || W < 40) return;
  let z = Math.log2(alto / (y0 - y1) * 2 * Math.PI / 512); if (ancho) z = Math.min(z, Math.log2(Math.max(40, W - 70) / ancho * 360 / 512)); z = Math.min(z, 10);
  const esc = 512 * 2 ** z / (2 * Math.PI), cy = (y0 + y1) / 2 + (p.top - p.bottom) / 2 / esc, cam = {center: [cx, (2 * Math.atan(Math.exp(cy)) - Math.PI / 2) * 180 / Math.PI], zoom: z};
  quieto.matches || !ms ? map.jumpTo(cam) : map.easeTo({...cam, duration: ms});
}
const decir = c => {
  if (!enFondo()) return c.a ? `Concesión de ${c.a}` : "Sin fecha";
  if (per >= 0) return c.s[per] < 0 ? `Sin resultado en ${decirPer(per)}` : `${c.s[per] ? "Anaeróbico" : "Aeróbico"} en ${decirPer(per)}`;
  return c.con ? `${c.an} de ${c.con} ${c.con === 1 ? "resultado" : "resultados"} anaeróbicos` : "Sin resultados leídos";
};
function iniciar() {
  map = new maplibregl.Map({container: "mapa", style: estilo(), center: [-72.4, -49], zoom: 4, minZoom: 1.8, maxZoom: 11, attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false, maxPitch: 0, fadeDuration: quieto.matches ? 0 : 150, canvasContextAttributes: {preserveDrawingBuffer: !movil.matches}, maxBounds: [[-179, -80], [40, 60]], renderWorldCopies: false, cooperativeGestures: movil.matches, locale: {"CooperativeGesturesHandler.MobileHelpText": "Usa dos dedos para mover el mapa", "CooperativeGesturesHandler.WindowsHelpText": "Usa Ctrl y la rueda para acercar", "CooperativeGesturesHandler.MacHelpText": "Usa ⌘ y la rueda para acercar"}});
  map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation(); window.mapa = map;
  map.on("load", () => {listo = true; map.moveLayer("ciudades"); pintar(); encuadrar(0); resaltar(); dibujar(); document.body.dataset.listo = "1"});
  map.on("move", dibujar);
  const cerca = p => {const f = map.queryRenderedFeatures([[p.x - 9, p.y - 9], [p.x + 9, p.y + 9]], {layers: ["cen"]}).map(q => C[q.properties.i]), dd = e => {const q = map.project([e.x, e.y]); return Math.hypot(q.x - p.x, q.y - p.y)}; return f.sort((a, b) => dd(a) - dd(b))[0]};
  const barrioEn = p => map.queryRenderedFeatures(p, {layers: ["barrio-f"]})[0]?.properties.b;
  map.on("mousemove", e => {
    if (movil.matches) return; const c = cerca(e.point), b = barrioEn(e.point); map.getCanvas().style.cursor = c || b ? "pointer" : "";
    raton = {lat: map.unproject(e.point).lat}; dibujar();
    if (c) return nota(e.point.x, e.point.y, `<b>Centro ${c.c}</b>${c.m}${c.b ? ", barrio " + c.b : ""}<br>${decir(c)}`);
    b ? nota(e.point.x, e.point.y, `<b>Barrio ${b}</b>${BARRIO.get(b).c.length} concesiones de salmones`) : ocultar();
  });
  map.on("mouseout", () => {raton = null; ocultar(); dibujar()});
  map.on("click", e => {const c = cerca(e.point); if (c) return elegir(c.b, c); const b = barrioEn(e.point); if (b) elegir(b, null)});
}

// ---------- Gráfico. Cada columna es el mapa angostado, con la misma latitud ----------
function caja() {
  const W = $("escena").clientWidth, H = $("escena").clientHeight, m = $("mapa").clientWidth, p = margenes(), chico = movil.matches, f = !chico && !$("ficha").hidden ? $("ficha").offsetWidth : 0;
  return {W, H, m, x0: m + (chico ? 34 : 58), x1: W - (chico ? 8 : f ? f + 20 : 44), y0: p.top, y1: H - p.bottom, chico, f};
}
let pedido = 0;
const dibujar = () => {if (!pedido) pedido = requestAnimationFrame(() => {pedido = 0; pintarLienzo()})};
function tramo() {const b = map.getBounds(); return [Math.max(b.getWest(), -76), Math.min(b.getEast(), -70.3)]}
const enCol = (c, k, lon, [o, e]) => {const w = (c.x1 - c.x0) / NP, a = c.chico ? 2 : 6; return c.x0 + k * w + a + (lon - o) / (e - o) * (w - 2 * a)};
const enAnio = (c, a) => c.x0 + (a - E0) / (E1 - E0 + 1) * (c.x1 - c.x0);
function pintarLienzo() {
  if (!listo) return;
  const cv = $("lienzo"), k = devicePixelRatio || 1, c = caja(), g = cv.getContext("2d"), {W, H, x0, x1, y0, y1, m, chico} = c;
  if (cv.width !== Math.round(W * k) || cv.height !== Math.round(H * k)) {cv.width = Math.round(W * k); cv.height = Math.round(H * k)}
  g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
  const py = l => map.project([-72, l]).y, tam = chico ? 12 : 13.5, z = map.getZoom(), lon = tramo();
  const letra = (s, x, y, al = "left", peso = 400, col = "#43526A", tm = tam) => {g.font = `${peso} ${tm}px Jost`; g.textAlign = al; g.fillStyle = col; g.fillText(s, x, y)};
  const disco = (x, y, r, col, borde) => {g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = col; g.fill(); if (borde) {g.strokeStyle = borde; g.lineWidth = .8; g.stroke()}};
  g.fillStyle = "#fff"; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
  const crece = Math.max(0, Math.min(1, (z - 4.4) / 4.5));
  if (enFondo()) {
    const w = (x1 - x0) / NP;
    for (let i = 0; i < NP; i++) {
      if (i % 2) {g.fillStyle = "#EEF2F5"; g.fillRect(x0 + i * w, y0, w, y1 - y0)}
      if (i === per) {g.fillStyle = "#E3EAF0"; g.fillRect(x0 + i * w, y0, w, y1 - y0)}
      if (sinMapa(i)) {const a = Math.max(y0, py(-50.6)), b = Math.min(y1, py(-55.7)); if (b > a) {g.save(); g.beginPath(); g.rect(x0 + i * w, a, w, b - a); g.clip(); g.strokeStyle = "#C3CDD7"; g.lineWidth = 1; for (let q = -(b - a); q < w; q += 7) {g.beginPath(); g.moveTo(x0 + i * w + q, b); g.lineTo(x0 + i * w + q + (b - a), a); g.stroke()} g.restore()}}
    }
    const R = chico ? [1.1, 1.5] : [1.6, 2.3], suma = [4, 5.5];
    for (const paso of [0, 1]) for (const q of LEIDOS) {
      if (q.x < lon[0] || q.x > lon[1]) continue; const y = py(q.y); if (y < y0 - 9 || y > y1 + 9) continue;
      const fuera = !enZona(q) || (barrio && q.b !== barrio);
      for (let i = 0; i < NP; i++) if (q.s[i] === paso) {g.globalAlpha = fuera ? .16 : 1; disco(enCol(c, i, q.x, lon), y, R[paso] + suma[paso] * crece * (chico ? .5 : .8), paso ? ROJO : VERDE, crece > .35 ? "#fff" : null)}
    }
    g.globalAlpha = 1;
    if (centro) {const y = py(centro.y); g.strokeStyle = "#13233A"; g.lineWidth = 1.6; for (let i = 0; i < NP; i++) {g.globalAlpha = centro.s[i] < 0 ? .3 : 1; g.beginPath(); g.arc(enCol(c, i, centro.x, lon), y, 5 + 5 * crece * (chico ? .5 : .8), 0, 7); g.stroke()} g.globalAlpha = 1}
  } else {
    for (let a = Math.ceil(E0 / 5) * 5; a <= E1; a += 10) {g.fillStyle = "#EEF2F5"; g.fillRect(enAnio(c, a), y0, enAnio(c, a + 5) - enAnio(c, a), y1 - y0)}
    const w = (x1 - x0) / (E1 - E0 + 1);
    for (const q of FECHADOS) {
      const y = py(q.y); if (y < y0 - 5 || y > y1 + 5) continue; const x = enAnio(c, q.a) + (.12 + .76 * Math.min(1, Math.max(0, (q.x + 76) / 5.7))) * w;
      g.globalAlpha = (q.a > anio ? .18 : .85) * (!enZona(q) || (barrio && q.b !== barrio) ? .2 : 1); disco(x, y, (chico ? 1.2 : 2) + 2.5 * crece, q.a === anio ? "#D9503F" : "#1F5F86");
    }
    g.globalAlpha = 1;
  }
  g.restore();
  // Latitudes y regiones, compartidas con el mapa
  const paso = z < 5.4 ? 2 : z < 6.8 ? 1 : z < 8.2 ? .5 : .1;
  for (let i = Math.floor(-40 / paso); i >= -57 / paso; i--) {const l = i * paso, y = py(l); if (y < y0 + 4 || y > y1 - 2) continue; g.fillStyle = "#13233A"; g.globalAlpha = .55; g.fillRect(x0 - 5, y, 5, 1); g.fillRect(m, y, 5, 1); g.globalAlpha = 1; letra((paso < 1 ? D(-l) : Math.round(-l)) + "°", x0 - 8, y + 4.5, "right")}
  if (!chico && !c.f) for (const r of [10, 11, 12]) {
    const [s, n] = {10: [-43.9, -41], 11: [-46.6, -43.95], 12: [-55.2, -51]}[r], a = Math.max(y0, py(n)), b = Math.min(y1, py(s)); if (b - a < 40) continue;
    g.save(); g.translate(x1 + 17, (a + b) / 2); g.rotate(Math.PI / 2); letra(ZONAS[r], 0, 0, "center", 400, "#43526A", b - a < 70 ? 12 : tam); g.restore(); g.fillStyle = "#9FAEBD"; g.fillRect(x1 + 5, a, 1.5, b - a);
  }
  // Barras
  if (enFondo()) {
    const w = (x1 - x0) / NP, alto = chico ? 26 : 34, base = y1 + (chico ? 74 : 88), of = PER.map((_, i) => oficial(i, zona)), mx = Math.max(30, ...of.map(o => o.pct));
    of.forEach((o, i) => {const h = o.pct / mx * alto; g.fillStyle = ROJO; g.globalAlpha = per < 0 || per === i ? 1 : .4; g.fillRect(x0 + i * w + (chico ? 2 : 6), base - h, w - (chico ? 4 : 12), h); g.globalAlpha = 1; if (!chico || i === per || per < 0 && !(i % 2)) letra(N(o.pct) + (chico ? "" : " %"), x0 + (i + .5) * w, base - h - 4, "center", 500, "#13233A", chico ? 11.5 : tam)});
    g.fillStyle = "#9FAEBD"; g.fillRect(x0, base, x1 - x0, 1);
    letra(chico ? "% de informes anaeróbicos" : `Informes con resultado anaeróbico, ${zona ? ZONAS[zona] : "de Los Lagos a Magallanes"}`, x0, base + (chico ? 15 : 18));
  } else {
    const w = (x1 - x0) / (E1 - E0 + 1), alto = chico ? 30 : 48, base = y1 + (chico ? 62 : 70), n = a => FECHADOS.filter(q => q.a === a && enZona(q)).length, v = []; for (let a = E0; a <= E1; a++) v.push(n(a)); const mx = Math.max(...v);
    v.forEach((q, i) => {const a = E0 + i, h = q / mx * alto; g.globalAlpha = a > anio ? .25 : 1; g.fillStyle = a === anio ? "#D9503F" : "#1F5F86"; g.fillRect(x0 + i * w + .5, base - h, w - (chico ? .8 : 2), h); g.globalAlpha = 1; if (!(a % (chico ? 10 : 5)) && Math.abs(a - anio) > (chico ? 7 : 2) || a === anio) letra(a, Math.min(x1 - 12, x0 + (i + .5) * w), base + 16, "center", a === anio ? 500 : 400, a === anio ? "#13233A" : "#43526A")});
    letra(N(v[anio - E0]), x0 + (anio - E0 + .5) * w, base - v[anio - E0] / mx * alto - 4, "center", 500, "#13233A");
    g.fillStyle = "#9FAEBD"; g.fillRect(x0, base, x1 - x0, 1); letra(chico ? "Por año" : "Concesiones por año", x0, y1 + 16);
    g.fillStyle = "#13233A"; g.fillRect(enAnio(c, anio + 1) - .75, y0 - 6, 1.5, y1 - y0 + 6);
  }
  if (raton) {const y = py(raton.lat); if (y > y0 && y < y1) {g.globalAlpha = .5; g.fillStyle = "#13233A"; g.fillRect(0, y, x1, 1); g.globalAlpha = 1}}
  const p = $("periodos"); p.hidden = !enFondo(); p.style.left = x0 + "px"; p.style.width = x1 - x0 + "px"; p.style.top = y1 + 2 + "px";
}
function enGrafico(ev) {
  const r = $("escena").getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, c = caja(); if (!listo || x < c.x0 || x > c.x1 || y < c.y0 || y > c.H - 6) return null;
  return {x, y, c, lat: map.unproject([10, y]).lat, dentro: y <= c.y1, u: enFondo() ? Math.min(NP - 1, Math.floor((x - c.x0) / (c.x1 - c.x0) * NP)) : Math.min(E1, E0 + Math.floor((x - c.x0) / (c.x1 - c.x0) * (E1 - E0 + 1)))};
}
function masCerca(p) {
  const lon = tramo(); let m = null, md = 13;
  for (const q of LEIDOS) {if (q.s[p.u] < 0 || q.x < lon[0] || q.x > lon[1] || !enZona(q)) continue; const d = Math.hypot(enCol(p.c, p.u, q.x, lon) - p.x, map.project([-72, q.y]).y - p.y) - q.s[p.u] * 2; if (d < md) {md = d; m = q}}
  return m;
}
let arrastra = false;
$("toque").addEventListener("pointermove", ev => {
  const p = enGrafico(ev); if (!p) {raton = null; ocultar(); return dibujar()}
  if (arrastra && !enFondo()) ponerAnio(p.u); if (ev.pointerType === "touch") return;
  raton = p.dentro ? {lat: p.lat} : null; dibujar(); $("toque").style.cursor = "crosshair";
  if (!enFondo()) {const q = FECHADOS.filter(c => c.a === p.u && enZona(c)); return nota(p.x, p.y, `<b>${p.u}</b>${q.length} ${q.length === 1 ? "concesión vigente" : "concesiones vigentes"} de ese año`)}
  if (!p.dentro) {const o = oficial(p.u, zona); return nota(p.x, p.y - 90, `<b>${decirPer(p.u)}</b>${N(o.n)} de ${N(o.t)} informes con resultado anaeróbico`)}
  const q = masCerca(p); if (q) {$("toque").style.cursor = "pointer"; return nota(p.x, p.y, `<b>Centro ${q.c}</b>${q.m}${q.b ? ", barrio " + q.b : ""}<br>${q.s[p.u] ? "Anaeróbico" : "Aeróbico"} en ${decirPer(p.u)}`)}
  sinMapa(p.u) && p.lat < -50.6 ? nota(p.x, p.y, "<b>Magallanes, 2022</b>El mapa publicado repite el de 2021") : ocultar();
});
$("toque").addEventListener("pointerleave", () => {raton = null; ocultar(); dibujar()});
$("toque").addEventListener("pointerdown", ev => {const p = enGrafico(ev); if (!p) return; parar(); if (!enFondo()) {arrastra = true; return ponerAnio(p.u)} const q = p.dentro && masCerca(p); q ? elegir(q.b, q) : ponerPer(p.u === per ? -1 : p.u)});
addEventListener("pointerup", () => {if (arrastra) guardar(); arrastra = false}); addEventListener("pointercancel", () => {arrastra = false});
function nota(x, y, h) {
  const e = $("nota"); e.innerHTML = h; e.hidden = false; const W = $("escena").clientWidth, H = $("escena").clientHeight, w = e.offsetWidth, a = e.offsetHeight;
  e.style.left = Math.max(4, x + 16 + w > W ? x - w - 16 : x + 16) + "px"; e.style.top = Math.max(4, Math.min(H - a - 8, y + 14)) + "px";
}
const ocultar = () => {$("nota").hidden = true};

// ---------- Textos ----------
const mediana = v => v.sort((a, b) => a - b)[Math.floor(v.length / 2)];
function textos() {ponerTextos(); vestir()}
function ponerTextos() {
  ponerRiesgo(modo);
  const lugar = zona ? ZONAS[zona] : "", q = LEIDOS.filter(enZona);
  if (!enFondo()) {
    const f = FECHADOS.filter(enZona), n = f.filter(c => c.a <= anio).length, md = r => mediana(FECHADOS.filter(c => c.r === r).map(c => c.a));
    $("titulo").textContent = zona ? `Las concesiones de salmones en ${lugar}` : "Las concesiones avanzaron hacia el sur";
    $("lectura").innerHTML = zona ? `La mitad de las concesiones vigentes de ${lugar} se había otorgado en ${md(zona)}. ${n === f.length ? `Hoy suman ${N(n)} con fecha conocida.` : `En ${anio} ya existían ${N(n)} de las ${N(f.length)} actuales.`}`
      : `La mitad de las concesiones vigentes de Los Lagos ya estaba otorgada en ${md(10)}. En Aysén eso ocurrió en ${md(11)} y en Magallanes, en ${md(12)}. ${n === f.length ? `Hoy suman ${N(n)} con fecha conocida.` : `En ${anio} existían ${N(n)} de las ${N(f.length)} actuales.`}`;
    $("leyenda").innerHTML = `<b>Concesiones vigentes hoy, según el año en que se otorgaron</b><div class="puntos"><span><i style="background:#D9503F"></i>${anio}</span><span><i style="background:#1F5F86"></i>Antes de ${anio}</span></div>`;
  } else {
    const of = ANOF.map(a => ({a, ...porAnio(a, zona)})).sort((a, b) => a.pct - b.pct), b0 = of[0], b1 = of.at(-1);
    $("titulo").textContent = per < 0 ? `El fondo bajo las salmoneras${zona ? " de " + lugar : ""}` : `El fondo en ${decirPer(per)}${zona ? ", " + lugar : ""}`;
    if (per < 0) {
      const rep = q.filter(c => c.con >= 4), dos = rep.filter(c => c.an >= 2).length;
      $("lectura").innerHTML = `Según el año, entre ${N(b0.pct)} y ${N(b1.pct)} de cada 100 informes encontraron el fondo en condición anaeróbica. ${rep.length ? `De los ${N(rep.length)} centros con cuatro resultados o más, ${N(dos)} la ${dos === 1 ? "tuvo" : "tuvieron"} dos veces o más.` : ""}`;
    } else {
      const o = oficial(per, zona), l = q.filter(c => c.s[per] >= 0), n = l.filter(c => c.s[per]).length, an = zona ? null : [10, 11, 12].map(r => [r, oficial(per, r).pct]).sort((a, b) => b[1] - a[1])[0];
      $("lectura").innerHTML = `${N(o.n)} de ${N(o.t)} informes dieron resultado anaeróbico, un ${N(o.pct)}\u00a0%.${an ? ` La proporción más alta fue la de ${ZONAS[an[0]]}, con ${N(an[1])}\u00a0%.` : ""} ${sinMapa(per) && zona === 12 ? "El mapa oficial de ese año no sirve para ubicarlos." : `El mapa ubica ${N(l.length)} centros, ${N(n)} de ellos anaeróbicos.`}`;
    }
    $("leyenda").innerHTML = per < 0 ? `<b>Veces que cada centro resultó anaeróbico</b><div class="puntos">${VECES.map((k, i) => `<span><i style="background:${k}"></i>${["Ninguna", "1", "2", "3 o más"][i]}</span>`).join("")}<span><i style="background:rgba(132,147,165,.35);box-shadow:inset 0 0 0 1px #43526A"></i>Sin dato</span></div>`
      : `<b>Resultado del informe, ${decirPer(per)}</b><div class="puntos"><span><i style="background:${ROJO}"></i>Anaeróbico</span><span><i style="background:${VERDE}"></i>Aeróbico</span><span><i style="background:rgba(132,147,165,.35);box-shadow:inset 0 0 0 1px #43526A"></i>Sin dato</span></div><button id="juntos">Ver todos los años juntos</button>`;
  }
  document.querySelectorAll(".modos button").forEach(b => b.setAttribute("aria-pressed", b.dataset.modo === modo));
  $("periodos").querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-pressed", i === per));
  $("pista").hidden = enFondo(); $("zona").value = zona;
}
function pintar() {if (listo) map.getSource("cen").setData(puntosMapa())}
function guardar() {
  const p = new URLSearchParams(); if (!enFondo()) p.set("concesiones", anio); else if (per >= 0) p.set("anio", PER[per]);
  if (zona) p.set("zona", zona); if (barrio) p.set("barrio", barrio); if (centro) p.set("centro", centro.c);
  try {history.replaceState(null, "", p.size ? "#" + p : location.pathname + location.search)} catch (e) { /* un archivo local puede impedirlo */ }
}
function ponerPer(i) {per = i; textos(); pintar(); ficha(); encuadrarSiCambia(); dibujar(); guardar()}
let altoAntes = 0;
const encuadrarSiCambia = () => {const h = $("portada").offsetHeight; if (h !== altoAntes) {altoAntes = h; encuadrar(0)}};
function ponerAnio(a, rodando) {anio = Math.max(E0, Math.min(E1, a)); $("anio").value = anio; $("fecha").textContent = anio; textos(); pintar(); ficha(); dibujar(); if (!rodando) guardar()}
function parar() {clearInterval(reloj); reloj = 0; $("icono").setAttribute("d", "M7 4l13 8-13 8z"); $("tocar").setAttribute("aria-label", "Reproducir")}
function rodar() {
  if (reloj) {parar(); return guardar()} if (anio >= E1) anio = E0 - 1;
  $("icono").setAttribute("d", "M6 4h4v16H6zM14 4h4v16h-4z"); $("tocar").setAttribute("aria-label", "Pausar");
  reloj = setInterval(() => {if (anio >= E1) {parar(); return guardar()} ponerAnio(anio + 1, true)}, 260);
}
function ponerModo(m) {parar(); modo = m; ocultar(); textos(); pintar(); ficha(); encuadrar(0); dibujar(); guardar()}
function ponerZona(z) {zona = z; barrio = centro = null; resaltar(); textos(); pintar(); ficha(); encuadrar(); dibujar(); guardar()}

// ---------- Ficha de barrio y centro ----------
const juntar = v => v.length < 2 ? v[0] : v.slice(0, -1).join(", ") + " y " + v.at(-1);
function ficha() {
  const f = $("ficha"), b = barrio && BARRIO.get(barrio), antes = f.hidden; f.hidden = !b && !centro; $("app").classList.toggle("con-ficha", !f.hidden); if (f.hidden) return antes;
  const lista = (b ? b.c : [centro]).filter(c => c.con || c === centro), alto = f.scrollTop, fechas = b ? b.c.filter(c => c.a).map(c => c.a) : [];
  const malla = `<div class="malla"><span></span>${PER.map(p => `<span class="m">${p.length > 4 ? "23-24" : p.slice(2)}</span>`).join("")}${lista.map(c => `<button data-c="${c.i}" aria-pressed="${c === centro}">${c.c}</button>${c.s.map((v, i) => `<i class="${v < 0 ? "" : v ? "n" : "a"}${enFondo() && i === per ? " hoy" : ""}" title="${decirPer(i)}, ${v < 0 ? "sin dato" : v ? "anaeróbico" : "aeróbico"}"></i>`).join("")}`).join("")}</div>`;
  f.innerHTML = `<button class="cerrar">Cerrar</button><h2>${b ? "Barrio " + b.b : "Centro " + centro.c}</h2><p class="sub">${b ? `${juntar(b.com)}, Región de ${ZONAS[b.r]}` : `${centro.m}, Región de ${ZONAS[centro.r]}. Sin barrio asignado.`}</p>
    ${b ? `<p>${b.c.length === 1 ? "Una concesión de salmones" : `${b.c.length} concesiones de salmones`}${fechas.length ? `, ${Math.min(...fechas) === Math.max(...fechas) ? `de ${fechas[0]}` : `otorgadas entre ${Math.min(...fechas)} y ${Math.max(...fechas)}`}` : ""}. ${b.con ? `De ${b.con} ${b.con === 1 ? "resultado leído" : "resultados leídos"}, <b>${b.an}</b> ${b.an === 1 ? "es anaeróbico" : "son anaeróbicos"}.` : "Ningún mapa oficial muestra resultados aquí."}</p>` : ""}
    ${centro ? detalle(centro) : ""}
    ${lista.some(c => c.con) ? `<h3>Resultados por centro, de norte a sur</h3>${malla}<div class="puntos fuentes"><span><i style="background:${ROJO}"></i>Anaeróbico</span><span><i style="background:${VERDE}"></i>Aeróbico</span><span>Vacío, sin dato</span></div>` : ""}
    ${b && lista.length < b.c.length ? `<p class="fuentes" style="margin-top:.7rem">${b.c.length - lista.length === 1 ? "Otra concesión del barrio no tiene" : `Otras ${b.c.length - lista.length} concesiones del barrio no tienen`} ningún resultado leído.</p>` : ""}
    <p class="fuentes" style="margin-top:.7rem">Leído de los mapas oficiales. No reemplaza el informe de cada centro.</p>`;
  f.scrollTop = alto; return antes;
}
const detalle = c => `<div class="centro"><h3>Centro ${c.c}</h3><dl class="datos"><dt>Comuna</dt><dd>${c.m}</dd><dt>Ubicación</dt><dd>${D(-c.y, 2)}° S, ${D(-c.x, 2)}° O</dd><dt>Año de la concesión</dt><dd>${c.a || "Sin fecha"}</dd><dt>Resultados anaeróbicos</dt><dd>${c.con ? `${c.an} de ${c.con}` : "Sin dato"}</dd><dt>Oxígeno a un metro del fondo, 2023 y 2024</dt><dd>${c.o < 0 ? "Sin dato" : OXIGENO[c.o] + " mg/L"}</dd></dl></div>`;
function resaltar() {if (!listo) return; map.setFilter("eleg", ["==", ["get", "i"], centro ? centro.i : -1]); map.setFilter("barrio-e", ["==", ["get", "b"], barrio || ""])}
function elegir(b, c, mover = true) {
  const nuevo = b !== barrio; barrio = b; centro = c; if (c && zona && c.r !== zona || b && zona && BARRIO.get(b).r !== zona) zona = 0;
  ficha(); resaltar(); textos(); if (nuevo && mover) {$("ficha").scrollTop = 0; b && encuadrar()} dibujar(); guardar();
}
function cerrarFicha() {barrio = centro = null; ficha(); resaltar(); encuadrar(); dibujar(); guardar()}

// ---------- Vistas y descargas ----------
const bajar = (blob, n) => {const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4e3)};
const csv = (f, n) => bajar(new Blob(["\ufeff" + f.map(r => r.join(";")).join("\r\n")], {type: "text/csv"}), n);
const ORDEN = BARRIOS.filter(b => b.con).sort((a, b) => b.an - a.an || b.pct - a.pct);
function tablas() {
  const tot = ORDEN.reduce((s, b) => s + b.an, 0); let s = 0, k = 0; while (s < tot / 2) s += ORDEN[k++].an;
  $("t-concentra").textContent = `${k} de los ${ORDEN.length} barrios con datos reúnen la mitad de los resultados anaeróbicos. ${ORDEN.filter(b => !b.an).length} no tienen ninguno.`;
  $("tabla-b").tHead.innerHTML = `<tr><th>Barrio</th><th class="izq">Comunas</th><th class="izq">Región</th><th>Concesiones</th><th>Resultados leídos</th><th class="izq">Anaeróbicos</th></tr>`;
  $("tabla-b").tBodies[0].innerHTML = ORDEN.map(b => `<tr data-b="${b.b}"><td><button data-b="${b.b}">${b.b}</button></td><td class="izq">${juntar(b.com)}</td><td class="izq">${ZONAS[b.r]}</td><td>${b.c.length}</td><td>${b.con}</td><td class="izq" style="white-space:nowrap"><span class="barra" style="width:${b.an / ORDEN[0].an * 9}rem"></span>${b.an}, ${N(b.pct)} %</td></tr>`).join("");
  const mx = Math.max(...ANOF.flatMap(a => [10, 11, 12].map(r => porAnio(a, r).pct)));
  $("tabla-a").tHead.innerHTML = `<tr><th>Año</th><th>Informes</th><th>Anaeróbicos</th>${[0, 10, 11, 12].map(r => `<th class="izq">${r ? ZONAS[r] : "Las tres regiones"}</th>`).join("")}</tr>`;
  $("tabla-a").tBodies[0].innerHTML = ANOF.map(a => {const t = porAnio(a); return `<tr><td>${a}</td><td>${N(t.t)}</td><td>${N(t.n)}</td>${[0, 10, 11, 12].map(r => {const o = porAnio(a, r); return `<td class="izq" style="white-space:nowrap"><span class="barra" style="width:${o.pct / mx * 5}rem"></span>${N(o.pct)} %</td>`}).join("")}</tr>`}).join("");
}
function lamina() {
  map.once("render", () => {
    const k = devicePixelRatio || 1, H = $("escena").clientHeight, cab = 122, pie = 34, cv = document.createElement("canvas"), g = cv.getContext("2d"), c = caja(), W = c.f ? c.x1 + 20 : c.W, corte = c.y0 - 34, util = H - corte - (enFondo() ? 0 : 62);
    cv.width = W * k; cv.height = (util + cab + pie) * k; g.scale(k, k); g.fillStyle = "#F4F7F9"; g.fillRect(0, 0, W, cv.height);
    const y = cab - corte; g.save(); g.beginPath(); g.rect(0, cab, W, util); g.clip(); g.drawImage(map.getCanvas(), 0, y, $("mapa").clientWidth, $("mapa").clientHeight); g.drawImage($("lienzo"), 0, y, c.W, H);
    if (enFondo()) {g.textAlign = "center"; g.font = "400 15px Jost"; g.fillStyle = "#13233A"; PER.forEach((p, i) => g.fillText(p, c.x0 + (i + .5) * (c.x1 - c.x0) / NP, y + c.y1 + 20))}
    g.restore(); g.textAlign = "left"; g.fillStyle = "#13233A"; g.font = "500 32px Jost"; g.fillText($("titulo").textContent + (barrio ? `, barrio ${barrio}` : ""), 20, 44); g.font = "400 16px Jost";
    const pal = $("lectura").textContent.split(" "); let l = "", yy = 72; for (const w of pal) {if (g.measureText(l + w).width > W - 40) {g.fillText(l, 20, yy); l = ""; yy += 21} l += w + " "} g.fillText(l, 20, yy);
    let x = W - 20; g.font = "400 14px Jost"; g.textAlign = "right"; const ley = [...$("leyenda").querySelectorAll(".puntos span")].reverse(); for (const s of ley) {g.fillStyle = "#43526A"; g.fillText(s.textContent, x, 40); x -= g.measureText(s.textContent).width + 11; g.beginPath(); g.arc(x, 35.5, 5.5, 0, 7); g.fillStyle = getComputedStyle(s.firstChild).backgroundColor; g.fill(); x -= 18}
    if (enFondo() && per < 0) {g.fillStyle = "#43526A"; g.fillText("Veces anaeróbico, 2015 a 2024", W - 20, 18)}
    g.textAlign = "left"; g.fillStyle = "#43526A"; g.fillText(`Datos de la Subsecretaría de Pesca y Acuicultura. ${enFondo() ? "Resultados leídos de los mapas de sus informes ambientales. " : ""}Relieve GEBCO 2024. Nadir, Camilo López Barra.`, 20, util + cab + 22);
    cv.toBlob(b => bajar(b, `nadir-salmoneras-${enFondo() ? per < 0 ? "2015-a-2024" : PER[per] : "concesiones-" + anio}${barrio ? "-barrio-" + barrio : zona ? "-" + ZONAS[zona].toLowerCase().replace(" ", "-").replace("é", "e") : ""}.png`));
  }); map.triggerRepaint();
}

// ---------- Arranque ----------
$("zona").innerHTML = Object.entries(ZONAS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");
$("periodos").innerHTML = PER.map((p, i) => `<button data-p="${i}" aria-label="${decirPer(i)}"></button>`).join("");
const rotular = () => $("periodos").querySelectorAll("button").forEach((b, i) => {b.textContent = movil.matches ? (PER[i].length > 4 ? "23+" : PER[i].slice(2)) : PER[i].length > 4 ? (innerWidth < 1250 || !$("ficha").hidden ? "2023-24" : PER[i]) : PER[i]});
$("informes").innerHTML = INFORMES.map(r => `<li><a href="${r[1]}">Informe ambiental de la acuicultura, ${r[0]}</a></li>`).join(""); $("geoportal").href = ORIGEN;
{
  const u = NP - 1, x = C.filter(c => c.s[u] === 1 && c.o >= 0), f = new Date(DATA.fecha + "T12:00:00Z");
  const CIFRAS = {anOx: x.length, anBajo: x.filter(c => c.o === 0).length, fecha: f.toLocaleDateString("es-CL", {day: "numeric", month: "long", year: "numeric", timeZone: "UTC"}), error: DATA.error, error95: DATA.error95 + " metros", lecturas: LEIDOS.reduce((s, c) => s + c.con, 0), con: LEIDOS.length, total: C.length, sinAnio: C.length - FECHADOS.length};
  document.querySelectorAll("[data-c]").forEach(e => {const v = CIFRAS[e.dataset.c]; if (v !== undefined) e.textContent = typeof v === "number" ? N(v) : v});
}
document.addEventListener("click", ev => {
  const fila = ev.target.closest("tr[data-b]"); if (fila) {$("v-barrios").close(); if (!enFondo()) {modo = "fondo"} per = -1; barrio = null; pintar(); elegir(fila.dataset.b, null); return rotular()}
  const b = ev.target.closest("button"); if (!b) return;
  if (b.dataset.modo) ponerModo(b.dataset.modo);
  else if (b.dataset.p) ponerPer(+b.dataset.p === per ? -1 : +b.dataset.p);
  else if (b.id === "juntos") ponerPer(-1);
  else if (b.dataset.c) {const i = +b.dataset.c; elegir(barrio, C[i] === centro ? null : C[i]); $("ficha").querySelector(`[data-c="${i}"]`)?.focus({preventScroll: true})}
  else if (b.dataset.vista) {tablas(); parar(); $("v-" + b.dataset.vista).showModal()}
  else if (b.classList.contains("cerrar")) {const d = b.closest("dialog"); d ? d.close() : cerrarFicha()}
  else if (b.id === "tocar") rodar();
  else if (b.id === "mas" || b.id === "menos") map?.[b.id === "mas" ? "zoomIn" : "zoomOut"]();
  else if (b.id === "todo") {barrio = centro = null; ponerZona(0)}
  else if (b.id === "lamina" && listo) lamina();
  else if (b.id === "csv-b") csv([["barrio", "comunas", "region", "concesiones", "resultados_leidos", "anaerobicos", "porcentaje"], ...ORDEN.map(q => [q.b, q.com.join(", "), ZONAS[q.r], q.c.length, q.con, q.an, q.pct.toFixed(1)])], "nadir-salmoneras-barrios.csv");
  else if (b.id === "csv-l") csv([["centro", "latitud", "longitud", "comuna", "barrio", "anio_concesion", ...PER], ...LEIDOS.map(q => [q.c, q.y, q.x, q.m, q.b || "", q.a || "", ...q.s.map(v => v < 0 ? "" : v ? "anaerobico" : "aerobico")])], "nadir-salmoneras-lecturas.csv");
  else if (b.id === "csv-a") csv([["anio", "region", "aerobicos", "anaerobicos", "porcentaje_anaerobico"], ...DATA.oficial.map(o => [o[0], ZONAS[o[1]], o[2], o[3], (o[3] / (o[2] + o[3]) * 100).toFixed(1)])], "nadir-salmoneras-anios.csv");
  rotular();
});
$("anio").min = E0; $("anio").max = E1; $("anio").addEventListener("input", ev => {parar(); ponerAnio(+ev.target.value)});
$("zona").addEventListener("change", ev => ponerZona(+ev.target.value));
addEventListener("keydown", ev => {if (ev.key === "Escape" && !$("ficha").hidden && !document.querySelector("dialog[open]")) cerrarFicha()});
const leerEnlace = () => {
  const p = new URLSearchParams(location.hash.slice(1)), a = +p.get("concesiones"); modo = p.has("concesiones") ? "expansion" : "fondo"; anio = a >= E0 && a <= E1 ? a : E1;
  per = PER.indexOf(p.get("anio")); zona = ZONAS[+p.get("zona")] ? +p.get("zona") : 0; centro = C.find(c => c.c === +p.get("centro")) || null; barrio = centro ? centro.b : BARRIO.has(p.get("barrio")) ? p.get("barrio") : null;
};
leerEnlace(); $("anio").value = anio; $("fecha").textContent = anio; textos(); ficha(); rotular(); altoAntes = $("portada").offsetHeight;
let anchoAntes = innerWidth;
new ResizeObserver(() => {if (!listo) return; map.resize(); const cambia = innerWidth !== anchoAntes; anchoAntes = innerWidth; rotular(); if (cambia || !movil.matches) encuadrar(0); dibujar()}).observe($("escena"));
addEventListener("hashchange", () => {leerEnlace(); $("anio").value = anio; $("fecha").textContent = anio; textos(); pintar(); ficha(); rotular(); resaltar(); encuadrar(0); dibujar()});
document.fonts.load("500 16px Jost").finally(() => document.fonts.load("400 16px Jost").finally(() => {
  try {iniciar()} catch (e) {$("mapa").innerHTML = "<p style='padding:1rem'>Este navegador no puede dibujar el mapa porque tiene desactivada la aceleración gráfica (WebGL). Las cifras están en las vistas Barrios y Años.</p>"}
}));
