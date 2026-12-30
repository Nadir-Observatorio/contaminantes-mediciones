"use strict";
// ---------- Datos ----------
const P = DATA.parques.map((o, i) => ({...o, i, v3: o.v, n: o.m.length ? juntar(o.m.map(q => q[0])) : o.extra[0], com: [...new Set(o.m.length ? o.m.map(q => q[3]) : [o.extra[1]])]}));
const S = DATA.solares.map((o, i) => ({...o, i}));
const C = [...P.flatMap(o => o.m.map(q => ({t: 0, n: q[0], mw: q[1], a: q[2], x: o.x, y: o.y, r: o.r, o}))), ...S.map(o => ({t: 1, n: o.n, mw: o.mw, a: o.a, x: o.x, y: o.y, r: o.r, o}))];
const A0 = Math.min(...C.filter(c => c.a).map(c => c.a)), A1 = Math.max(...C.filter(c => c.a).map(c => c.a)), ANIOS = Array.from({length: A1 - A0 + 1}, (_, i) => A0 + i);
const CORTE = new Date(DATA.corte + "T12:00").toLocaleDateString("es-CL", {day: "numeric", month: "long", year: "numeric"});
const sumaMW = v => v.reduce((s, c) => s + (c.mw || 0), 0), MW = v => `${v < 10 ? D(v) : N(v)} MW`, GENTE = v => N(v < 100 ? v : v < 1000 ? Math.round(v / 10) * 10 : Math.round(v / 100) * 100);
const metros = R => R < 1000 ? `${R} metros` : R === 1000 ? "1 kilómetro" : `${R / 1000} kilómetros`;
const sueloDe = v => v.reduce((s, q) => s.map((x, i) => x + q.s[i]), [0, 0, 0, 0, 0]);

// ---------- Estado ----------
let modo = 0, anio = A1, dis = 2, sel = null, region = "", map = null, listo = false, sobre = null, marcha = 0, puntos = [];
const mismo = (a, b) => !!a && !!b && a.t === b.t && a.o === b.o;
const filasV = () => P.filter(o => !region || o.r === region), REG = ORDEN.filter(r => DATA.paneles.some(q => q.r === r));

