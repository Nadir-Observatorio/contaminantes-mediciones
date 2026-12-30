"use strict";
// Piezas que comparten los visores de la serie: formato de cifras, base del mapa, notas, descargas y lámina.
const $ = id => document.getElementById(id);
const N = v => Math.round(v).toLocaleString("es-CL"), D = (v, n = 1) => v.toLocaleString("es-CL", {minimumFractionDigits: n, maximumFractionDigits: n});
const TON = v => v === 0 ? "0" : v < 1 ? D(v, v < .1 ? 3 : 2) : v < 10 ? D(v) : N(v);
const juntar = v => v.length < 2 ? v[0] : v.slice(0, -1).join(", ") + " y " + v.at(-1);
const mediana = v => {if (!v.length) return NaN; const o = [...v].sort((a, b) => a - b), n = o.length; return n % 2 ? o[n >> 1] : (o[n / 2 - 1] + o[n / 2]) / 2};
const movil = matchMedia("(max-width:860px),(max-aspect-ratio:1/1)"), quieto = matchMedia("(prefers-reduced-motion:reduce)");
const punto = (c, p) => ({type: "Feature", properties: p, geometry: {type: "Point", coordinates: c}}), fc = f => ({type: "FeatureCollection", features: f});
const simple = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-");
const bajar = (blob, n) => {const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4e3)};
const csv = (f, n) => bajar(new Blob(["\ufeff" + f.map(r => r.join(";")).join("\r\n")], {type: "text/csv"}), n);
const ocultar = () => {$("nota").hidden = true};
const Z = ["interpolate", ["linear"], ["zoom"]];
const halo = {"text-color": "#13233A", "text-halo-color": "rgba(255,255,255,.92)", "text-halo-width": 1.6};
const texto = (tam, extra = {}) => ({"text-font": ["Jost"], "text-size": tam, "text-max-width": 7, ...extra});

