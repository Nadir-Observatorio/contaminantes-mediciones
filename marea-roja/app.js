"use strict";
const $ = id => document.getElementById(id);
const N = v => Math.round(v).toLocaleString("es-CL"), D = (v, n = 1) => v.toLocaleString("es-CL", {minimumFractionDigits: n, maximumFractionDigits: n});
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const REGION = {10: "Los Lagos", 11: "Aysén", 12: "Magallanes"};
const movil = matchMedia("(max-width:860px),(max-aspect-ratio:1/1)"), quieto = matchMedia("(prefers-reduced-motion:reduce)");
const ALTO = 5, A0 = 2006, T0 = Date.UTC(A0, 0, 1), DIA = 864e5;
const fechaDe = d => new Date(T0 + d * DIA), diaDe = iso => Math.round((Date.parse(iso) - T0) / DIA);
const decirDia = d => {const f = fechaDe(d); return `${f.getUTCDate()} de ${MESES[f.getUTCMonth()]} de ${f.getUTCFullYear()}`};
const mesDe = d => {const f = fechaDe(d); return (f.getUTCFullYear() - A0) * 12 + f.getUTCMonth()};
const decirMes = t => `${MESES[t % 12]} ${A0 + Math.floor(t / 12)}`;

// ---------- Datos ----------
const [DESDE, HASTA, MINIMO] = DATA.comparables;
const E = DATA.estaciones.map((e, i) => {let s = 0; return {...e, i, dia: e.d.map(q => s += q)}});
const NM = Math.max(...E.map(e => mesDe(e.dia.at(-1)))) + 1, ANIOS = Array.from({length: Math.ceil(NM / 12)}, (_, i) => A0 + i);
const COMP = E.filter(e => e.k), completo = a => a >= DESDE && a <= HASTA;
const nivel = (e, j, s) => {const c = e.v[j * 7 + s]; return c === "-" ? -1 : +c};
const cache = {};
function serie(s) {
  if (cache[s]) return cache[s];
  const mes = E.map(e => {const v = new Int8Array(NM).fill(-1); e.dia.forEach((d, j) => {const t = mesDe(d); v[t] = Math.max(v[t], nivel(e, j, s))}); return v});
  const anual = ANIOS.map(a => {
    const de = (a - A0) * 12, o = {a, est: 0, comp: 0, norte: null, max: -1, muestras: 0};
    E.forEach((e, i) => {
      const v = mes[i].subarray(de, Math.min(NM, de + 12)), m = Math.max(...v), con = v.reduce((q, x) => q + (x >= 0), 0);
      o.muestras += con; if (con) o.est++; o.max = Math.max(o.max, m);
      if (m >= ALTO) {if (e.k) o.comp++; if (o.norte === null || e.y > o.norte) o.norte = e.y}
    });
    o.pct = o.comp / COMP.length * 100; return o;
  });
  return cache[s] = {mes, anual};
}
const franjas = {};
function franja(s, paso) {
  const k = s + "/" + paso; if (franjas[k]) return franjas[k];
  const m = new Map(), {mes} = serie(s);
  E.forEach((e, i) => {const b = Math.floor(e.y / paso); let f = m.get(b); if (!f) m.set(b, f = new Int8Array(NM).fill(-1)); for (let t = 0; t < NM; t++) if (mes[i][t] > f[t]) f[t] = mes[i][t]});
  return franjas[k] = m;
}
// Cifras del episodio, siempre desde la base
const Q = (() => {
  const {mes, anual} = serie(0), t = m => (2016 - A0) * 12 + m, alto = (m, f = () => true) => E.filter((e, i) => mes[i][t(m)] >= ALTO && f(e));
  const ene = alto(0), norte43 = anual.filter(o => o.norte !== null && o.norte > -43).map(o => o.a);
  let ultima = 0; E.forEach(e => e.y > -43 && e.dia.forEach((d, j) => {if (nivel(e, j, 0) >= ALTO) ultima = Math.max(ultima, d)}));
  const ch = E.find(e => e.n === "L04N3"), dc = ch.dia.indexOf(diaDe("2016-04-13"));
  const solo = norte43.length === 1 && norte43[0] === 2016;
  return {enero: ene.length, eneroNorte: D(-Math.max(...ene.map(e => e.y))), febrero: alto(1, e => e.y > -44).length, chacao: nivel(ch, dc, 0), finAnio: E.filter((e, i) => e.r < 12 && e.y < -43 && Math.max(mes[i][t(10)], mes[i][t(11)]) >= ALTO).length, ultima: decirDia(ultima).replace(" de 2016", ""), solo,
    unico: solo ? `En toda la base, ${A0} a ${ANIOS.at(-1)}, 2016 es el único año con ese grado de abundancia al norte de los 43° S.` : ""};
})();

// ---------- Estado ----------
let sp = 0, t = (2016 - A0) * 12 + 3, modo = "serie", hito = 0, elegida = null, map = null, listo = false, raton = null, reloj = 0;
const enEpisodio = () => modo === "2016";
const INICIO16 = diaDe("2016-01-01"), FIN16 = diaDe("2017-01-01");

