"use strict";
const $ = id => document.getElementById(id);
const F = (v, n) => v.toLocaleString("es-CL", {minimumFractionDigits: n, maximumFractionDigits: n});
const N = v => F(Math.round(v), 0);
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"], CORTOS = MESES.map(m => m.slice(0, 3));
const movil = matchMedia("(max-width:860px),(max-aspect-ratio:1/1)"), quieto = matchMedia("(prefers-reduced-motion:reduce)");
const T0 = Date.UTC(2026, 0, 1), MIN = 6e4, HORA = 60, DIA = 1440;
const min = iso => (Date.parse(iso.length > 10 ? iso + "Z" : iso + "T00:00Z") - T0) / MIN, fecha = m => new Date(T0 + m * MIN), dosc = v => String(v).padStart(2, "0");
const decir = (m, hora = true) => {const f = fecha(m); return `${f.getUTCDate()} de ${MESES[f.getUTCMonth()]}${hora ? `, ${f.getUTCHours()}:${dosc(f.getUTCMinutes())}` : ""}`};
const dec = (v, s = md) => s === "ph" ? F(v, 1) : v >= 100 ? N(v) : v >= 1 ? F(v, 1) : v >= .1 ? F(v, 2) : F(v, 3);
const con = (v, s = md) => dec(v, s) + (MEDIDAS[s].u ? "\u00a0" + MEDIDAS[s].u : "");
const mediana = a => {const s = [...a].sort((p, q) => p - q), n = s.length; return n ? n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2 : NaN};
const clase = (v, s = md) => s === "ph" ? ACIDO.filter(l => v < l).length : VECES.filter(k => v / MEDIDAS[s].norma > k).length;
const INICIO = min("2026-11-25T02:24");

// ---------- Estado ----------
let md = "cu", modo = "derrame", hito = 7, t = min(HITOS[7].d), anio = 2024, elegido = null, map = null, listo = false, reloj = 0;
const VENTANA = {derrame: [min("2026-11-20T12:00"), min("2026-12-31")], anio: [min("2026-01-05"), min("2026-12-31")], historia: [1974, 2028]};
const filas = () => PUNTOS.filter(p => modo === "historia" ? DATA.historia[md][p.k] : p.k !== "mol");
const anioDe = dias => 1970 + dias / 365.2425, anioMin = m => 2026 + m / DIA / 365;
const vigencia = () => modo === "derrame" ? 36 * HORA : 10 * DIA;
function ultimo(k) {const q = (DATA.faena[md][k] || []).filter(p => p[0] <= t && t - p[0] <= vigencia()); return q.length ? q.at(-1) : null}
const quinquenio = () => Math.floor((anio - 1975) / 5) * 5 + 1975;
const medianaQ = (k, a) => {const v = DATA.historia[md][k].filter(p => {const y = anioDe(p[0]); return y >= a && y < a + 5}).map(p => p[1]); return v.length ? {v: mediana(v), n: v.length} : null};

// Cifras de los textos, siempre desde la base
const Q = (() => {
  const antes = (s, k) => mediana(DATA.faena[s][k].filter(p => p[0] < min("2026-11-25")).map(p => p[1])), val = (s, k, iso) => {const p = DATA.faena[s][k].find(q => q[0] === min(iso)); if (!p) throw Error(`Sin medición ${s} ${k} ${iso}`); return p[1]};
  const seg = DATA.descargas.filter(d => d[0] >= min("2026-11-27") && d[1] <= min("2026-12-08") && d[2]), ter = DATA.descargas.filter(d => d[0] >= min("2026-12-19"));
  const can = s => DATA.canales.filter(c => c[1] === s), fin = DATA.continuo.filter(c => c[0] > DATA.continuo.at(-1)[0] - DIA);
  const fil = DATA.descargas.at(-1), dia = m => {const f = fecha(m); return `${f.getUTCDate()} a las ${f.getUTCHours()} horas`};
  return {filtra: N(fil[2]), filtraDesde: dia(fil[0]), filtraHasta: dia(fil[1]), filtraTotal: N(Math.round(fil[2] * (fil[1] - fil[0]) * 60 / 1000) * 1000), vecesUltima: N(val("cu", "9-28", "2026-12-28T09:23") / .2),
    dga: (s, k, iso) => {const p = DATA.dga[s][k].find(q => q[0] === min(iso)); if (!p) throw Error(`Sin medición DGA ${s} ${k} ${iso}`); return dec(p[1], s)}, antes: (s, k) => dec(antes(s, k), s), val: (s, k, i) => dec(val(s, k, i), s), vecesAntes: N(antes("cu", "9-28") / .2), vecesPeor: N(val("cu", "9-28", "2026-12-19T10:44") / .2),
    rebalse: DATA.descargas[0][3].split("-").map(v => N(+v)).join(" y "), diasSegunda: N((seg.at(-1)[1] - seg[0][0]) / DIA), caudalMax: N(Math.max(...seg.map(d => d[2]))), caudalTercero: N(Math.max(...ter.map(d => d[2]))),
    canales: can("mn").length, canalesMn: can("mn").filter(c => c[2] > .2).length, canalesCu: can("cu").filter(c => c[2] > .2).length, phFinal: F(Math.floor(Math.min(...fin.map(c => c[1])) * 10) / 10, 1)};
})();

// Muestras de la DGA junto a la más cercana de la faena, a doce horas o menos
const PARES = (() => {
  const l = []; for (const p of PUNTOS) for (const s of ["cu", "mn"]) for (const [u, v] of DATA.dga[s][p.k] || []) {const q = (DATA.faena[s][p.k] || []).map(x => [Math.abs(x[0] - u), x[1]]).sort((a, b) => a[0] - b[0])[0]; if (q && q[0] <= 720) l.push({p, s, u, v, f: q[1], d: q[0]})}
  return {l, total: l.length, menos: l.filter(q => q.v < q.f).length};
})();