// ---------- Mapa ----------
function armar(geo, capa, donde) {
  if (donde === "terreno") return;
  geo("anillos", fc([])); capa("anillos", "fill", "anillos", {"fill-color": VIENTO, "fill-opacity": .13}); capa("anillos-l", "line", "anillos", {"line-color": VIENTO, "line-width": 1.6, "line-opacity": .85});
  geo("paneles", fc(FORMAS.paneles.map((g, i) => {const q = DATA.paneles[i], k = q.s.indexOf(Math.max(...q.s)); return {type: "Feature", properties: {i, k: SUELOS[k][1]}, geometry: g}})));
  capa("paneles", "fill", "paneles", {"fill-color": SOL, "fill-opacity": .9}); capa("paneles-l", "line", "paneles", {"line-color": "#5B3B00", "line-width": [...Z, 7, .2, 12, 1.1]}, {}, {minzoom: 6.5});
  geo("aspas", fc(P.flatMap(o => o.g.map(g => punto(g, {i: o.i}))))); capa("aspas", "circle", "aspas", {"circle-radius": [...Z, 6, 1.2, 9, 2.6, 12, 4.5], "circle-color": "#fff", "circle-stroke-color": "#0B4F59", "circle-stroke-width": [...Z, 6, .8, 12, 2]}, {}, {minzoom: 6.5});
  geo("pts", fc([])); capa("pts", "circle", "pts", {"circle-radius": [...Z, 3, ["*", .72, ["get", "z"]], 6.5, ["get", "z"]], "circle-color": ["get", "k"], "circle-opacity": ["interpolate", ["linear"], ["zoom"], 8, .85, 10, .25], "circle-stroke-color": "#fff", "circle-stroke-width": [...Z, 3, .5, 6.5, 1]}, {"circle-sort-key": ["-", 0, ["get", "z"]]});
  geo("eleg", fc([])); capa("eleg", "circle", "eleg", {"circle-radius": [...Z, 3, ["+", ["*", .72, ["get", "z"]], 4], 6.5, ["+", ["get", "z"], 4]], "circle-color": "rgba(0,0,0,0)", "circle-stroke-color": "#0B1A2E", "circle-stroke-width": 2.6});
}
const radio = mw => Math.max(2.2, Math.sqrt(mw || 1) * .62);
function pintar() {
  if (!listo) return; let v = [];
  if (modo === 0) v = C.filter(c => c.x !== undefined && c.a && c.a <= anio).map(c => ({c, z: radio(c.mw), k: c.t ? SOL : VIENTO}));
  if (modo === 1) v = P.map(o => ({c: {t: 0, o, x: o.x, y: o.y}, z: 3 + Math.sqrt(o.v3[dis][1]) * .13, k: VIENTO}));
  if (modo === 2) v = S.filter(o => o.x !== undefined && o.p.length).map(o => {const q = sueloDe(o.p.map(i => DATA.paneles[i])); return {c: {t: 1, o, x: o.x, y: o.y}, z: Math.max(2.4, radio(o.mw)), k: SUELOS[q.indexOf(Math.max(...q))][1]}});
  puntos = v; map.getSource("pts").setData(fc(v.map((q, i) => punto([q.c.x, q.c.y], {i, z: q.z, k: q.k}))));
  map.setPaintProperty("paneles", "fill-color", modo === 2 ? ["get", "k"] : SOL);
  const a = modo === 1 && sel && !sel.t ? [2, 1, 0].filter(j => j <= dis).map(j => ({type: "Feature", properties: {}, geometry: FORMAS.anillos[sel.o.i][j]})) : []; map.getSource("anillos").setData(fc(a)); resaltar();
}
const resaltar = () => {if (listo) map.getSource("eleg").setData(fc([sel, sobre].filter(s => s && s.o.x !== undefined).map(s => punto([s.o.x, s.o.y], {z: puntos.find(q => mismo(q.c, s))?.z || 6}))))};
function encuadrar(ms = 800, arriba = 60) {
  if (!listo || $("mapa").clientHeight < 160 || $("mapa").clientWidth < 160) return; const chico = movil.matches, pad = chico ? 24 : margenMapa(arriba); let x, y, h = .8;
  if (sel && sel.o.x !== undefined) {const o = sel.o, f = sel.t ? (o.p || []).flatMap(i => shape(FORMAS.paneles[i])) : modo === 1 ? shape(FORMAS.anillos[o.i][dis]) : o.g; x = [o.x, ...f.map(q => q[0])]; y = [o.y, ...f.map(q => q[1])]; h = .012}
  else {const v = [...C, ...P].filter(c => c.x !== undefined && (!region || c.r === region)); x = v.map(c => c.x); y = v.map(c => c.y); h = region ? .15 : .8}
  map.fitBounds([[Math.min(...x) - h, Math.min(...y) - h], [Math.max(...x) + h, Math.max(...y) + h]], {padding: pad, duration: quieto.matches ? 0 : ms, maxZoom: 13});
}
const shape = g => (g.type === "Polygon" ? [g.coordinates] : g.coordinates).flatMap(p => p[0]);
function notaDe(c, extra = "") {
  const o = c.o; if (c.t) return `<b>${o.n}</b>Central solar de ${MW(o.mw)}${o.a ? `, desde ${o.a}` : ""}<br>${o.c}`;
  if (modo === 1 || !c.n) {const q = o.v3[dis]; return `<b>${o.n}</b>${o.t} aerogeneradores. A menos de ${metros(DATA.distancias[dis])} viven entre ${GENTE(q[0])} y ${GENTE(q[2])} personas`}
  return `<b>${c.n}</b>Parque eólico${c.mw ? ` de ${MW(c.mw)}` : ""}, desde ${c.a}<br>${o.com.join(", ")}`;
}
function iniciar() {
  map = nuevoMapa(armar);
  map.on("load", () => {listo = true; map.moveLayer("ciudades"); pintar(); encuadrar(0); dibujar(); document.body.dataset.listo = "1"});
  const cerca = p => {const r = [[p.x - 6, p.y - 6], [p.x + 6, p.y + 6]], f = map.queryRenderedFeatures(r, {layers: ["pts"]}); if (f.length) return puntos[f[0].properties.i].c; const a = map.queryRenderedFeatures(r, {layers: ["aspas"]}); if (a.length) return {t: 0, o: P[a[0].properties.i]}; const g = map.queryRenderedFeatures(p, {layers: ["paneles"]}); if (g.length) {const o = S.find(s => s.p?.includes(g[0].properties.i)); if (o) return {t: 1, o}} return null};
  map.on("mousemove", e => {if (movil.matches) return; const q = cerca(e.point); map.getCanvas().style.cursor = q ? "pointer" : ""; if (q !== sobre) {sobre = q; resaltar(); dibujar()} q ? nota(e.point.x, e.point.y, notaDe(q)) : ocultar()});
  map.on("mouseout", () => {sobre = null; resaltar(); dibujar(); ocultar()}); 
  map.on("click", e => {const q = cerca(e.point); if (q && !mismo(q, sel)) elegir(q)});
}