// ---------- Mapa ----------
const punto = (c, p) => ({type: "Feature", properties: p, geometry: {type: "Point", coordinates: c}}), fc = f => ({type: "FeatureCollection", features: f});
const LETRA = ["Jost"];
function estilo() {
  const s = {version: 8, sources: {}, layers: []}, geo = (id, data) => {s.sources[id] = {type: "geojson", data, tolerance: .2}}, capa = (id, type, source, paint, layout = {}, o = {}) => s.layers.push({id, type, ...(source ? {source} : {}), paint, layout, ...o});
  capa("fondo", "background", null, {"background-color": "#97B8CB"});
  RELIEVE.forEach((r, i) => {s.sources["rel" + i] = {type: "image", url: r.url, coordinates: r.c}; capa("rel" + i, "raster", "rel" + i, {"raster-fade-duration": 0}, {}, rangoRelieve(r))});
  geo("vecinos", BASE.vecinos); capa("vecinos", "fill", "vecinos", {"fill-color": "#E9EDF0", "fill-opacity": .72, "fill-antialias": false});
  geo("regiones", BASE.regiones); capa("tierra", "fill", "regiones", {"fill-color": "#EDF0EE", "fill-antialias": false, "fill-opacity": ["interpolate", ["linear"], ["zoom"], 7.4, 0, 9.4, .85]}, {}, {minzoom: 7.4});
  geo("lagos", BASE.lagos); capa("lagos", "fill", "lagos", {"fill-color": "#A9C7D7"});
  geo("rutas", BASE.rutas); capa("rutas", "line", "rutas", {"line-color": "#fff", "line-width": ["interpolate", ["linear"], ["zoom"], 6, .6, 10, 2.6]}, {"line-cap": "round"}, {minzoom: 6});
  // El relieve termina en los 28° S. La franja lo funde con el fondo
  geo("borde", fc(Array.from({length: 14}, (_, i) => ({type: "Feature", properties: {o: 1 - i / 14}, geometry: {type: "Polygon", coordinates: [[[-105, -27.8 - i * .35], [-43, -27.8 - i * .35], [-43, -28.15 - i * .35], [-105, -28.15 - i * .35], [-105, -27.8 - i * .35]]]}})))); capa("borde", "fill", "borde", {"fill-color": "#97B8CB", "fill-opacity": ["get", "o"], "fill-antialias": false}, {}, {maxzoom: 6});
  capa("costa", "line", "regiones", {"line-color": "#5B6B80", "line-width": ["interpolate", ["linear"], ["zoom"], 4, .3, 9, 1.2], "line-opacity": ["interpolate", ["linear"], ["zoom"], 4, .28, 6.5, .75]});
  geo("est", fc([]));
  const r = (a, b) => ["interpolate", ["linear"], ["get", "v"], -1, a, 0, a * 1.4, 9, b];
  capa("est", "circle", "est", {"circle-radius": ["interpolate", ["linear"], ["zoom"], 3.5, r(1.1, 8), 6.5, r(2.2, 15), 10, r(4, 26)],
    "circle-color": ["match", ["get", "v"], ...COLOR.flatMap((c, i) => [i, c]), "rgba(255,255,255,.35)"], "circle-stroke-color": ["case", ["<", ["get", "v"], 0], "#5B6B80", ["<", ["get", "v"], 4], "#7B4A48", "#fff"], "circle-stroke-width": ["case", ["<", ["get", "v"], 0], .6, .9], "circle-opacity": .93}, {"circle-sort-key": ["get", "v"]});
  capa("eleg", "circle", "est", {"circle-radius": 16, "circle-color": "rgba(0,0,0,0)", "circle-stroke-color": "#0B1A2E", "circle-stroke-width": 2.5}, {}, {filter: ["==", ["get", "i"], -1]});
  const texto = (tam, extra = {}) => ({"text-font": LETRA, "text-size": tam, "text-max-width": 7, ...extra}), halo = {"text-color": "#13233A", "text-halo-color": "rgba(255,255,255,.9)", "text-halo-width": 1.5};
  geo("mares", fc([["Océano Pacífico", -77.6, -46.6], ["Golfo de Penas", -75.35, -47.35], ["Estrecho de Magallanes", -74.9, -52.75], ["Cabo de Hornos", -67.3, -56.15], ["Golfo Corcovado", -73.35, -43.62]].map(([n, x, y], i) => punto([x, y], {n, i}))));
  capa("mares", "symbol", "mares", {...halo, "text-color": "#245672"}, texto(["interpolate", ["linear"], ["zoom"], 3.5, 12, 7, 15], {"text-field": ["get", "n"], "text-allow-overlap": false}), {filter: ["<=", ["get", "i"], ["step", ["zoom"], 0, 3.9, 3, 5.5, 4]]});
  geo("ciudades", fc(BASE.ciudades.features.filter(c => c.geometry.coordinates[1] < -39.5))); const filtro = {filter: ["<=", ["get", "r"], ["step", ["zoom"], 4, 5, 6, 6.2, 7, 7, 8]]};
  capa("ciudades-p", "circle", "ciudades", {"circle-radius": 2.3, "circle-color": "#13233A", "circle-stroke-color": "#fff", "circle-stroke-width": 1}, {}, filtro);
  capa("ciudades", "symbol", "ciudades", halo, texto(["interpolate", ["linear"], ["zoom"], 3.5, 12.5, 8, 15], {"text-field": ["get", "n"], ...nombres(), "symbol-sort-key": ["get", "r"]}), filtro);
  return s;
}
const puntosMapa = () => {const {mes} = serie(sp), q = tiempo(); return fc(E.map((e, i) => punto([e.x, e.y], {i, v: mes[i][q]})))};
const tiempo = () => enEpisodio() ? mesDe(diaDe(HITOS[hito].d)) : t;
let marca = null;
function marcar() {
  if (marca) {marca.remove(); marca = null}
  const p = enEpisodio() && HITOS[hito].p; if (!p || !listo) return;
  const el = document.createElement("div"); el.className = "rotulo"; el.innerHTML = `<i></i><span>${p[2]}</span>`;
  marca = new maplibregl.Marker({element: el, anchor: "left", offset: [-10, 0]}).setLngLat([p[0], p[1]]).addTo(map);
}
function margenes() {
  const H = $("escena").clientHeight; if (movil.matches) return {top: 26, bottom: enEpisodio() ? 26 : 88};
  const p = $("portada"); return {top: p.offsetTop + p.offsetHeight + 34, bottom: enEpisodio() ? 78 : 172};
}
function encuadrar(ms = 900) {
  if (!listo) return;
  const [sur, norte] = enEpisodio() ? [-46.2, -41.05] : [-55.7, -41.15], p = margenes();
  // La latitud manda para que el mapa y el gráfico calcen. El ancho se ajusta solo.
  const H = $("mapa").clientHeight, my = l => Math.log(Math.tan(Math.PI / 4 + l * Math.PI / 360)), y0 = my(norte), y1 = my(sur);
  const esc = (H - p.top - p.bottom) / (y0 - y1), z = Math.log2(esc * 2 * Math.PI / 512);
  const cy = (y0 + y1) / 2 - ((p.top - p.bottom) / 2) / esc * -1, lat = (2 * Math.atan(Math.exp(cy)) - Math.PI / 2) * 180 / Math.PI;
  const lugar = enEpisodio() && HITOS[hito].p, cam = {center: [!enEpisodio() ? -72.4 : lugar && lugar[0] < -75 ? -74.5 : -73.7, lat], zoom: z};
  quieto.matches || !ms ? map.jumpTo(cam) : map.easeTo({...cam, duration: ms});
}
function iniciar() {
  map = new maplibregl.Map({container: "mapa", style: estilo(), center: [-72.4, -49], zoom: 4, minZoom: 1.8, maxZoom: 10.5, attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false, maxPitch: 0, fadeDuration: quieto.matches ? 0 : 150, canvasContextAttributes: {preserveDrawingBuffer: !movil.matches}, maxBounds: [[-179, -80], [40, 60]], renderWorldCopies: false, cooperativeGestures: movil.matches, locale: {"CooperativeGesturesHandler.MobileHelpText": "Usa dos dedos para mover el mapa", "CooperativeGesturesHandler.WindowsHelpText": "Usa Ctrl y la rueda para acercar", "CooperativeGesturesHandler.MacHelpText": "Usa ⌘ y la rueda para acercar"}});
  map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation(); window.mapa = map;
  map.on("load", () => {listo = true; map.moveLayer("ciudades"); pintar(); encuadrar(0); marcar(); if (elegida) map.setFilter("eleg", ["==", ["get", "i"], elegida.i]); dibujar(); document.body.dataset.listo = "1"});
  map.on("move", dibujar);
  const cerca = p => {const f = map.queryRenderedFeatures([[p.x - 9, p.y - 9], [p.x + 9, p.y + 9]], {layers: ["est"]}).map(q => E[q.properties.i]), dd = e => {const q = map.project([e.x, e.y]); return Math.hypot(q.x - p.x, q.y - p.y)}; return f.sort((a, b) => dd(a) - dd(b))[0]};
  map.on("mousemove", e => {
    if (movil.matches) return; const s = cerca(e.point); map.getCanvas().style.cursor = s ? "pointer" : "";
    raton = {lat: map.unproject(e.point).lat}; dibujar();
    if (!s) return ocultar(); const v = serie(sp).mes[s.i][tiempo()];
    nota(e.point.x, e.point.y, `<b>Estación ${s.n}</b>${v < 0 ? "Sin muestra" : `Nivel ${v}, ${ESCALA[v][0].toLowerCase()}`} en ${decirMes(tiempo())}`);
  });
  map.on("mouseout", () => {raton = null; ocultar(); dibujar()});
  map.on("click", e => {const s = cerca(e.point); if (s) elegir(s)});
}