// ---------- Mapa ----------
function estilo() {
  const s = {version: 8, sources: {}, layers: [{id: "fondo", type: "background", paint: {"background-color": "#E9EDE8"}}]}, capa = (id, type, source, paint, layout = {}, o = {}) => s.layers.push({id, type, source, paint, layout, ...o}), linea = (c, p = {}) => ({type: "Feature", properties: p, geometry: {type: "LineString", coordinates: c}}), fc = f => ({type: "FeatureCollection", features: f});
  RELIEVE.forEach((r, i) => {s.sources["rel" + i] = {type: "image", url: r.url, coordinates: r.c}; capa("rel" + i, "raster", "rel" + i, {"raster-fade-duration": 0})});
  s.sources.otros = {type: "geojson", data: fc(BASE.otros.map(c => linea(c)))}; capa("otros", "line", "otros", {"line-color": "#9DBCCB", "line-width": 1});
  s.sources.rio = {type: "geojson", data: fc(BASE.tramos.map(a => linea(a.c, {p: a.p})))};
  const redondo = {"line-cap": "round", "line-join": "round"}, ancho = k => ["interpolate", ["linear"], ["zoom"], 9, 4 * k, 12, 8 * k];
  capa("rio-b", "line", "rio", {"line-color": "#fff", "line-width": ancho(1.7), "line-opacity": .9}, redondo);
  capa("rio", "line", "rio", {"line-color": "#8297A6", "line-width": ancho(1)}, redondo);
  s.sources.lugar = {type: "geojson", data: fc([["Faena Los Bronces", -70.2711, -33.145, 1], ["Farellones", -70.314, -33.353, 0], ["Lo Barnechea", -70.518, -33.351, 0]].map(([n, x, y, f]) => ({type: "Feature", properties: {n, f}, geometry: {type: "Point", coordinates: [x, y]}})))};
  capa("lugar-p", "circle", "lugar", {"circle-radius": ["case", ["==", ["get", "f"], 1], 5, 2.5], "circle-color": "#13233A", "circle-stroke-color": "#fff", "circle-stroke-width": 1.5});
  capa("lugar", "symbol", "lugar", {"text-color": "#13233A", "text-halo-color": "rgba(255,255,255,.95)", "text-halo-width": 1.8}, {"text-font": ["Jost"], "text-field": ["get", "n"], "text-size": ["case", ["==", ["get", "f"], 1], 15.5, 13.5], "text-variable-anchor": ["right", "left", "top", "bottom"], "text-radial-offset": .65, "text-max-width": 9});
  return s;
}
function pintar() {
  if (!listo) return; const pares = [];
  if (modo !== "historia") for (const p of PUNTOS) {const u = p.k !== "mol" && ultimo(p.k); if (u) {pares.push(p.k, COLOR[clase(u[1])]); if (p.k === "9-268") pares.push("abajo", COLOR[clase(u[1])])}}
  else for (const p of filas()) {const u = medianaQ(p.k, quinquenio()); if (u) pares.push(p.k, COLOR[clase(u.v)])}
  map.setPaintProperty("rio", "line-color", pares.length ? ["match", ["get", "p"], ...pares, "#8297A6"] : "#8297A6");
}
const margenes = () => {const p = $("portada"); return {top: p.offsetTop + p.offsetHeight + 30, bottom: 88}};
function encuadrar(ms = 900) {
  if (!listo) return; const W = $("mapa").clientWidth, H = $("mapa").clientHeight, chico = movil.matches;
  map.fitBounds([[-70.485, -33.39], [-70.3, -33.14]], {padding: chico ? {top: 14, bottom: 12, left: 14, right: 14} : {top: 128, bottom: 70, left: Math.min(24, W * .05), right: 26}, duration: quieto.matches ? 0 : ms, maxZoom: 13}); void H;
}
function iniciar() {
  map = new maplibregl.Map({container: "mapa", style: estilo(), center: [-70.39, -33.27], zoom: 10, minZoom: 9, maxZoom: 13.5, attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false, maxPitch: 0, fadeDuration: quieto.matches ? 0 : 150, canvasContextAttributes: {preserveDrawingBuffer: !movil.matches}, maxBounds: [[-70.72, -33.54], [-70.06, -33.005]], renderWorldCopies: false, cooperativeGestures: movil.matches, locale: {"CooperativeGesturesHandler.MobileHelpText": "Usa dos dedos para mover el mapa", "CooperativeGesturesHandler.WindowsHelpText": "Usa Ctrl y la rueda para acercar", "CooperativeGesturesHandler.MacHelpText": "Usa ⌘ y la rueda para acercar"}});
  map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation(); window.mapa = map;
  map.on("load", () => {listo = true; pintar(); encuadrar(0); dibujar(); document.body.dataset.listo = "1"}); map.on("move", dibujar);
  const cerca = e => filas().map(p => {const q = map.project([p.x, p.y]); return [p, Math.hypot(q.x - e.point.x, q.y - e.point.y)]}).filter(a => a[1] < 22).sort((a, b) => a[1] - b[1])[0]?.[0];
  map.on("mousemove", e => {if (movil.matches) return; const p = cerca(e); map.getCanvas().style.cursor = p ? "pointer" : ""; if (!p) return ocultar(); nota(e.point.x, e.point.y, `<b>${p.t}</b>${valorTexto(p) || "Sin medición reciente"}`)});
  map.on("mouseout", ocultar); map.on("click", e => {const p = cerca(e); if (p) elegir(p)});
}
function valorTexto(p) {
  if (modo === "historia") {const a = quinquenio(), m = medianaQ(p.k, a); return m ? `${con(m.v)}, mediana ${a} a ${a + 4}` : ""}
  const u = ultimo(p.k); return u ? `${u[2] ? "menos de " : ""}${con(u[1])}, ${decir(u[0])}` : "";
}