// ---------- Gráficos ----------
function caja() {
  const W = $("escena").clientWidth, H = $("escena").clientHeight, chico = movil.matches, p = $("portada"), m = chico ? 0 : $("mapa").clientWidth, f = !chico && !$("ficha").hidden ? $("ficha").offsetWidth : 0, arr = chico ? $("mapa").offsetHeight + 30 : p.offsetTop + p.offsetHeight + 34;
  const x1 = W - (f ? f + 24 : chico ? 12 : 30);
  if (modo === 0) return {W, H, m, f, chico, x0: m + (chico ? 34 : 62), x1, y0: arr, y1: H - (chico ? 96 : 172)};
  if (modo === 1) {const n = filasV().length, h = Math.min(30, (H - arr - 26) / n); return {W, H, m, f, chico, n, h, x0: m + (chico ? 150 : f ? 200 : 330), x1, y0: arr + 16, y1: arr + 16 + n * h}}
  const h = Math.min(54, (H - arr - 30) / REG.length); return {W, H, m, f, chico, n: REG.length, h, x0: m + (chico ? 104 : 166), x1, y0: arr + 16, y1: arr + 16 + REG.length * h};
}
let pedido = 0; const dibujar = () => {if (!pedido) pedido = requestAnimationFrame(() => {pedido = 0; if (listo) pintarLienzo()})};
const corta = (g, s, w) => {if (g.measureText(s).width <= w) return s; while (s.length > 3 && g.measureText(s + "…").width > w) s = s.slice(0, -1); return s.trimEnd().replace(/,$/, "") + "…"};
const enTrama = [];
function pintarLienzo() {
  const c = caja(), g = lienzo($("lienzo"), c.W, c.H), tam = c.chico ? 12 : 13.5; enTrama.length = 0; [crecimiento, vecinos, suelo][modo](c, g, tam);
}
// Cada círculo es una central, a la altura en que está en el mapa y en el año en que partió
function crecimiento(c, g, tam) {
  const {x0, x1, y0, y1, chico} = c, w = (x1 - x0) / ANIOS.length, X = a => x0 + (a - A0 + .5) * w, Y = (() => {const y = C.filter(q => q.y !== undefined && (!region || q.r === region)).map(q => q.y), a = Math.max(...y), b = Math.min(...y), z = q => Math.log(Math.tan(Math.PI / 4 + q * Math.PI / 360)); return q => y0 + 10 + (z(a) - z(q)) / Math.max(1e-6, z(a) - z(b)) * (y1 - y0 - 20)})();
  g.letra(chico ? "Centrales según el año en que partieron" : "Cada círculo es una central, en el año en que partió y de norte a sur", x0, y0 - 14, "left", 500, "#13233A", chico ? 12 : 15);
  g.fillStyle = "#fff"; g.fillRect(x0, y0, x1 - x0, y1 - y0); g.fillStyle = "rgba(224,160,60,.13)"; g.fillRect(x0 + (anio - A0) * w, y0, w, y1 - y0);
  g.save(); g.beginPath(); g.rect(x0 - 60, y0, x1 - x0 + 60, y1 - y0); g.clip();
  for (let q = -20; q >= -54; q -= 5) {const y = Y(q); if (y > y0 + 4 && y < y1 - 2) {g.raya(x0, y, x1, y, "#E1E6EB"); g.letra(`${-q}°`, x0 - 7, y + 4.5, "right", 400, "#43526A", tam)}} g.restore();
  g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
  C.filter(q => q.a && q.y !== undefined).map(q => ({q, r: radio(q.mw) * (chico ? .75 : 1), h: ((q.o.i * 7919 + (q.t ? 0 : 31)) % 97) / 97 - .5})).sort((a, b) => b.r - a.r).forEach(({q, r, h}) => {const x = X(q.a) + h * w * .7, y = Y(q.y), ya = q.a <= anio, foco = mismo(q, sel) || mismo(q, sobre); if (region && q.r !== region) return; g.globalAlpha = ya ? sel && !foco ? .3 : .78 : .13; g.disco(x, y, r, q.t ? SOL : VIENTO, foco ? "#0B1A2E" : "#fff", foco ? 2.4 : .8); if (y > y0 && y < y1) enTrama.push({x, y, r, c: q})});
  g.globalAlpha = 1; g.restore();
  // Potencia acumulada
  const b0 = y1 + 30, b1 = b0 + (chico ? 58 : 74), v = C.filter(q => q.a && (!region || q.r === region)), tope = sumaMW(v) || 1, cada = [1, 2, 3, 5].find(q => q * w >= 38) || 5;
  ANIOS.forEach((a, i) => {const u = v.filter(q => q.a <= a), so = sumaMW(u.filter(q => q.t)), vi = sumaMW(u) - so, x = x0 + i * w, si = a === anio, H = (b1 - b0); g.globalAlpha = a <= anio ? 1 : .3; g.fillStyle = VIENTO; g.fillRect(x + .5, b1 - vi / tope * H, w - 1, vi / tope * H); g.fillStyle = SOL; g.fillRect(x + .5, b1 - (vi + so) / tope * H, w - 1, so / tope * H); g.globalAlpha = 1; if (si || (A1 - a) % cada === 0 && Math.abs(a - anio) * w > 40) g.letra(a, x + w / 2, y1 + 17, "center", si ? 600 : 400, si ? "#13233A" : "#43526A", tam)});
  g.letra(`Potencia total en ${anio}, ${MW(sumaMW(v.filter(q => q.a <= anio)))}`, x0, b0 + 14, "left", 500, "#13233A", chico ? 13 : 15);
}
function vecinos(c, g, tam) {
  const v = filasV(), {x0, x1, y0, h, chico, m} = c, R = DATA.distancias[dis], tope = Math.max(...v.map(o => o.v3[dis][2]), 10), paso = [5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find(q => tope / q <= (chico ? 3 : 5)) || 5000, X = q => x0 + 8 + q / tope * (x1 - x0 - 30), ft = Math.min(14, Math.max(11, h - .5));
  g.letra(`Personas a menos de ${metros(R)}`, x0, y0 - 28 < 0 ? y0 : y0 - 24, "left", 500, "#13233A", chico ? 13 : 15); if (!chico) g.letra("Aerogeneradores", x0 - 14, y0 - 24, "right", 400, "#43526A", 13);
  for (let q = 0; q <= tope; q += paso) {g.raya(X(q), y0 - 2, X(q), c.y1, "#DCE2E8"); g.letra(N(q), X(q), y0 - 6, "center", 400, "#43526A", 12)}
  v.forEach((o, i) => {
    const y = y0 + (i + .5) * h, q = o.v3[dis], foco = sel?.o === o || sobre?.o === o, cx = x0 - 14; if (foco) {g.fillStyle = "#DDE8EC"; g.fillRect(m + 8, y - h / 2, x1 - m - 6, h)}
    if (i && v[i - 1].r !== o.r) g.raya(m + 20, y - h / 2, x1, y - h / 2, "#C3CDD7");
    g.font = `${foco ? 500 : 400} ${ft}px Jost`; g.letra(o.t, cx, y + ft * .34, "right", 500, "#0B4F59", ft); const an = x0 - m - (chico ? 48 : 70); g.font = `${foco ? 500 : 400} ${ft}px Jost`; g.letra(corta(g, o.n, an), cx - 32, y + ft * .34, "right", foco ? 500 : 400, foco ? "#13233A" : "#43526A", ft);
    const gr = Math.min(9, h * .5); g.fillStyle = "rgba(18,128,143,.32)"; g.fillRect(X(q[0]), y - gr / 2, Math.max(1.5, X(q[2]) - X(q[0])), gr); g.disco(X(q[1]), y, Math.min(5.5, h * .32), VIENTO, "#fff", 1.2);
    enTrama.push({x: m, y: y - h / 2, w: x1 - m, h, c: {t: 0, o}});
  });
}
function suelo(c, g, tam) {
  const {x0, x1, y0, h, chico, m} = c, v = REG.map(r => {const q = DATA.paneles.filter(p => p.r === r); return {r, ha: q.reduce((s, p) => s + p.ha, 0), s: sueloDe(q)}}), tope = Math.max(...v.map(q => q.ha)), an = x1 - x0, wa = an * (chico ? .26 : .34), xb = x0 + wa + (chico ? 26 : 70), wb = x1 - xb;
  g.letra(chico ? "Hectáreas" : "Hectáreas con paneles", x0, y0 - 14, "left", 500, "#13233A", chico ? 13 : 15); g.letra(chico ? "Clase de suelo, en %" : "En qué clase de suelo están, en %", xb, y0 - 14, "left", 500, "#13233A", chico ? 13 : 15);
  v.forEach((q, i) => {
    const y = y0 + i * h, gr = Math.min(26, h * .62), yy = y + (h - gr) / 2, foco = region === q.r || sobre?.r === q.r; if (foco) {g.fillStyle = "#E3EAF0"; g.fillRect(m + 10, y, x1 - m - 6, h)}
    g.font = `400 ${tam}px Jost`; g.letra(corta(g, chico && q.r === "Arica y Parinacota" ? "Arica" : q.r, x0 - m - 16), x0 - 9, y + h / 2 + 5, "right", foco ? 500 : 400, foco ? "#13233A" : "#43526A", tam);
    const b = q.ha / tope * (wa - (chico ? 34 : 44)); g.fillStyle = SOL; g.fillRect(x0, yy, Math.max(1.5, b), gr); g.letra(N(q.ha), x0 + b + 6, y + h / 2 + 5, "left", 500, "#13233A", tam);
    if (CON_ESTUDIO.includes(q.r)) {let x = xb; q.s.forEach((z, k) => {const a = z / q.ha * wb; if (a < .4) return; g.fillStyle = SUELOS[k][1]; g.fillRect(x, yy, a - 1, gr); const t = N(z / q.ha * 100); if (a > 26 && gr > 13) g.letra(t, x + a / 2, y + h / 2 + 5, "center", 500, k === 0 ? "#fff" : "#13233A", tam); x += a})}
    else {g.raya(xb, y + h / 2, x1, y + h / 2, "#C3CDD7", 1, [2, 5])}
    enTrama.push({x: m, y, w: x1 - m, h, r: q.r});
  });
}
function donde(ev) {
  const r = $("escena").getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top; if (!listo) return null; const c = caja();
  if (modo === 0) {if (x < c.x0 || x > c.x1) return null; let m = null, d = 1e9; for (const p of enTrama) {const q = Math.hypot(p.x - x, p.y - y) - p.r; if (q < d) {d = q; m = p}} if (m && d < 3 && y < c.y1) return {x, y, c: m.c}; return {x, y, a: A0 + Math.min(ANIOS.length - 1, Math.floor((x - c.x0) / (c.x1 - c.x0) * ANIOS.length)), abajo: y > c.y1}}
  const f = enTrama.find(p => x >= p.x && x <= p.x + p.w && y >= p.y && y < p.y + p.h); return f ? {x, y, c: f.c, r: f.r} : null;
}
$("toque").addEventListener("pointermove", ev => {
  if (ev.pointerType === "touch") return; const q = donde(ev), s = q?.c || (q?.r ? {r: q.r, o: {}} : null); $("toque").style.cursor = q && (q.c || q.r || q.abajo) ? "pointer" : ""; if (s?.o !== sobre?.o || s?.r !== sobre?.r) {sobre = s; if (!q?.r) resaltar(); dibujar()}
  if (q?.c) nota(q.x, q.y, notaDe(q.c)); else if (q?.r) {const v = DATA.paneles.filter(p => p.r === q.r), t = sueloDe(v), n = S.filter(o => o.r === q.r); nota(q.x, q.y, `<b>${q.r}</b>${N(v.reduce((a, p) => a + p.ha, 0))} hectáreas con paneles. ${n.length} ${n.length === 1 ? "central" : "centrales"} en la lista oficial${CON_ESTUDIO.includes(q.r) ? `. ${N(t[0])} hectáreas en suelos de clase I a III` : ". Los estudios de suelo usados no la cubren"}`)}
  else if (q?.abajo) {const v = C.filter(z => z.a === q.a && (!region || z.r === region)); nota(q.x, q.y, `<b>${q.a}</b>Partieron ${v.length} centrales con ${MW(sumaMW(v))}`)} else ocultar();
});
$("toque").addEventListener("pointerleave", () => {sobre = null; resaltar(); dibujar(); ocultar()});
$("toque").addEventListener("click", ev => {const q = donde(ev); if (!q) return; parar(); if (q.c) mismo(q.c, sel) ? cerrarFicha() : elegir(q.c); else if (q.r) {region = region === q.r ? "" : q.r; sel = null; refrescar(900)} else if (q.a) {anio = q.a; refrescar()}});

// ---------- Textos ----------
function textos() {ponerTextos(); vestir()}
function ponerTextos() {
  ponerRiesgo(MODOS[modo].k);
  const lugar = region ? `, ${region}` : "";
  if (modo === 0) {
    const v = C.filter(c => (c.a ? c.a <= anio : anio === A1) && (!region || c.r === region)), so = v.filter(c => c.t), vi = v.filter(c => !c.t);
    $("titulo").textContent = `Viento y sol${lugar}`;
    const cu = (k, uno, mas) => `${N(k)} ${k === 1 ? uno : mas}`;
    $("lectura").textContent = `${anio === A1 ? `Al ${CORTE} había` : `Al terminar ${anio} había`} ${cu(so.length, "central solar", "centrales solares")} con ${MW(sumaMW(so))} y ${cu(vi.length, "parque eólico", "parques eólicos")} con ${MW(sumaMW(vi))} en funcionamiento.${anio === A1 && !region ? ` En 2025 dieron cerca del 38 % de la electricidad del país, sin quemar combustible. Ese año no se alcanzaron a usar 6.084 GWh de viento y sol por falta de líneas o de demanda a esa hora.` : ""}`;
  } else if (modo === 1) {
    const v = filasV(), R = DATA.distancias[dis], q = region ? null : DATA.suma[dis], m = [...v].sort((a, b) => b.v3[dis][1] - a.v3[dis][1])[0];
    $("titulo").textContent = `Quién vive cerca de los aerogeneradores${lugar}`;
    $("lectura").textContent = v.length ? `${q ? `Entre ${GENTE(q[0])} y ${GENTE(q[2])} personas viven a menos de ${metros(R)} de uno de los ${N(v.reduce((s, o) => s + o.t, 0))} aerogeneradores de los parques. ` : `Hay ${N(v.reduce((s, o) => s + o.t, 0))} aerogeneradores en ${v.length} ${v.length === 1 ? "conjunto" : "conjuntos"}. `}El rango es amplio porque el censo da la población rural por entidades grandes. ${m.v3[dis][1] > 0 ? `Donde más gente hay es en ${m.m.length > 3 ? `el conjunto de ${m.com[0]}` : m.n}, entre ${GENTE(m.v3[dis][0])} y ${GENTE(m.v3[dis][2])}.` : ""}` : "No hay parques eólicos en esta región.";
  } else {
    const v = DATA.paneles.filter(p => !region || p.r === region), ha = v.reduce((s, p) => s + p.ha, 0), e = DATA.paneles.filter(p => region ? p.r === region : CON_ESTUDIO.includes(p.r)), t = sueloDe(e), he = e.reduce((s, p) => s + p.ha, 0), con = !region || CON_ESTUDIO.includes(region);
    $("titulo").textContent = `El suelo bajo los paneles${lugar}`;
    $("lectura").textContent = `Los paneles cubren ${N(ha)} hectáreas${region ? "" : " en el país"}. ${con ? `${region ? `Los estudios de suelo clasifican ${N(t[0] + t[1] + t[2])}. ` : `De Coquimbo al Maule son ${N(he)}, y los estudios de suelo clasifican ${N(t[0] + t[1] + t[2])}. `}De ellas, ${N(t[0])} están en suelos de clase I a III, los mejores para cultivar, y ${N(t[1])} en clase IV, que admite cultivos con limitaciones.` : "Los estudios de suelo usados aquí no cubren esta región."}`;
  }
  $("leyenda").innerHTML = modo === 0 ? `<b>Centrales en funcionamiento</b><div class="puntos"><span><i style="background:${SOL};border-radius:50%;width:.9rem;height:.9rem"></i>Solar</span><span><i style="background:${VIENTO};border-radius:50%;width:.9rem;height:.9rem"></i>Eólica</span></div><small>El tamaño del círculo indica la potencia.</small>`
    : modo === 1 ? `<b>Personas cerca</b><div class="puntos"><span><i style="background:rgba(18,128,143,.35)"></i>Entre lo mínimo y lo máximo</span><span><i style="background:${VIENTO};border-radius:50%;width:.8rem;height:.8rem"></i>Estimación por superficie</span></div>` : `<b>Clase de suelo</b><div class="puntos">${SUELOS.map(q => `<span><i style="background:${q[1]}"></i>${q[0]}</span>`).join("")}</div>`;
  document.querySelectorAll(".modos button").forEach((b, i) => b.setAttribute("aria-pressed", i === modo));
  $("region").value = region; $("dis-l").hidden = modo !== 1; $("dis").value = dis; $("pista").hidden = modo !== 0; $("anio").value = anio; $("anio-n").textContent = anio;
  $("andar").setAttribute("aria-label", marcha ? "Detener" : "Recorrer los años"); $("andar").innerHTML = marcha ? '<svg width="14" height="14"><path d="M1 0h4v14H1zM9 0h4v14H9z" fill="currentColor"/></svg>' : '<svg width="14" height="14"><path d="M2 0l12 7-12 7z" fill="currentColor"/></svg>';
}
const clave = s => (s.t ? "s" : "e") + "-" + (s.t ? simple(s.o.n) + "-" + s.o.i : simple(s.o.n).slice(0, 40));
function guardar() {const p = new URLSearchParams(); if (modo) p.set("vista", MODOS[modo].k); if (!modo && anio !== A1) p.set("anio", anio); if (modo === 1 && dis !== 2) p.set("metros", DATA.distancias[dis]); if (region) p.set("region", simple(region)); if (sel) p.set("central", clave(sel)); vistaEnlace(p)}
function refrescar(ms) {if (ms !== undefined) ocultar(); textos(); ficha(); pintar(); if (ms !== undefined) encuadrar(ms); dibujar(); guardar()}
const elegir = c => {sel = {t: c.t, o: c.o}; sobre = null; if (region && c.o.r !== region) region = ""; $("ficha").scrollTop = 0; refrescar(900)};
const cerrarFicha = () => {sel = null; refrescar(900)};
function parar() {if (marcha) {clearInterval(marcha); marcha = 0; textos()}}
function andar() {if (marcha) return parar(); if (anio === A1) anio = A0; marcha = setInterval(() => {if (anio >= A1) return parar(); anio++; refrescar()}, 700); refrescar()}
function ponerModo(m) {parar(); modo = m; if (sel && (m === 1 && sel.t || m === 2 && !sel.t)) sel = null; refrescar(700)}

// ---------- Ficha ----------
const ESTADO = s => s.startsWith("Terminado - PDC") ? "Terminó con un programa de cumplimiento" : s.startsWith("Terminado - Sanción") ? "Terminó con sanción" : s.startsWith("Terminado - Abs") ? "Terminó con absolución" : s.startsWith("Programa") ? "Con un programa de cumplimiento en marcha" : "En curso";
const procesos = s => s?.length ? `<h3>Procesos de la Superintendencia del Medio Ambiente</h3>${s.map(q => `<div class="contexto"><p><a href="${q[3]}">${q[0]}</a>, iniciado el ${q[1].replaceAll("-", "/")}. ${ESTADO(q[2])}.${HECHOS[q[0]] ? ` ${HECHOS[q[0]][0]} <a href="${HECHOS[q[0]][1]}">Ver los cargos</a>.` : ""}</p></div>`).join("")}<p class="fuentes">Un proceso abierto reúne cargos y no prueba una infracción. Estado al ${CORTE}.</p>` : "";
const enRegion = r => ({Metropolitana: "Región Metropolitana", Maule: "Región del Maule", "Biobío": "Región del Biobío"}[r] || `Región de ${r}`);
function ficha() {
  const f = $("ficha"), o = sel?.o; f.hidden = !o; $("app").classList.toggle("con-ficha", !!o); if (!o) return; const arriba = f.scrollTop; let h;
  if (sel.t) {
    const v = (o.p || []).map(i => DATA.paneles[i]), ha = v.reduce((s, p) => s + p.ha, 0), t = sueloDe(v);
    h = `<h2>${o.n}</h2><p class="sub">Central solar. ${o.c}, ${enRegion(o.r)}</p><dl class="datos"><dt>Potencia</dt><dd>${MW(o.mw)}</dd><dt>En funcionamiento desde</dt><dd>${o.a || "Sin dato"}</dd><dt>Superficie de los paneles</dt><dd>${ha ? `${D(ha, ha < 10 ? 1 : 0)} ha` : "Sin dibujar"}</dd></dl>
      ${ha ? `<p class="fuentes">Paños dibujados en OpenStreetMap a menos de 500 metros del punto oficial. Si hay centrales vecinas, el paño puede ser compartido.</p>` : `<p class="fuentes">OpenStreetMap todavía no tiene dibujados paneles a menos de 500 metros del punto oficial, o el punto está corrido.${o.x === undefined ? " En esta central el reporte trae una coordenada que no sirve." : ""}</p>`}
      ${ha && t[4] < ha * .98 ? `<h3>Clase de suelo</h3><div class="tira">${t.map((z, k) => z / ha > .005 ? `<i style="flex:${z};background:${SUELOS[k][1]}"></i>` : "").join("")}</div><dl class="datos">${t.map((z, k) => z / ha > .005 ? `<dt>${SUELOS[k][0]}</dt><dd>${N(z / ha * 100)} %</dd>` : "").join("")}</dl>` : ""}${procesos(o.s)}`;
  } else {
    const u = o.m.length ? o.m : null;
    h = `<h2>${o.n}</h2><p class="sub">${o.t} aerogeneradores${o.m.length > 1 ? ` en ${o.m.length} parques que están juntos` : ""}. ${juntar(o.com)}, ${enRegion(o.r)}</p>
      ${u ? `<table class="est"><thead><tr><th>Parque</th><th>Desde</th><th>Potencia</th></tr></thead><tbody>${u.map(q => `<tr><td>${q[0]}</td><td>${q[2]}</td><td>${q[1] ? MW(q[1]) : "Sin dato"}</td></tr>`).join("")}</tbody></table>` : `<p>Está dibujado en OpenStreetMap y no aparece en la lista de centrales en funcionamiento del Coordinador. Puede estar en construcción o en una red aislada.</p>`}
      <h3>Personas que viven cerca</h3><table class="est"><thead><tr><th>A menos de</th><th>Mínimo</th><th>Estimación</th><th>Máximo</th></tr></thead><tbody>${o.v3.map((q, j) => `<tr><td>${metros(DATA.distancias[j])}</td>${q.map(z => `<td>${GENTE(z)}</td>`).join("")}</tr>`).join("")}</tbody></table>
      <p class="fuentes">El mínimo cuenta las manzanas y entidades rurales que quedan enteras dentro de esa distancia. El máximo suma todas las que toca. La estimación reparte la población según la superficie.</p>${procesos(o.s)}`;
  }
  f.innerHTML = `<button class="cerrar">Cerrar</button>${h}`; f.scrollTop = arriba;
}
function tabla() {
  $("tabla-e").tBodies[0].innerHTML = P.map(o => `<tr data-e="${o.i}"><td><button>${o.n}</button></td><td class="izq">${o.r}</td><td>${o.t}</td><td>${o.m.length ? N(o.m.reduce((s, q) => s + (q[1] || 0), 0)) : ""}</td><td>${GENTE(o.v3[0][0])} a ${GENTE(o.v3[0][2])}</td><td>${GENTE(o.v3[1][0])} a ${GENTE(o.v3[1][2])}</td><td>${GENTE(o.v3[2][0])} a ${GENTE(o.v3[2][2])}</td><td>${o.s.length || ""}</td></tr>`).join("");
  $("tabla-s").tBodies[0].innerHTML = [...S].sort((a, b) => b.mw - a.mw).map(o => {const ha = (o.p || []).reduce((s, i) => s + DATA.paneles[i].ha, 0); return `<tr data-s="${o.i}"><td><button>${o.n}</button></td><td class="izq">${o.r}</td><td>${o.a || ""}</td><td>${D(o.mw)}</td><td>${ha ? N(ha) : ""}</td><td>${o.s?.length || ""}</td></tr>`}).join("");
}

// ---------- Arranque ----------
document.querySelector(".modos").innerHTML = MODOS.map((m, i) => `<button data-modo="${i}">${m.b}</button>`).join("");
$("region").innerHTML = `<option value="">Todo Chile</option>` + ORDEN.filter(r => [...C, ...P].some(c => c.r === r)).map(r => `<option>${r}</option>`).join(""); $("dis").innerHTML = DATA.distancias.map((R, i) => `<option value="${i}">${metros(R)}</option>`).join(""); $("docs").innerHTML = FUENTES.map(f => `<li><a href="${f[1]}">${f[0]}</a></li>`).join("");
Object.assign($("anio"), {min: A0, max: A1});
{const con = S.filter(o => o.p?.length).length, c = {solares: S.length, eolicos: C.filter(q => !q.t).length, corte: CORTE, turbinas: P.reduce((s, o) => s + o.t, 0), sueltas: DATA.sueltas, conjuntos: P.length, sinlista: P.filter(o => !o.m.length).length, con, sin: S.length - con, panos: DATA.paneles.length, prv: DATA.procesos[0], prs: DATA.procesos[1], malas: S.filter(o => o.x === undefined).length, sinanio: S.filter(o => !o.a).length, nc: N(sueloDe(DATA.paneles.filter(p => CON_ESTUDIO.includes(p.r)))[3])}; document.querySelectorAll("[data-c]").forEach(e => {const v = c[e.dataset.c]; e.textContent = typeof v === "number" ? N(v) : v})}
document.addEventListener("click", ev => {
  const fila = ev.target.closest("tr[data-e],tr[data-s]"); if (fila) {$("v-centrales").close(); const s = fila.dataset.s; if (s !== undefined && modo === 1) modo = 0; if (s === undefined && modo === 2) modo = 1; return elegir(s !== undefined ? {t: 1, o: S[+s]} : {t: 0, o: P[+fila.dataset.e]})}
  const b = ev.target.closest("button"); if (!b) return;
  if (b.dataset.modo) ponerModo(+b.dataset.modo);
  else if (b.dataset.vista) {parar(); tabla(); $("v-" + b.dataset.vista).showModal()}
  else if (b.classList.contains("cerrar")) {const d = b.closest("dialog"); d ? d.close() : cerrarFicha()}
  else if (b.id === "andar") andar();
  else if (b.id === "mas" || b.id === "menos") map?.[b.id === "mas" ? "zoomIn" : "zoomOut"]();
  else if (b.id === "todo") {sel = null; region = ""; refrescar(900)}
  else if (b.id === "lamina" && listo) {parar(); const c = caja(), corte = c.chico ? 0 : Math.max(0, c.y0 - 40), hacer = () => hacerLamina(corte, c.f ? c.x1 + 20 : c.W, "Coordinador Eléctrico Nacional, © colaboradores de OpenStreetMap, INE, Ciren. Relieve GEBCO 2024. Nadir, Camilo López Barra.", `nadir-viento-y-sol-${MODOS[modo].k}${sel ? "-" + clave(sel) : region ? "-" + simple(region) : modo ? "" : "-" + anio}.png`); if (c.chico) hacer(); else {encuadrar(0, c.y0 + 6); map.once("idle", () => {pintarLienzo(); hacer(); map.once("idle", () => encuadrar(0))})}}
  else if (b.id === "csv-e") csv([["conjunto", "comunas", "region", "latitud", "longitud", "aerogeneradores", "potencia_mw", ...DATA.distancias.flatMap(R => ["minimo", "estimacion", "maximo"].map(q => `personas_${R}m_${q}`)), "procesos_sma"], ...P.map(o => [o.n, o.com.join(", "), o.r, o.y, o.x, o.t, o.m.length ? +o.m.reduce((s, q) => s + (q[1] || 0), 0).toFixed(2) : "", ...o.v3.flat(), o.s.map(q => q[0]).join(", ")])], "nadir-parques-eolicos.csv");
  else if (b.id === "csv-s") csv([["central", "comuna", "region", "latitud", "longitud", "anio", "potencia_mw", "hectareas_paneles", "ha_clase_1_a_3", "ha_clase_4", "ha_clase_6_a_8", "ha_sin_clasificar", "ha_fuera_de_estudio", "procesos_sma"], ...S.map(o => {const v = (o.p || []).map(i => DATA.paneles[i]); return [o.n, o.c, o.r, o.y ?? "", o.x ?? "", o.a ?? "", o.mw, ...(v.length ? [+v.reduce((s, p) => s + p.ha, 0).toFixed(1), ...sueloDe(v).map(q => +q.toFixed(1))] : ["", "", "", "", "", ""]), (o.s || []).map(q => q[0]).join(", ")]})], "nadir-centrales-solares.csv");
});
$("anio").addEventListener("input", ev => {parar(); anio = +ev.target.value; refrescar()});
$("region").addEventListener("change", ev => {region = ev.target.value; sel = null; refrescar(900)}); $("dis").addEventListener("change", ev => {dis = +ev.target.value; refrescar(sel ? 700 : undefined)});
addEventListener("keydown", ev => {if (ev.key === "Escape" && sel && !document.querySelector("dialog[open]")) cerrarFicha()});
const leerEnlace = () => {
  const p = new URLSearchParams(location.hash.slice(1)), a = +p.get("anio"); modo = Math.max(0, MODOS.findIndex(m => m.k === p.get("vista"))); anio = ANIOS.includes(a) ? a : A1; dis = Math.max(0, DATA.distancias.indexOf(+(p.get("metros") || 2000))); region = ORDEN.find(r => simple(r) === p.get("region")) || ""; const k = p.get("central");
  sel = k ? [...P.map(o => ({t: 0, o})), ...S.map(o => ({t: 1, o}))].find(s => clave(s) === k) || null : null; if (sel && (modo === 1 && sel.t || modo === 2 && !sel.t)) sel = null; if (sel && region && sel.o.r !== region) region = "";
};
leerEnlace(); textos(); ficha();
new ResizeObserver(() => {if (!listo) return; map.resize(); encuadrar(0); dibujar()}).observe($("escena"));
addEventListener("hashchange", () => {parar(); leerEnlace(); refrescar(0)});
conFuente(() => {try {iniciar()} catch (e) {sinMapa()}});