// ---------- Gráfico de latitud por tiempo ----------
function caja() {
  const W = $("escena").clientWidth, H = $("escena").clientHeight, m = $("mapa").clientWidth, p = margenes(), chico = movil.matches;
  return {W, H, m, x0: m + (chico ? 34 : 58), x1: W - (chico ? 8 : enEpisodio() ? $("episodio").offsetWidth + 26 : 44), y0: p.top, y1: H - p.bottom, chico};
}
const equis = (c, u) => enEpisodio() ? c.x0 + (u - INICIO16) / (FIN16 - INICIO16) * (c.x1 - c.x0) : c.x0 + u / NM * (c.x1 - c.x0);
let pedido = 0;
const dibujar = () => {if (!pedido) pedido = requestAnimationFrame(() => {pedido = 0; pintarLienzo()})};
function pintarLienzo() {
  if (!listo) return;
  const cv = $("lienzo"), k = devicePixelRatio || 1, c = caja(), g = cv.getContext("2d"), {W, H, x0, x1, y0, y1, m, chico} = c;
  if (cv.width !== Math.round(W * k) || cv.height !== Math.round(H * k)) {cv.width = Math.round(W * k); cv.height = Math.round(H * k)}
  g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
  const py = l => map.project([-72, l]).y, tam = chico ? 12 : 13.5, dato = serie(sp);
  const letra = (s, x, y, al = "left", peso = 400, col = "#43526A", tm = tam) => {g.font = `${peso} ${tm}px Jost`; g.textAlign = al; g.fillStyle = col; g.fillText(s, x, y)};
  g.fillStyle = "#fff"; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
  if (!enEpisodio()) {
    g.fillStyle = "#EEF2F5"; ANIOS.forEach((a, i) => {if (i % 2) g.fillRect(equis(c, i * 12), y0, equis(c, i * 12 + 12) - equis(c, i * 12), y1 - y0)});
    const z = map.getZoom(), paso = z < 5.4 ? .25 : z < 7 ? .1 : .05, w = (x1 - x0) / NM;
    for (const [b, f] of franja(sp, paso)) {
      const a = py((b + 1) * paso), h = Math.max(2, py(b * paso) - a); if (a > y1 || a + h < y0) continue;
      for (let q = 0; q < NM; q++) if (f[q] >= 0) {g.fillStyle = COLOR[f[q]]; g.fillRect(x0 + q * w, a, w + .25, h - .4)}
    }
  } else {
    g.fillStyle = "#EEF2F5"; for (let q = 1; q < 12; q += 2) {const a = equis(c, Date.UTC(2016, q, 1) / DIA - T0 / DIA), b = equis(c, Date.UTC(2016, q + 1, 1) / DIA - T0 / DIA); g.fillRect(a, y0, b - a, y1 - y0)}
    const o = []; E.forEach(e => e.dia.forEach((d, j) => {if (d >= INICIO16 && d < FIN16) {const v = nivel(e, j, sp); if (v >= 0) o.push([v, d, e.y])}}));
    o.sort((a, b) => a[0] - b[0]);
    for (const [v, d, l] of o) {g.beginPath(); g.arc(equis(c, d + .5), py(l), (chico ? 1.3 : 1.8) + v * (chico ? .75 : 1.05), 0, 7); g.fillStyle = COLOR[v]; g.fill(); if (v > 3) {g.strokeStyle = "#fff"; g.lineWidth = .8; g.stroke()}}
  }
  g.restore();
  // Latitudes y regiones, compartidas con el mapa
  const z = map.getZoom(), paso = z < 5.4 ? 2 : z < 6.8 ? 1 : .5;
  for (let l = -40; l >= -57; l -= paso) {const y = py(l); if (y < y0 + 4 || y > y1 - 2) continue; g.fillStyle = "#13233A"; g.globalAlpha = .55; g.fillRect(x0 - 5, y, 5, 1); g.fillRect(m, y, 5, 1); g.globalAlpha = 1; letra((paso < 1 ? D(-l) : -l) + "°", x0 - 8, y + 4.5, "right")}
  if (!enEpisodio() || !chico) for (const r of [10, 11, 12]) {
    const q = E.filter(e => e.r === r), a = Math.max(y0, py(Math.max(...q.map(e => e.y)))), b = Math.min(y1, py(Math.min(...q.map(e => e.y)))); if (b - a < 40 || chico) continue;
    g.save(); g.translate(x1 + 17, (a + b) / 2); g.rotate(Math.PI / 2); letra(REGION[r], 0, 0, "center", 400, "#43526A", b - a < 70 ? 12 : tam); g.restore(); g.fillStyle = "#9FAEBD"; g.fillRect(x1 + 5, a, 1.5, b - a);
  }
  if (sp === 0 && py(-43) > y0 && py(-43) < y1) {g.setLineDash([5, 4]); g.strokeStyle = "#13233A"; g.lineWidth = 1; g.globalAlpha = .7; g.beginPath(); g.moveTo(0, py(-43)); g.lineTo(m, py(-43)); g.moveTo(x0, py(-43)); g.lineTo(x1, py(-43)); g.stroke(); g.setLineDash([]); g.globalAlpha = 1}
  // Eje del tiempo
  if (!enEpisodio()) {
    const alto = chico ? 32 : 62, base = y1 + (chico ? 68 : 82), mx = Math.max(10, ...dato.anual.map(o => o.pct)), aA = (x1 - x0) / NM * 12, sel = Math.floor(t / 12);
    ANIOS.forEach((a, i) => {
      const x = equis(c, i * 12), o = dato.anual[i], h = o.pct / mx * alto, an = Math.min(aA, x1 - x) - (chico ? 1.5 : 4);
      g.globalAlpha = completo(a) ? 1 : .32; g.fillStyle = COLOR[6]; g.fillRect(x + (chico ? .5 : 2), base - h, an, h); g.globalAlpha = 1;
      if (chico ? !(i % 4) || i === sel : aA > 40 || !(i % 2)) if (!chico || i === sel || Math.abs(i - sel) > 3) letra(a, x + aA / 2, base + 16, "center", i === sel ? 500 : 400, i === sel ? "#13233A" : "#43526A");
      if (i === sel || (!chico && o.pct === mx)) letra(N(o.pct) + " %", x + aA / 2, base - h - 5, "center", 500, "#13233A");
    });
    g.fillStyle = "#9FAEBD"; g.fillRect(x0, base, x1 - x0, 1);
    letra(chico ? "Estaciones muy abundantes" : "Estaciones comparables que llegaron a muy abundante", x0, y1 + (chico ? 14 : 16));
  } else {
    for (let q = 0; q < 12; q++) letra(chico ? CORTOS[q][0].toUpperCase() : CORTOS[q], equis(c, Date.UTC(2016, q, 15) / DIA - T0 / DIA), y1 + 18, "center");
    if (!chico) letra(x1 - x0 > 400 ? "Cada punto es una muestra. El tamaño y el color crecen con el nivel." : "Cada punto es una muestra.", x0, y1 + 44);
  }
  // Momento elegido y latitud bajo el cursor
  const xm = enEpisodio() ? equis(c, diaDe(HITOS[hito].d)) : equis(c, t + .5);
  g.fillStyle = "#13233A"; g.fillRect(xm - .75, y0 - 6, 1.5, y1 - y0 + 6);
  letra(enEpisodio() ? decirDia(diaDe(HITOS[hito].d)).replace(" de 2016", "") : decirMes(t), Math.max(x0 + 42, Math.min(x1 - 42, xm)), y0 - 11, "center", 500, "#13233A", chico ? 13 : 15);
  if (elegida && !enEpisodio()) {const y = py(elegida.y); if (y > y0 && y < y1) {g.strokeStyle = "#13233A"; g.lineWidth = 1.3; g.strokeRect(x0, y - 4, x1 - x0, 8)}}
  if (raton) {const y = py(raton.lat); if (y > y0 && y < y1) {g.globalAlpha = .5; g.fillStyle = "#13233A"; g.fillRect(0, y, x1, 1); g.globalAlpha = 1}}
}
function enGrafico(ev) {
  const r = $("escena").getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, c = caja(); if (!listo || x < c.x0 || x > c.x1 || y < c.y0 - 24 || y > c.H - 10) return null;
  return {x, y, c, lat: map.unproject([10, y]).lat, dentro: y >= c.y0 && y <= c.y1, u: enEpisodio() ? INICIO16 + (x - c.x0) / (c.x1 - c.x0) * (FIN16 - INICIO16) : Math.min(NM - 1, Math.floor((x - c.x0) / (c.x1 - c.x0) * NM))};
}
let arrastra = false;
$("toque").addEventListener("pointermove", ev => {
  const p = enGrafico(ev); if (!p) {raton = null; ocultar(); return dibujar()}
  if (arrastra && !enEpisodio()) ponerMes(p.u);
  if (ev.pointerType === "touch") return;
  raton = p.dentro ? {lat: p.lat} : null; dibujar();
  if (enEpisodio()) {
    let mejor = null, md = 12; E.forEach(e => {const y = map.project([-72, e.y]).y; if (Math.abs(y - p.y) < 12) e.dia.forEach((d, j) => {if (d < INICIO16 || d >= FIN16) return; const q = Math.hypot(equis(p.c, d + .5) - p.x, y - p.y); if (q < md) {md = q; mejor = [e, d, nivel(e, j, sp)]}})});
    return mejor && mejor[2] >= 0 ? nota(p.x, p.y, `<b>Estación ${mejor[0].n}</b>${decirDia(mejor[1])}<br>Nivel ${mejor[2]}, ${ESCALA[mejor[2]][0].toLowerCase()}`) : ocultar();
  }
  if (!p.dentro) {const o = serie(sp).anual[Math.floor(p.u / 12)]; return nota(p.x, p.y, `<b>${o.a}</b>${completo(o.a) ? `${o.comp} de ${COMP.length} estaciones comparables` : "Año con menos muestras, no comparable"}`)}
  const z = map.getZoom(), paso = z < 5.4 ? .25 : z < 7 ? .1 : .05, f = franja(sp, paso).get(Math.floor(p.lat / paso)), v = f ? f[p.u] : -1;
  nota(p.x, p.y, `<b>${decirMes(p.u)}, ${D(-p.lat)}° S</b>${v < 0 ? "Sin muestras" : `Nivel ${v}, ${ESCALA[v][0].toLowerCase()}`}`);
});
$("toque").addEventListener("pointerleave", () => {raton = null; ocultar(); dibujar()});
$("toque").addEventListener("pointerdown", ev => {const p = enGrafico(ev); if (!p) return; parar(); if (enEpisodio()) return ponerHito(HITOS.reduce((m, h, i) => Math.abs(diaDe(h.d) - p.u) < Math.abs(diaDe(HITOS[m].d) - p.u) ? i : m, 0)); arrastra = true; ponerMes(p.u)});
addEventListener("pointerup", () => {arrastra = false}); addEventListener("pointercancel", () => {arrastra = false});