// ---------- Filas en el tiempo ----------
function caja() {
  const W = $("escena").clientWidth, H = $("escena").clientHeight, chico = movil.matches, m = chico ? 0 : $("mapa").clientWidth, p = margenes(), hist = modo === "historia";
  const y0 = chico ? $("mapa").clientHeight + 26 : p.top, y1 = H - (chico ? 26 : p.bottom), des = hist ? 0 : chico ? 46 : 58;
  const f = filas(), alto = (y1 - y0 - des) / f.length;
  return {W, H, m, chico, hist, y0, y1, des, alto, f, x0: m + (chico ? 34 : 78), x1: W - (chico ? 10 : modo === "derrame" ? $("episodio").offsetWidth + 28 : 30)};
}
const equis = (c, v) => {const [a, b] = VENTANA[modo]; return c.x0 + (v - a) / (b - a) * (c.x1 - c.x0)};
function ye(c, i, v) {const M = MEDIDAS[md], [a, b] = c.hist ? M.h : M.d, cab = c.chico ? 21 : 22, y = c.y0 + c.des + i * c.alto + cab, h = c.alto - 12 - cab, l = M.lineal ? x => x : Math.log10, f = Math.max(0, Math.min(1, (l(v) - l(a)) / (l(b) - l(a)))); return y + 3 + h * (1 - f)}
let pedido = 0;
const dibujar = () => {if (!pedido) pedido = requestAnimationFrame(() => {pedido = 0; pintarLienzo()})};
function pintarLienzo() {
  if (!listo) return;
  const cv = $("lienzo"), k = devicePixelRatio || 1, c = caja(), g = cv.getContext("2d"), {W, H, x0, x1, y0, y1, des, alto, chico, hist} = c, M = MEDIDAS[md], tinta = "#13233A", gris = "#43526A";
  if (cv.width !== Math.round(W * k) || cv.height !== Math.round(H * k)) {cv.width = Math.round(W * k); cv.height = Math.round(H * k)}
  g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); g.lineJoin = "round";
  const tam = chico ? 12.5 : 14, letra = (s, x, y, al = "left", peso = 400, col = gris, tm = tam) => {g.font = `${peso} ${tm}px Jost`; g.textAlign = al; g.fillStyle = col; g.fillText(s, x, y)}, halo = (s, x, y, al, peso, col, tm = tam) => {g.font = `${peso} ${tm}px Jost`; g.textAlign = al; g.strokeStyle = "rgba(255,255,255,.92)"; g.lineWidth = 4; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y)};
  const forma = (x, y, r, col, dga) => {g.beginPath(); if (dga) {g.moveTo(x, y - r * 1.45); g.lineTo(x + r * 1.45, y); g.lineTo(x, y + r * 1.45); g.lineTo(x - r * 1.45, y); g.closePath()} else g.arc(x, y, r, 0, 7); g.fillStyle = col; g.fill(); g.strokeStyle = dga ? tinta : "#fff"; g.lineWidth = dga ? 1.7 : .7; g.stroke()};
  // Unión entre cada punto del mapa y su fila
  if (!chico) c.f.forEach((p, i) => {const q = map.project([p.x, p.y]), y = y0 + des + (i + .5) * alto; if (q.x > c.m || q.y < 0 || q.y > H) return; g.beginPath(); g.moveTo(q.x, q.y); g.bezierCurveTo(q.x + (c.m - q.x) * .55, q.y, c.m - (c.m - q.x) * .25, y, x0 - 44, y); g.strokeStyle = "#fff"; g.lineWidth = 3.4; g.globalAlpha = .8; g.stroke(); g.strokeStyle = tinta; g.lineWidth = elegido === p ? 2.2 : 1.1; g.globalAlpha = elegido === p ? 1 : .6; g.stroke(); g.globalAlpha = 1});
  const sello = (p, x, y, r) => {g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = p.aparte ? "#fff" : tinta; g.fill(); g.strokeStyle = p.aparte ? tinta : "#fff"; g.lineWidth = 2; g.stroke(); letra(p.n, x, y + r * .42, "center", 600, p.aparte ? tinta : "#fff", r * 1.25)};
  // Descarga declarada
  const [va, vb] = VENTANA[modo];
  if (des) {
    const h = des - 14, b = y0 + h, mx = 650; g.fillStyle = "#fff"; g.fillRect(x0, y0, x1 - x0, h);
    g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, h); g.clip();
    for (const [a, z, q] of DATA.descargas) {const xa = equis(c, a), w = Math.max(1.6, equis(c, z) - xa); if (q === null) {g.fillStyle = "#D9822B"; g.globalAlpha = .55; g.fillRect(xa, y0, Math.max(w, 3), h); g.globalAlpha = 1} else {g.fillStyle = "#D9822B"; {const al = Math.max(1.5, q / mx * h); g.fillRect(xa, b - al, w, al)}}}
    g.restore(); g.fillStyle = "#9FAEBD"; g.fillRect(x0, b, x1 - x0, 1);
    if (!chico) {letra("650", x0 - 7, y0 + 10, "right", 400, gris, 12.5); letra("L/s", x0 - 7, b, "right", 400, gris, 12.5)}
    if (modo === "anio") letra("Descarga declarada por la faena", x0 + 6, y0 + 14, "left", 400, "#8A4A0C", chico ? 12.5 : 13.5); else {const lx = equis(c, min("2026-12-08T06:00")), lt = x1 - x0 > 520 ? 13.5 : 12; const corto = x1 - x0 < 420; letra(corto ? "Descarga" : "Descarga declarada", lx, y0 + 14, "left", 400, "#8A4A0C", lt); letra(corto ? "según la faena" : "por la faena", lx, y0 + 29, "left", 400, "#8A4A0C", lt)}
  }
  c.f.forEach((p, i) => {
    const a = y0 + des + i * alto, yn = ye(c, i, M.norma);
    g.fillStyle = p.aparte ? "#EAF0F4" : "#fff"; g.fillRect(x0, a, x1 - x0, alto - 4);
    const marcas = M.lineal ? [4, 7] : md === "as" ? [.001, 1] : hist ? [.01, 1, 100] : [1, 100];
    for (const v of marcas) {const y = ye(c, i, v); g.fillStyle = "#DDE4EA"; g.fillRect(x0, y, x1 - x0, 1); if (alto > 50) letra(v >= 1 ? N(v) : String(v).replace(".", ","), x0 - 7, y + 4, "right", 400, gris, chico ? 11 : 12.5)}
    g.setLineDash([5, 4]); g.strokeStyle = "#2C6E93"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x0, yn); g.lineTo(x1, yn); g.stroke(); g.setLineDash([]);
    g.save(); g.beginPath(); g.rect(x0, a, x1 - x0, alto - 4); g.clip();
    if (hist) {
      const d = DATA.historia[md][p.k]; g.globalAlpha = .5; for (const [u, v] of d) {const x = equis(c, anioDe(u)); g.beginPath(); g.arc(x, ye(c, i, v), chico ? 1.7 : 2.3, 0, 7); g.fillStyle = COLOR[clase(v)]; g.fill()} g.globalAlpha = 1;
      for (let q = 1970; q < 2026; q += 5) {const m = medianaQ(p.k, q); if (!m || m.n < 3) continue; const y = ye(c, i, m.v), xa = Math.max(x0, equis(c, q)), xb = equis(c, Math.min(q + 5, 2026)); g.fillStyle = "#fff"; g.fillRect(xa, y - 3, xb - xa - 2, 6); g.fillStyle = tinta; g.fillRect(xa, y - 1.6, xb - xa - 2, 3.2)}
      for (const [u, v] of (DATA.faena[md][p.k] || []).filter(q => q[0] >= INICIO)) forma(equis(c, anioMin(u)), ye(c, i, v), chico ? 2 : 2.6, COLOR[clase(v)]);
      for (const [u, v] of DATA.dga[md][p.k] || []) forma(equis(c, anioMin(u)), ye(c, i, v), chico ? 2.4 : 3, COLOR[clase(v)], true);
    } else {
      if (md === "ph" && p.k === "9-28") {g.beginPath(); let ant = 0; for (const [u, v] of DATA.continuo) {const x = equis(c, u), y = ye(c, i, v); u - ant > 180 ? g.moveTo(x, y) : g.lineTo(x, y); ant = u} g.strokeStyle = "#13233A"; g.lineWidth = 1.3; g.stroke()}
      const d = DATA.faena[md][p.k].filter(q => q[0] >= va && q[0] <= vb), r = modo === "derrame" ? (chico ? 3 : 4) : chico ? 2 : 2.7;
      if (!(md === "ph" && p.k === "9-28" && modo === "derrame")) {g.beginPath(); let ant = -1e9; for (const [u, v] of d) {const x = equis(c, u), y = ye(c, i, v); u - ant > (modo === "derrame" ? 2.2 : 15) * DIA ? g.moveTo(x, y) : g.lineTo(x, y); ant = u} g.strokeStyle = "#8297A6"; g.lineWidth = 1; g.stroke()}
      for (const [u, v] of d) forma(equis(c, u), ye(c, i, v), r, COLOR[clase(v)]);
      for (const [u, v] of (DATA.dga[md][p.k] || []).filter(q => q[0] >= va)) forma(equis(c, u), ye(c, i, v), r * .95, COLOR[clase(v)], true);
    }
    g.restore();
  });
  const rotular = () => c.f.forEach((p, i) => {
    const a = y0 + des + i * alto, yn = ye(c, i, M.norma);
    if (!chico) sello(p, x0 - 53, a + alto / 2 - 2, 11);
    const lx = chico ? x0 + 24 : x0 + 6; if (chico) sello(p, x0 + 11, a + 11, 8.5);
    halo(chico || x1 - x0 < 360 ? p.c : p.t, lx, a + 16, "left", elegido === p ? 600 : 500, tinta, chico ? 13 : 14.5);
    const v = hist ? medianaQ(p.k, quinquenio())?.v : ultimo(p.k)?.[1]; halo(v === undefined ? "sin dato" : con(v), x1 - 6, a + 16, "right", 500, v === undefined ? "#6B7889" : tinta, chico ? 13 : 15);
    if (i === (hist ? 1 : c.f.length - 1)) halo(`norma de riego ${md === "ph" ? "desde 5,5" : dec(M.norma)}`, x0 + 6, yn - 5, "left", 400, "#1F5877", chico ? 11.5 : 12.5);
  });
  // Eje y momento
  const yb = y1 + 14;
  if (hist) for (let a = chico ? 1980 : 1975; a <= 2025; a += chico ? 10 : 5) letra(a, equis(c, a), yb, "center");
  else if (modo === "anio") for (let q = 0; q < 12; q++) letra(chico ? CORTOS[q][0].toUpperCase() : CORTOS[q], equis(c, (Date.UTC(2026, q, 15) - T0) / MIN), yb, "center");
  else for (let u = min("2026-11-22"); u < vb; u += DIA * (x1 - x0 < 360 ? 7 : x1 - x0 > 520 ? 3 : 5)) {const f = fecha(u); letra(`${f.getUTCDate()} ${CORTOS[f.getUTCMonth()]}`, equis(c, u), yb, "center")}
  if (hist) {const a = quinquenio(); g.fillStyle = "rgba(19,35,58,.08)"; g.fillRect(equis(c, a), y0, equis(c, Math.min(a + 5, 2026)) - equis(c, a), y1 - y0 - 4); letra(`${a} a ${Math.min(a + 4, 2025)}`, Math.min(x1 - 40, Math.max(x0 + 40, equis(c, a + 2.5))), y0 - 8, "center", 500, tinta, chico ? 13 : 15)}
  else {const x = equis(c, t); g.fillStyle = tinta; g.fillRect(x - .75, y0 - 5, 1.5, y1 - y0 + 1); letra(decir(t, modo === "derrame"), Math.max(x0 + 62, Math.min(x1 - 62, x)), y0 - 10, "center", 500, tinta, chico ? 13 : 15)}
  rotular();
  c.f.forEach(p => {const q = map.project([p.x, p.y]); if (q.x < c.m - 6 || chico && q.y < $("mapa").clientHeight - 6) {let {x, y} = q; if (p.k === "9-23") {x += 15; y += 9} if (p.k === "9-22") {x -= 8; y -= 8} if (p.k === "mol") {x += 15; y += 9} sello(p, x, y, chico ? 9.5 : 11.5)}});
}
function enFilas(ev) {
  const r = $("escena").getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, c = caja(); if (!listo || x < c.x0 - 66 || x > c.x1 || y < c.y0 || y > c.y1) return null;
  const [a, b] = VENTANA[modo], i = Math.floor((y - c.y0 - c.des) / c.alto); return {x, y, c, i, p: c.f[i] || null, u: a + (Math.max(c.x0, x) - c.x0) / (c.x1 - c.x0) * (b - a), rotulo: x < c.x0 || y - c.y0 - c.des - i * c.alto < 20 && x < c.x0 + (c.chico ? 150 : 230)};
}
let arrastra = false;
$("toque").addEventListener("pointermove", ev => {
  const p = enFilas(ev); if (!p) return ocultar(); if (arrastra) poner(p.u); if (ev.pointerType === "touch") return;
  $("toque").style.cursor = p.p && p.rotulo ? "pointer" : "crosshair";
  if (!p.p) {const d = DATA.descargas.find(q => p.u >= q[0] - 90 && p.u <= q[1] + 90); return d ? nota(p.x, p.y, `<b>Descarga declarada</b>${d[2] === null ? `${d[3].split("-").map(v => N(+v)).join(" a ")} m³ sin medidor de caudal` : N(d[2]) + " L/s"}<br>Desde el ${decir(d[0])}`) : ocultar()}
  const k = p.p.k, todo = modo === "historia" ? [...DATA.historia[md][k].map(q => [anioDe(q[0]), q[1], q[2], "DGA", new Date(q[0] * 864e5)]), ...(DATA.dga[md][k] || []).map(q => [anioMin(q[0]), q[1], q[2], "DGA", fecha(q[0])])] : [...DATA.faena[md][k].map(q => [q[0], q[1], q[2], "Laboratorio de la faena", fecha(q[0])]), ...(DATA.dga[md][k] || []).map(q => [q[0], q[1], q[2], "DGA", fecha(q[0])])];
  let mejor = null, m = 18; for (const q of todo) {const d = Math.hypot(equis(p.c, q[0]) - p.x, (ye(p.c, p.i, q[1]) - p.y) * .7); if (d < m) {m = d; mejor = q}}
  if (!mejor) return ocultar(); const f = mejor[4], v = mejor[1] / MEDIDAS[md].norma;
  nota(p.x, p.y, `<b>${mejor[2] ? "Menos de " : ""}${con(mejor[1])}</b>${md === "ph" || v <= 1 ? "" : `${v < 10 ? F(v, 1) : N(v)} veces la norma de riego<br>`}${f.getUTCDate()} de ${MESES[f.getUTCMonth()]} de ${f.getUTCFullYear()}${modo === "historia" ? "" : `, ${f.getUTCHours()}:${dosc(f.getUTCMinutes())}`}<br>${mejor[3]}`);
});
$("toque").addEventListener("pointerleave", ocultar);
$("toque").addEventListener("pointerdown", ev => {const p = enFilas(ev); if (!p) return; parar(); if (p.p && p.rotulo) return elegir(p.p); arrastra = ev.pointerType !== "touch"; poner(p.u)});
addEventListener("pointerup", () => {if (arrastra) guardar(); arrastra = false});
function nota(x, y, h) {const e = $("nota"); e.innerHTML = h; e.hidden = false; const W = $("escena").clientWidth, H = $("escena").clientHeight, w = e.offsetWidth, a = e.offsetHeight; e.style.left = (x + 16 + w > W ? x - w - 16 : x + 16) + "px"; e.style.top = Math.min(H - a - 8, y + 14) + "px"}
function ocultar() {$("nota").hidden = true}