function nota(x, y, h) {
  const e = $("nota"); e.innerHTML = h; e.hidden = false; const W = $("escena").clientWidth, H = $("escena").clientHeight, w = e.offsetWidth, a = e.offsetHeight;
  e.style.left = Math.max(4, x + 16 + w > W ? x - w - 16 : x + 16) + "px"; e.style.top = Math.max(4, Math.min(H - a - 8, y + 14)) + "px";
}
// Estilo base. "armar" agrega las capas propias de cada visor entre el terreno y los nombres.
function estiloBase(armar) {
  const s = {version: 8, sources: {}, layers: []}, geo = (id, data) => {s.sources[id] = {type: "geojson", data, tolerance: .2}}, capa = (id, type, source, paint, layout = {}, o = {}) => s.layers.push({id, type, ...(source ? {source} : {}), paint, layout, ...o});
  capa("fondo", "background", null, {"background-color": "#97B8CB"});
  RELIEVE.forEach((r, i) => {s.sources["rel" + i] = {type: "image", url: r.url, coordinates: r.c}; capa("rel" + i, "raster", "rel" + i, {"raster-fade-duration": 0}, {}, rangoRelieve(r))});
  geo("vecinos", BASE.vecinos); capa("vecinos", "fill", "vecinos", {"fill-color": "#E9EDF0", "fill-opacity": .72, "fill-antialias": false});
  geo("regiones", BASE.regiones); capa("tierra", "fill", "regiones", {"fill-color": "#EDF0EE", "fill-antialias": false, "fill-opacity": [...Z, 7.4, 0, 9.4, .85]}, {}, {minzoom: 7.4});
  geo("lagos", BASE.lagos); capa("lagos", "fill", "lagos", {"fill-color": "#A9C7D7"});
  geo("rutas", BASE.rutas); capa("rutas", "line", "rutas", {"line-color": "#fff", "line-width": [...Z, 6, .6, 10, 2.6]}, {"line-cap": "round"}, {minzoom: 6});
  geo("borde", fc(Array.from({length: 12}, (_, i) => ({type: "Feature", properties: {o: 1 - i / 12}, geometry: {type: "Polygon", coordinates: [[[-124, -5.9 - i * .6], [-30, -5.9 - i * .6], [-30, -6.5 - i * .6], [-124, -6.5 - i * .6], [-124, -5.9 - i * .6]]]}})))); capa("borde", "fill", "borde", {"fill-color": "#97B8CB", "fill-opacity": ["get", "o"], "fill-antialias": false}, {}, {maxzoom: 5});
  capa("costa", "line", "regiones", {"line-color": "#5B6B80", "line-width": [...Z, 4, .3, 9, 1.2], "line-opacity": [...Z, 3, .25, 6.5, .75]});
  armar(geo, capa, "terreno");
  geo("ciudades", BASE.ciudades); const filtro = {filter: ["<=", ["get", "r"], ["step", ["zoom"], 3, 3.6, 4, 5, 6, 6.2, 7, 7, 8]]};
  capa("ciudades-p", "circle", "ciudades", {"circle-radius": 2.3, "circle-color": "#13233A", "circle-stroke-color": "#fff", "circle-stroke-width": 1}, {}, filtro);
  capa("ciudades", "symbol", "ciudades", halo, texto([...Z, 3, 12.5, 8, 15], {"text-field": ["get", "n"], ...nombres(), "symbol-sort-key": ["get", "r"]}), filtro);
  armar(geo, capa, "encima");
  return s;
}
const nuevoMapa = armar => {
  const m = new maplibregl.Map({container: "mapa", style: estiloBase(armar), center: [-72, -40], zoom: 4, minZoom: 1.6, maxZoom: 12.5, attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false, maxPitch: 0, fadeDuration: quieto.matches ? 0 : 150, canvasContextAttributes: {preserveDrawingBuffer: !movil.matches}, maxBounds: [[-179, -80], [40, 60]], renderWorldCopies: false, cooperativeGestures: movil.matches, locale: {"CooperativeGesturesHandler.MobileHelpText": "Usa dos dedos para mover el mapa", "CooperativeGesturesHandler.WindowsHelpText": "Usa Ctrl y la rueda para acercar", "CooperativeGesturesHandler.MacHelpText": "Usa ⌘ y la rueda para acercar"}});
  m.touchZoomRotate.disableRotation(); m.keyboard.disableRotation(); window.mapa = m; return m;
};
// Lienzo ajustado a la densidad de la pantalla
function lienzo(cv, W, H) {
  const k = devicePixelRatio || 1, g = cv.getContext("2d");
  if (cv.width !== Math.round(W * k) || cv.height !== Math.round(H * k)) {cv.width = Math.round(W * k); cv.height = Math.round(H * k)}
  g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
  g.letra = (s, x, y, al = "left", peso = 400, col = "#43526A", tm = 13.5) => {g.font = `${peso} ${tm}px Jost`; g.textAlign = al; g.fillStyle = col; g.fillText(s, x, y)};
  g.disco = (x, y, r, col, borde, gr = .8) => {g.beginPath(); g.arc(x, y, r, 0, 7); if (col) {g.fillStyle = col; g.fill()} if (borde) {g.strokeStyle = borde; g.lineWidth = gr; g.stroke()}};
  g.raya = (x0, y0, x1, y1, col, gr = 1, corte = []) => {g.beginPath(); g.setLineDash(corte); g.moveTo(x0, y0); g.lineTo(x1, y1); g.strokeStyle = col; g.lineWidth = gr; g.stroke(); g.setLineDash([])};
  return g;
}
function renglones(g, s, ancho) {const v = []; let l = ""; for (const w of s.split(" ")) {if (l && g.measureText(l + " " + w).width > ancho) {v.push(l); l = w} else l = l ? l + " " + w : w} return l ? [...v, l] : v}
// Lámina PNG: título, lectura, mapa, gráfico y crédito
function hacerLamina(corte, ancho, credito, archivo) {
  map.once("render", () => {
    const k = devicePixelRatio || 1, H = $("escena").clientHeight, W = ancho, cv = document.createElement("canvas"), g = cv.getContext("2d"); g.font = "400 17px Jost";
    const rg = renglones(g, $("lectura").textContent, W - 40), ley = [...$("leyenda").querySelectorAll(".puntos span")], cab = 66 + rg.length * 21 + (ley.length ? 26 : 4), pie = 36, util = H - corte;
    cv.width = W * k; cv.height = (util + cab + pie) * k; g.scale(k, k); g.fillStyle = "#F4F7F9"; g.fillRect(0, 0, W, cv.height);
    g.save(); g.beginPath(); g.rect(0, cab, W, util); g.clip(); const y = cab - corte; g.drawImage(map.getCanvas(), $("mapa").offsetLeft, y + $("mapa").offsetTop, $("mapa").clientWidth, $("mapa").clientHeight); g.drawImage($("lienzo"), 0, y, $("escena").clientWidth, H); g.restore();
    g.textAlign = "left"; g.fillStyle = "#13233A"; g.font = "500 32px Jost"; g.fillText($("titulo").textContent, 20, 42); g.font = "400 17px Jost"; rg.forEach((l, i) => g.fillText(l, 20, 69 + i * 21));
    let x = 20; const yy = cab - 12; g.font = "400 14.5px Jost"; for (const s of ley) {const c = getComputedStyle(s.firstElementChild); g.beginPath(); g.arc(x + 6, yy - 5, 5.5, 0, 7); g.fillStyle = c.backgroundColor; g.fill(); if (c.boxShadow !== "none") {g.strokeStyle = "#43526A"; g.lineWidth = 1.3; g.stroke()} g.fillStyle = "#43526A"; g.fillText(s.textContent, x + 17, yy); x += g.measureText(s.textContent).width + 38}
    g.font = "400 14px Jost"; g.fillStyle = "#43526A"; g.fillText(credito, 20, util + cab + 23); cv.toBlob(b => bajar(b, archivo));
  }); map.triggerRepaint();
}
const vistaEnlace = p => {try {history.replaceState(null, "", [...p].length ? "#" + p : location.pathname + location.search)} catch (e) { /* un archivo local puede impedirlo */ }};
const conFuente = f => document.fonts.load("500 16px Jost").finally(() => document.fonts.load("400 16px Jost").finally(f));
const sinMapa = () => {$("mapa").innerHTML = "<p style='padding:1rem'>Este navegador no puede dibujar el mapa porque tiene desactivada la aceleración gráfica (WebGL). Las cifras están en la tabla.</p>"};