function nota(x, y, h) {
  const e = $("nota"); e.innerHTML = h; e.hidden = false; const W = $("escena").clientWidth, H = $("escena").clientHeight, w = e.offsetWidth, a = e.offsetHeight;
  e.style.left = (x + 16 + w > W ? x - w - 16 : x + 16) + "px"; e.style.top = Math.min(H - a - 8, y + 14) + "px";
}
const ocultar = () => {$("nota").hidden = true};

// ---------- Textos ----------
function textos() {ponerTextos(); vestir()}
function ponerTextos() {
  ponerRiesgo(claveMarea());
  const e = ESPECIES[sp], {anual} = serie(sp), c = anual.filter(o => completo(o.a)), top = [...c].sort((a, b) => b.pct - a.pct);
  $("titulo").innerHTML = enEpisodio() ? "2016, la marea roja llega a Chiloé" : sp === 0 ? `Marea roja, ${A0} a ${ANIOS.at(-1)}` : `<i>${e.n}</i>`;
  const p = o => `${o.a} (${N(o.pct)}\u00a0%)`;
  $("lectura").innerHTML = enEpisodio() ? `Entre enero y abril, la microalga de la toxina paralizante apareció muy abundante cada vez más al norte, desde Aysén hasta el canal de Chacao.`
    : sp === 0 ? `${p(top[0])} y ${p(top[1])} tuvieron más estaciones donde <i>Alexandrium catenella</i> fue muy abundante. ${Q.solo ? "Pero solo en 2016 cruzó hacia el norte de los 43° S y alcanzó Chiloé central y el canal de Chacao." : ""}`
    : `Microalga asociada a ${e.s === "fuente potencial de toxinas" ? "toxinas, catalogada como fuente potencial" : "la " + e.s}. El año con más estaciones muy abundantes fue ${p(top[0])}, y el de menos, ${p(top.at(-1))}.`;
  $("leyenda").innerHTML = `<b>Nivel más alto de ${enEpisodio() ? decirMes(tiempo()) : "cada mes"}</b><div class="rampa">${COLOR.map((q, i) => `<i style="background:${q}" title="${i}, ${ESCALA[i][0]}"></i>`).join("")}</div><div><span>0, ausente</span><span>5, muy abundante</span><span>9</span></div><small>Punto pequeño y vacío, sin muestra ese mes.</small>`;
  document.querySelectorAll(".modos button").forEach(b => b.setAttribute("aria-pressed", b.dataset.modo === modo));
  $("pista").hidden = $("caja-especie").hidden = enEpisodio(); $("app").classList.toggle("en-episodio", enEpisodio());
}
function pintar() {if (listo) map.getSource("est").setData(puntosMapa())}
function guardar() {const p = new URLSearchParams(); if (enEpisodio()) p.set("episodio", hito + 1); else {p.set("mes", `${A0 + Math.floor(t / 12)}-${String(t % 12 + 1).padStart(2, "0")}`); if (sp) p.set("microalga", sp)} if (elegida) p.set("estacion", elegida.n); try {history.replaceState(null, "", "#" + p)} catch (e) { /* un archivo local puede impedirlo */ }}
function ponerMes(v, rodando) {
  t = Math.max(0, Math.min(NM - 1, v)); $("mes").value = t; $("fecha").textContent = decirMes(t); $("mes").setAttribute("aria-valuetext", decirMes(t));
  pintar(); dibujar(); if (elegida) ficha(); if (!rodando) guardar();
}
function parar() {clearInterval(reloj); reloj = 0; $("icono").setAttribute("d", "M7 4l13 8-13 8z"); $("tocar").setAttribute("aria-label", "Reproducir")}
function rodar() {
  if (reloj) {parar(); return guardar()} if (t >= NM - 1) t = -1;
  $("icono").setAttribute("d", "M6 4h4v16H6zM14 4h4v16h-4z"); $("tocar").setAttribute("aria-label", "Pausar");
  reloj = setInterval(() => {if (t >= NM - 1) return parar(); ponerMes(t + 1, true)}, 170);
}