// ---------- Textos ----------
function textos() {ponerTextos(); vestir()}
function ponerTextos() {
  ponerRiesgo(md);
  const M = MEDIDAS[md], nombre = M.n === "pH" ? "pH" : M.n.toLowerCase(), alm = DATA.faena[md]["9-28"], des = alm.filter(p => p[0] >= INICIO), ant = alm.filter(p => p[0] < min("2026-11-25"));
  const peor = des.reduce((a, b) => (md === "ph" ? b[1] < a[1] : b[1] > a[1]) ? b : a), mA = mediana(ant.map(p => p[1]));
  $("titulo").textContent = modo === "derrame" ? "Derrames al Mapocho" : modo === "anio" ? "El río durante 2026" : "El río desde 1974";
  if (modo !== "historia") $("lectura").innerHTML = md === "ph" ? `En Los Almendros el laboratorio de la faena midió un pH de ${dec(mA)} como mediana antes de los derrames y un mínimo de ${dec(peor[1])} el ${decir(peor[0], false)}. La norma de riego pide 5,5 o más.` : `En Los Almendros el laboratorio de la faena midió ${con(mA)} de ${nombre} como mediana antes de los derrames y un máximo de ${con(peor[1])} el ${decir(peor[0], false)}. La norma de riego es ${dec(M.norma)}.`;
  else {
    const med = (k, a, b) => mediana(DATA.historia[md][k].filter(p => {const y = anioDe(p[0]); return y >= a && y < b}).map(p => p[1])), sf = [med("9-22", 1980, 2000), med("9-22", 2000, 2026)], yl = med("9-23", 2000, 2026);
    $("lectura").innerHTML = md === "cu" ? `El San Francisco trajo mucho cobre en los años 80 y 90, con mediana de ${con(sf[0])}. Desde 2000 bajó a ${con(sf[1])}, casi la norma de riego. El Yerba Loca, que trae drenaje ácido natural, siguió en ${con(yl)}. En diciembre de 2026 la DGA volvió a medir hasta ${con(Math.max(...DATA.dga.cu["9-22"].map(p => p[1])))} en el San Francisco.` : `Mediana del San Francisco antes del Yerba Loca, ${con(sf[0])} entre 1980 y 1999 y ${con(sf[1])} desde 2000. ${md === "mn" ? "La base de la DGA no trae manganeso después de 2019." : ""}`;
  }
  const lim = md === "ph" ? ["5,5 o más", "4", "menos de 3,5"] : ["bajo la norma", "25 veces", "más de 500"];
  $("leyenda").innerHTML = `<b>${md === "ph" ? "pH, más bajo es más ácido" : `${M.n}, veces la norma de riego`}</b><div class="rampa">${COLOR.map(q => `<i style="background:${q}"></i>`).join("")}</div><div>${lim.map(q => `<span>${q}</span>`).join("")}</div><small>${modo === "historia" ? "Puntos de la DGA. Barra negra, mediana de cinco años." : `<span class="redondo"></span>Faena <span class="rombo" style="margin-left:.8rem"></span>DGA${md === "ph" && modo !== "historia" ? ". Línea negra, registro continuo de la DGA" : ""}`}</small>`;
  document.querySelectorAll(".modos button").forEach(b => b.setAttribute("aria-pressed", b.dataset.modo === modo));
  $("app").className = modo === "derrame" ? "en-episodio" : modo === "historia" ? "historia" : "";
}
function guardar() {const p = new URLSearchParams({vista: modo, medida: md}); modo === "historia" ? p.set("anio", quinquenio()) : p.set("momento", fecha(t).toISOString().slice(0, 16)); if (elegido) p.set("punto", elegido.k); try {history.replaceState(null, "", "#" + p)} catch (e) { /* un archivo local puede impedirlo */ }}
function regla() {const e = $("mes"), [a, b] = VENTANA[modo]; if (modo === "historia") {e.min = 1975; e.max = 2025; e.step = 5} else {e.min = Math.round(a); e.max = Math.round(b) - 60; e.step = modo === "derrame" ? 60 : DIA}}
function poner(v, rodando) {
  if (modo === "historia") {anio = Math.max(1975, Math.min(2025, Math.floor(v))); $("mes").value = quinquenio(); $("fecha").textContent = `${quinquenio()} a ${Math.min(quinquenio() + 4, 2025)}`}
  else {const [a, b] = VENTANA[modo]; t = Math.max(a, Math.min(b - 60, v)); $("mes").value = t; $("fecha").textContent = decir(t, modo === "derrame")}
  $("mes").setAttribute("aria-valuetext", $("fecha").textContent); pintar(); dibujar(); if (elegido) ficha(); if (!rodando) guardar();
}
function parar() {clearInterval(reloj); reloj = 0; $("icono").setAttribute("d", "M7 4l13 8-13 8z"); $("tocar").setAttribute("aria-label", "Reproducir")}
function rodar() {
  if (reloj) {parar(); return guardar()} const b = VENTANA[modo][1], h = modo === "historia"; if (h ? quinquenio() >= 2025 : t >= b - 400) h ? anio = 1970 : t = VENTANA[modo][0];
  $("icono").setAttribute("d", "M6 4h4v16H6zM14 4h4v16h-4z"); $("tocar").setAttribute("aria-label", "Pausar");
  reloj = setInterval(() => {if (h ? quinquenio() >= 2025 : t >= b - 61) return parar(); poner(h ? quinquenio() + 5 : t + (modo === "derrame" ? 180 : 2 * DIA), true)}, h ? 900 : 60);
}
const cita = r => `<p class="fuentes">Fuente ${r.map(k => REFS[k][1] ? `<a href="${REFS[k][1]}">${REFS[k][0]}</a>` : REFS[k][0]).join(" y ")}.</p>`;
function cronologia() {
  const e = $("episodio"); e.hidden = modo !== "derrame"; if (e.hidden) return; const alto = e.scrollTop;
  e.innerHTML = `<h2>Qué pasó</h2><ol class="hitos">${HITOS.map((h, i) => {const f = fecha(min(h.d)); return `<li ${i === hito ? "data-si" : ""}><button data-h="${i}" aria-expanded="${i === hito}"><span>${f.getUTCDate()} ${CORTOS[f.getUTCMonth()]}</span><span>${h.t}</span></button>${i === hito ? `<div class="cuerpo"><p>${h.x(Q)}</p>${cita(h.r)}</div>` : ""}</li>`}).join("")}</ol>
    <h3>Quién mide</h3><p>Los círculos son muestras que la propia faena encarga y entrega a la autoridad. Los rombos son de la Dirección General de Aguas, que mide por su cuenta. En ${PARES.menos} de ${PARES.total} pares de muestras cercanas en el tiempo, la DGA registra menos que la faena. En Fuentes está la comparación completa.</p><p>El caso sigue abierto. Hay cargos formulados y todavía no hay una sanción ni una sentencia.</p>`;
  e.scrollTop = alto;
}
function ponerHito(i) {hito = i; parar(); const m = HITOS[i].m || "cu"; if (m !== md) {md = m; $("especie").value = m; textos()} cronologia(); poner(min(HITOS[i].d))}
function ponerModo(m) {parar(); modo = m; cerrarFicha(); ocultar(); if (m === "historia") anio = 2020; textos(); cronologia(); regla(); poner(m === "historia" ? anio : t); encuadrar(0)}

// ---------- Ficha del punto ----------
const resumen = (k, s) => {const d = DATA.faena[s][k] || [], a = d.filter(p => p[0] < min("2026-11-25")).map(p => p[1]), b = d.filter(p => p[0] >= INICIO); return {a: mediana(a), na: a.length, b: mediana(b.map(p => p[1])), nb: b.length, peor: b.length ? b.reduce((x, y) => (s === "ph" ? y[1] < x[1] : y[1] > x[1]) ? y : x) : null, sobre: b.filter(p => s === "ph" ? p[1] < 5.5 : p[1] > MEDIDAS[s].norma).length}};
function ficha() {
  const f = $("ficha"), p = elegido; f.hidden = !p; if (!p) return; const M = MEDIDAS[md], nom = md === "ph" ? "pH" : M.n; let h = `<button class="cerrar">Cerrar</button><h2>${p.t}</h2><p class="sub">${F(-p.y, 3)}° S, ${F(-p.x, 3)}° O</p>`;
  const r = resumen(p.k, md);
  if (r.nb) h += `<h3>${nom} en 2026, laboratorio de la faena</h3><dl class="datos">${r.na ? `<dt>Mediana antes del 25 de noviembre</dt><dd>${con(r.a)}</dd><dt>Muestras</dt><dd>${r.na}</dd>` : ""}<dt>Mediana desde entonces</dt><dd>${con(r.b)}</dd><dt>Muestras</dt><dd>${r.nb}</dd><dt>${md === "ph" ? "Más bajo" : "Más alto"}</dt><dd>${con(r.peor[1])}</dd><dt>Fecha</dt><dd>${decir(r.peor[0])}</dd><dt>Fuera de la norma de riego</dt><dd>${r.sobre} de ${r.nb}</dd></dl>`;
  const d = (DATA.dga[md][p.k] || []).filter(q => q[0] >= INICIO); if (d.length) h += `<h3>${nom} según la DGA</h3><dl class="datos">${d.map(q => `<dt>${decir(q[0])}</dt><dd>${q[2] ? "menos de " : ""}${con(q[1])}</dd>`).join("")}</dl>`;
  const hi = DATA.historia[md][p.k]; if (hi) {h += `<h3>Histórico de la DGA</h3><dl class="datos">`; for (let a = 1970; a < 2026; a += 10) {const v = hi.filter(q => {const y = anioDe(q[0]); return y >= a && y < a + 10}).map(q => q[1]); if (v.length > 2) h += `<dt>Mediana ${a} a ${Math.min(a + 9, 2025)}, ${v.length} muestras</dt><dd>${con(mediana(v))}</dd>`} h += "</dl>"}
  if (p.aparte) h += `<p class="fuentes">Este cauce no recibe las descargas de la faena. ${p.k === "9-23" ? "Trae drenaje ácido natural y sirve para comparar." : ""}</p>`;
  if (p.k === "9-268") h += `<p class="fuentes">Este punto tiene muestras de laboratorio solo desde el 17 de diciembre.</p>`;
  f.innerHTML = h;
}
function elegir(p) {elegido = p; ficha(); dibujar(); guardar()}
function cerrarFicha() {elegido = null; ficha(); dibujar()}