// ---------- Episodio ----------
function episodio() {
  const e = $("episodio"); e.hidden = !enEpisodio(); if (e.hidden) return; const alto = e.scrollTop;
  const cita = r => r ? `<p class="fuentes">Fuente ${r.map(k => `<a href="${REFS[k][1]}">${REFS[k][0]}</a>`).join(" y ")}.</p>` : `<p class="fuentes">Fuente, los datos de este mapa.</p>`;
  e.innerHTML = `<h2>Ocho momentos</h2><ol class="hitos">${HITOS.map((h, i) => {const f = fechaDe(diaDe(h.d)); return `<li ${i === hito ? "data-si" : ""}><button data-h="${i}" aria-expanded="${i === hito}"><span>${f.getUTCDate()} ${CORTOS[f.getUTCMonth()]}</span><span>${h.t}</span></button>${i === hito ? `<div class="cuerpo"><p>${h.x(Q)}</p>${cita(h.r)}</div>` : ""}</li>`}).join("")}</ol>${DEBATE}<p class="fuentes">Fuentes <a href="${REFS.buschmann[1]}">comisión científica</a> y <a href="${REFS.armijo[1]}">${REFS.armijo[0]}</a>.</p>`;
  e.scrollTop = alto;
}
function ponerHito(i, ms) {hito = i; textos(); episodio(); pintar(); marcar(); encuadrar(ms); dibujar(); guardar()}
function ponerModo(m, ms) {
  parar(); modo = m; if (m === "2016" && sp) {sp = 0; $("especie").value = 0} cerrarFicha();
  ocultar(); textos(); episodio(); pintar(); marcar(); encuadrar(ms); dibujar(); guardar();
}