// ---------- Vistas y descargas ----------
const bajar = (b, n) => {const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4e3)};
function tablas() {
  const v = (x, s) => x === x && x !== null ? dec(x, s) : "Sin dato"; let h = "";
  for (const s in MEDIDAS) h += `<h3>${MEDIDAS[s].n}${MEDIDAS[s].u ? ", miligramos por litro" : ""}</h3><div class="caja"><table><thead><tr><th>Punto</th><th>Mediana enero a 24 nov</th><th>Muestras</th><th>Mediana desde el 25 nov</th><th>Muestras</th><th>${s === "ph" ? "Más bajo" : "Más alto"}</th><th>Fecha</th><th>Fuera de la norma de riego</th></tr></thead><tbody>${PUNTOS.filter(p => p.k !== "mol").map(p => {const r = resumen(p.k, s); return `<tr><td>${p.t}</td><td>${v(r.a, s)}</td><td>${r.na}</td><td>${v(r.b, s)}</td><td>${r.nb}</td><td>${dec(r.peor[1], s)}</td><td>${decir(r.peor[0], false)}</td><td>${r.sobre} de ${r.nb}</td></tr>`}).join("")}</tbody></table></div>`;
  $("cuerpo-datos").innerHTML = `<p>Laboratorio de la faena, metales totales. El archivo para descargar trae todas las muestras de 2026 y del histórico, con su origen.</p><button id="csv" class="boton">Descargar todas las mediciones</button>${h}`;
}
function csv() {
  const f = [["punto", "medida", "unidad", "fecha", "valor", "bajo_limite", "origen"]], n = Object.fromEntries(PUNTOS.map(p => [p.k, p.t]));
  for (const [g, o] of [["historia", "DGA, base historica"], ["dga", "DGA, laboratorio 2026"], ["faena", "Laboratorio de la faena, SMA"]]) for (const s in MEDIDAS) for (const k in DATA[g][s]) for (const [u, v, m] of DATA[g][s][k]) f.push([n[k], MEDIDAS[s].n, MEDIDAS[s].u || "pH", g === "historia" ? new Date(u * 864e5).toISOString().slice(0, 10) : fecha(u).toISOString().slice(0, 16).replace("T", " "), v, m ? "si" : "no", o]);
  bajar(new Blob(["\ufeff" + f.map(r => r.join(";")).join("\r\n")], {type: "text/csv"}), "nadir-mapocho-mediciones.csv");
}
function lamina() {
  map.once("render", () => {
    const k = devicePixelRatio || 1, c = caja(), W = modo === "derrame" ? c.x1 + 30 : c.W, sup = c.chico ? 0 : c.y0 - 30, cab = 128, pie = 34, H = c.H - sup, cv = document.createElement("canvas"), g = cv.getContext("2d"); cv.width = W * k; cv.height = (H + cab + pie) * k; g.scale(k, k); g.fillStyle = "#F4F7F9"; g.fillRect(0, 0, W, H + cab + pie);
    g.save(); g.beginPath(); g.rect(0, cab, W, H); g.clip(); g.drawImage(map.getCanvas(), 0, cab - sup, $("mapa").clientWidth, $("mapa").clientHeight); g.drawImage($("lienzo"), 0, cab - sup, c.W, c.H); g.restore();
    const an = c.chico ? W - 32 : W - 330; g.fillStyle = "#13233A"; g.font = "500 30px Jost"; g.fillText($("titulo").textContent, 16, 40); g.font = "400 15.5px Jost"; let l = "", y = 66; for (const w of $("lectura").textContent.split(" ")) {if (g.measureText(l + w).width > an) {g.fillText(l, 16, y); l = ""; y += 20} l += w + " "} g.fillText(l, 16, y);
    if (!c.chico) {COLOR.forEach((q, i) => {g.fillStyle = q; g.fillRect(W - 290 + i * 45, 46, 44, 13)}); g.fillStyle = "#43526A"; g.font = "400 14px Jost"; g.fillText(md === "ph" ? "pH, más oscuro es más ácido" : MEDIDAS[md].n + ", veces la norma de riego", W - 290, 34); g.fillText(md === "ph" ? "5,5 o más" : "bajo la norma", W - 290, 78); g.textAlign = "right"; g.fillText(md === "ph" ? "menos de 3,5" : "más de 500", W - 20, 78); g.textAlign = "left"}
    g.fillStyle = "#43526A"; g.font = `400 ${c.chico ? 10.5 : 13.5}px Jost`; g.fillText("Datos de SMA y DGA. Relieve Copernicus DEM © DLR y Airbus, ríos BCN. Nadir, Camilo López Barra.", 16, H + cab + pie - 12);
    cv.toBlob(b => bajar(b, `nadir-mapocho-${modo}-${md}.png`));
  }); map.triggerRepaint();
}