// ---------- Ficha de estación ----------
const km = (a, b) => {const r = Math.PI / 180, dx = (a[0] - b[0]) * Math.cos((a[1] + b[1]) / 2 * r), dy = a[1] - b[1]; return Math.hypot(dx, dy) * 111.2};
function ficha() {
  const f = $("ficha"), e = elegida; f.hidden = !e; if (!e) return;
  const v = serie(sp).mes[e.i], mx = Math.max(...v), con = v.reduce((a, x) => a + (x >= 0), 0), alto = v.reduce((a, x) => a + (x >= ALTO), 0), q = tiempo();
  const [c, d] = BASE.ciudades.features.map(x => [x.properties.n, km([e.x, e.y], x.geometry.coordinates)]).sort((a, b) => a[1] - b[1])[0];
  let h = `<span></span>${"EFMAMJJASOND".split("").map(x => `<span class="m">${x}</span>`).join("")}`;
  ANIOS.forEach((a, i) => {h += `<span>${a}</span>`; for (let m = 0; m < 12; m++) {const p = i * 12 + m, x = p < NM ? v[p] : -1; h += `<i class="${x < 0 ? "v" : ""}${p === q ? " hoy" : ""}" ${x < 0 ? "" : `style="background:${COLOR[x]}"`} title="${p < NM ? decirMes(p) + ", " + (x < 0 ? "sin muestra" : "nivel " + x) : ""}"></i>`}});
  f.innerHTML = `<button class="cerrar">Cerrar</button><h2>Estación ${e.n}</h2><p class="sub">Región de ${REGION[e.r]}, a ${N(d)} km de ${c}. ${D(-e.y, 2)}° S, ${D(-e.x, 2)}° O.</p>
    <p><i>${ESPECIES[sp].n}</i>, nivel más alto de cada mes.</p><div class="calendario">${h}</div>
    <dl class="datos"><dt>En ${decirMes(q)}</dt><dd>${v[q] < 0 ? "Sin muestra" : `${v[q]}, ${ESCALA[v[q]][0].toLowerCase()}`}</dd><dt>Nivel más alto</dt><dd>${mx < 0 ? "Sin dato" : `${mx}, en ${decirMes(v.indexOf(mx))}`}</dd><dt>Meses muy abundante</dt><dd>${alto} de ${con} con muestra</dd></dl>
    <p class="fuentes">El nivel cuenta microalgas, no la toxina de los mariscos.</p>`;
}
function elegir(e) {elegida = e; ficha(); if (listo) map.setFilter("eleg", ["==", ["get", "i"], e.i]); dibujar(); guardar()}
function cerrarFicha() {elegida = null; ficha(); if (listo) map.setFilter("eleg", ["==", ["get", "i"], -1]); dibujar()}