// ---------- Arranque ----------
$("especie").innerHTML = Object.entries(MEDIDAS).map(([k, m]) => `<option value="${k}">${m.n}</option>`).join("");
$("refs").innerHTML = Object.values(REFS).map(r => `<li><a href="${r[1]}">${r[0]}</a></li>`).join("");
document.querySelectorAll("[data-c]").forEach(e => {e.textContent = N({fuera: DATA.fuera, menos: PARES.menos, total: PARES.total}[e.dataset.c])});
$("diecisiete").tBodies[0].innerHTML = DESCARGAS_SMA.map(q => `<tr>${q.map(c => `<td>${c}</td>`).join("")}</tr>`).join("");
$("pares").tBodies[0].innerHTML = PARES.l.map(q => `<tr><td>${q.p.t.split(",")[0]}</td><td>${decir(q.u)}</td><td>${MEDIDAS[q.s].n}</td><td>${dec(q.v, q.s)}</td><td>${dec(q.f, q.s)}</td><td>${q.d < 60 ? q.d + " min" : F(q.d / 60, 1) + " h"}</td></tr>`).join("");
document.addEventListener("click", ev => {
  const b = ev.target.closest("button"); if (!b) return;
  if (b.dataset.modo) ponerModo(b.dataset.modo);
  else if (b.dataset.h) {const i = +b.dataset.h; ponerHito(i); $("episodio").querySelector(`[data-h="${i}"]`).focus({preventScroll: true})}
  else if (b.dataset.vista) {if (b.dataset.vista === "datos") tablas(); parar(); $("v-" + b.dataset.vista).showModal()}
  else if (b.classList.contains("cerrar")) {const d = b.closest("dialog"); d ? d.close() : (cerrarFicha(), guardar())}
  else if (b.id === "tocar") rodar();
  else if (b.id === "mas" || b.id === "menos") map?.[b.id === "mas" ? "zoomIn" : "zoomOut"]();
  else if (b.id === "todo") {cerrarFicha(); encuadrar(); guardar()}
  else if (b.id === "lamina" && listo) lamina();
  else if (b.id === "csv") csv();
});
$("mes").addEventListener("input", ev => {parar(); poner(+ev.target.value)});
$("especie").addEventListener("change", ev => {md = ev.target.value; textos(); pintar(); dibujar(); ficha(); guardar()});
addEventListener("keydown", ev => {if (ev.key === "Escape" && elegido && !document.querySelector("dialog[open]")) {cerrarFicha(); guardar()}});
const leer = () => {
  const p = new URLSearchParams(location.hash.slice(1)); if (VENTANA[p.get("vista")]) modo = p.get("vista"); if (MEDIDAS[p.get("medida")]) md = p.get("medida"); $("especie").value = md;
  const m = Date.parse((p.get("momento") || "") + "Z"); if (m === m) {t = (m - T0) / MIN; const i = HITOS.findIndex(h => min(h.d) === t); if (i >= 0) hito = i} if (+p.get("anio") >= 1975) anio = +p.get("anio"); elegido = PUNTOS.find(q => q.k === p.get("punto")) || null;
  textos(); cronologia(); regla(); poner(modo === "historia" ? anio : t, true); ficha();
};
leer(); let antes = innerWidth;
new ResizeObserver(() => {if (!listo) return; map.resize(); const cambia = innerWidth !== antes; antes = innerWidth; if (cambia || !movil.matches) encuadrar(0); dibujar()}).observe($("escena"));
addEventListener("hashchange", leer);
document.fonts.load("500 16px Jost").finally(() => document.fonts.load("400 16px Jost").finally(() => {
  try {iniciar()} catch (e) {$("mapa").innerHTML = "<p style='padding:1rem'>Este navegador no puede dibujar el mapa porque tiene desactivada la aceleración gráfica (WebGL). Las cifras están en la vista Datos.</p>"}
}));