// ---------- Vistas y descargas ----------
const bajar = (blob, n) => {const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4e3)};
function tabla() {
  const {anual} = serie(sp), mx = Math.max(...anual.map(o => o.pct));
  $("t-especie").innerHTML = `<i>${ESPECIES[sp].n}</i>. Muy abundante significa nivel 5 o más.`;
  $("tabla").tHead.innerHTML = "<tr><th>Año</th><th>Estaciones con muestras</th><th>Meses de muestreo por estación</th><th>Nivel más alto</th><th>Punto más al norte muy abundante</th><th style='text-align:left'>Estaciones comparables muy abundantes</th></tr>";
  $("tabla").tBodies[0].innerHTML = anual.map(o => `<tr class="${completo(o.a) ? "" : "claro"}"><td>${o.a}</td><td>${o.est}</td><td>${D(o.muestras / o.est)}</td><td>${o.max}</td><td>${o.norte === null ? "Ninguno" : D(-o.norte) + "° S"}</td><td style="text-align:left;white-space:nowrap"><span class="barra" style="width:${o.pct / mx * 9}rem"></span>${N(o.pct)} %</td></tr>`).join("");
}
function csv() {
  const f = [["anio", "microalga", "estaciones_con_muestra", "meses_por_estacion", "nivel_maximo", "latitud_mas_al_norte_nivel_5", "estaciones_comparables", "comparables_nivel_5", "porcentaje", "anio_comparable"], ...serie(sp).anual.map(o => [o.a, ESPECIES[sp].n, o.est, (o.muestras / o.est).toFixed(2), o.max, o.norte ?? "", COMP.length, o.comp, o.pct.toFixed(1), completo(o.a) ? "si" : "no"])];
  bajar(new Blob(["\ufeff" + f.map(r => r.join(";")).join("\r\n")], {type: "text/csv"}), `nadir-marea-roja-${ESPECIES[sp].corto.replace(/[^a-z]+/gi, "-").toLowerCase()}.csv`);
}
function lamina() {
  map.once("render", () => {
    const k = devicePixelRatio || 1, W = $("escena").clientWidth, H = $("escena").clientHeight, cab = 118, pie = 34, cv = document.createElement("canvas"), g = cv.getContext("2d"), c = caja();
    const an = enEpisodio() ? c.x1 + 40 : W; cv.width = an * k; cv.height = (H - c.y0 + 40 + cab + pie) * k; g.scale(k, k); g.fillStyle = "#F4F7F9"; g.fillRect(0, 0, an, cv.height);
    const y = cab - (c.y0 - 40); g.save(); g.beginPath(); g.rect(0, cab, an, H - c.y0 + 40); g.clip();
    g.drawImage(map.getCanvas(), 0, y, $("mapa").clientWidth, $("mapa").clientHeight); g.drawImage($("lienzo"), 0, y, W, H); g.restore();
    g.fillStyle = "#13233A"; g.font = "500 32px Jost"; g.fillText($("titulo").textContent, 20, 44); g.font = "400 16px Jost";
    const pal = $("lectura").textContent.split(" "); let l = "", yy = 72; for (const w of pal) {if (g.measureText(l + w).width > an - 330) {g.fillText(l, 20, yy); l = ""; yy += 21} l += w + " "} g.fillText(l, 20, yy);
    COLOR.forEach((q, i) => {g.fillStyle = q; g.fillRect(an - 280 + i * 26, 30, 25, 13)}); g.fillStyle = "#43526A"; g.font = "400 14px Jost"; g.fillText("0, ausente", an - 280, 60); g.textAlign = "right"; g.fillText("9, megaabundante", an - 20, 60);
    g.textAlign = "left"; g.fillText("Datos de la Subsecretaría de Pesca y Acuicultura e IFOP, enero de 2026. Relieve GEBCO 2024. Nadir, Camilo López Barra.", 20, cv.height / k - 12);
    cv.toBlob(b => bajar(b, enEpisodio() ? `nadir-marea-roja-2016-${hito + 1}.png` : `nadir-marea-roja-${decirMes(t).replace(" ", "-")}.png`));
  }); map.triggerRepaint();
}

// ---------- Arranque ----------
$("especie").innerHTML = ESPECIES.map((e, i) => `<option value="${i}">${e.corto}, ${e.s}</option>`).join("");
$("escala-t").tBodies[0].innerHTML = ESCALA.map((e, i) => `<tr><td><i style="background:${COLOR[i]}"></i>${i}</td><td>${e[0]}</td><td>${e[1]}</td></tr>`).join("");
$("refs").innerHTML = Object.values(REFS).map(r => `<li><a href="${r[1]}">${r[0]}</a></li>`).join("");
const CIFRAS = {comparables: COMP.length, minimo: MINIMO, desde: DESDE, hasta: HASTA, registros: DATA.registros, estaciones: E.length, anteriores: DATA.anteriores, repetidos: DATA.repetidos, nivel_10: DATA.nivel_10};
{ // Comprobación de que el hallazgo del norte no depende de cuánto se muestreó
  const n = E.filter(e => e.y > -43), por = {}; let altas = 0; const est = new Set();
  for (const e of n) e.dia.forEach((d, j) => {const v = nivel(e, j, 0); if (v < 0) return; const a = fechaDe(d).getUTCFullYear(); por[a] = (por[a] || 0) + 1; if (v >= ALTO) {altas++; est.add(e.n)}});
  const anios = ANIOS.filter(completo); Object.assign(CIFRAS, {altas43: altas, est43: est.size, m2016: por[2016], mOtros: anios.reduce((s, a) => s + por[a], 0) / anios.length});
}
document.querySelectorAll("[data-c]").forEach(e => {const v = CIFRAS[e.dataset.c]; e.textContent = ["desde", "hasta"].includes(e.dataset.c) ? v : typeof v === "number" ? N(v) : v});
document.addEventListener("click", ev => {
  const b = ev.target.closest("button"); if (!b) return;
  if (b.dataset.modo) ponerModo(b.dataset.modo);
  else if (b.dataset.h) {const i = +b.dataset.h; ponerHito(i); $("episodio").querySelector(`[data-h="${i}"]`).focus({preventScroll: true}); if (movil.matches) $("escena").scrollIntoView({block: "start", behavior: quieto.matches ? "auto" : "smooth"})}
  else if (b.dataset.vista) {if (b.dataset.vista === "anios") tabla(); parar(); $("v-" + b.dataset.vista).showModal()}
  else if (b.classList.contains("cerrar")) {const d = b.closest("dialog"); d ? d.close() : (cerrarFicha(), guardar())}
  else if (b.id === "tocar") rodar();
  else if (b.id === "mas" || b.id === "menos") map?.[b.id === "mas" ? "zoomIn" : "zoomOut"]();
  else if (b.id === "todo") {if (enEpisodio()) ponerModo("serie"); else {cerrarFicha(); encuadrar(); guardar()}}
  else if (b.id === "lamina" && listo) lamina();
  else if (b.id === "csv") csv();
});
$("mes").max = NM - 1; $("mes").addEventListener("input", ev => {parar(); ponerMes(+ev.target.value)});
$("especie").addEventListener("change", ev => {sp = +ev.target.value; textos(); pintar(); encuadrar(0); dibujar(); ficha(); guardar()});
addEventListener("keydown", ev => {if (ev.key === "Escape" && elegida && !document.querySelector("dialog[open]")) {cerrarFicha(); guardar()}});
const leerEnlace = () => {
  const p = new URLSearchParams(location.hash.slice(1)), s = +p.get("microalga"), m = /^(\d{4})-(\d\d)$/.exec(p.get("mes") || ""), h = +p.get("episodio");
  if (ESPECIES[s]) {sp = s; $("especie").value = s} if (m) t = Math.max(0, Math.min(NM - 1, (m[1] - A0) * 12 + +m[2] - 1)); elegida = E.find(e => e.n === p.get("estacion")) || null;
  modo = HITOS[h - 1] ? "2016" : "serie"; if (modo === "2016") {hito = h - 1; sp = 0}
};
leerEnlace(); textos(); episodio(); ponerMes(t, true); ficha();
let anchoAntes = innerWidth;
new ResizeObserver(() => {if (!listo) return; map.resize(); const cambia = innerWidth !== anchoAntes; anchoAntes = innerWidth; if (cambia || !movil.matches) encuadrar(0); dibujar()}).observe($("escena"));
addEventListener("hashchange", () => {leerEnlace(); textos(); episodio(); ponerMes(t, true); ficha(); marcar(); encuadrar(0)});
document.fonts.load("500 16px Jost").finally(() => document.fonts.load("400 16px Jost").finally(() => {
  try {iniciar()} catch (e) {$("mapa").innerHTML = "<p style='padding:1rem'>Este navegador no puede dibujar el mapa porque tiene desactivada la aceleración gráfica (WebGL). Las cifras por año están en la vista Años.</p>"}
}));
