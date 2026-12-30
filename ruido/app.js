"use strict";
// ---------- Datos ----------
const E = DATA.estaciones.map((o, i) => ({...o, i, a: o.s.map(v => new Map(v.map(q => [q[0], {a: q[0], v: q[1], d: q[2], ok: q[3]}]))), t: simple(o.n) === simple(o.c) ? o.n : `${o.c}, ${o.n}`}));
const ULTIMO = DATA.fechas.length - 1, HORAS = Array.from({length: 24}, (_, h) => h);
const DIAS = DATA.fechas.map(f => new Date(f + "T12:00")), FECHA = (k, o = {day: "numeric", month: "long"}) => DIAS[k].toLocaleDateString("es-CL", o);
const PRIMER = Math.min(...E.flatMap(o => o.s[1].map(q => q[0]))), A0 = DIAS[PRIMER].getFullYear(), A1 = DIAS[ULTIMO].getFullYear(), MES = k => FECHA(k, {month: "long"}), TRAMO = `del ${A0 !== A1 ? `${FECHA(PRIMER)} de ${A0}` : MES(PRIMER) !== MES(ULTIMO) ? FECHA(PRIMER) : FECHA(PRIMER, {day: "numeric"})} al ${FECHA(ULTIMO)} de ${A1}`, MESES = `${MES(PRIMER)}${A0 !== A1 ? ` de ${A0}` : ""}${MES(PRIMER) !== MES(ULTIMO) ? ` a ${MES(ULTIMO)}` : ""} de ${A1}`;
const LA = h => `${h === 1 ? "la" : "las"} ${h} ${h === 0 || h > 12 ? "horas" : h < 6 ? "de la madrugada" : h < 12 ? "de la mañana" : "del día"}`;
MEDIDAS.forEach(M => {M.cols = M.mes ? HORAS : DIAS.map((_, i) => i).filter(k => E.some(o => o.a[M.c].has(k)))});

// ---------- Estado ----------
let med = 0, zona = 0, est = null, col = 3, map = null, listo = false, sobre = null, marcha = 0;
const M_ = () => MEDIDAS[med], enZona = o => !zona || ZONAS[zona][1].includes(o.r);
const dato = (o, k = col, M = M_()) => {if (M.mes) return o.m && o.m[k] !== null ? {v: o.m[k], ok: 1} : null; return o.a[M.c].get(k) || null};
const tiene = (o, M = M_()) => M.mes ? !!o.m : o.s[M.c].length > 0, lista = () => E.filter(o => enZona(o) && tiene(o));
const color = (v, M = M_()) => {const k = M.lim.findIndex(l => v <= l); return ESCALA[k < 0 ? ESCALA.length - 1 : k]};
const cifra = (v, M = M_()) => `${D(v, M.dec && v < 100 ? 1 : 0)} ${M.u}`, rotulo = k => M_().mes ? `${k}:00` : FECHA(k);

// ---------- Mapa ----------
function armar(geo, capa, donde) {
  if (donde === "terreno") return;
  geo("vacias", fc([])); capa("vacias", "circle", "vacias", {"circle-radius": [...Z, 3, 2, 9, 4], "circle-color": "rgba(255,255,255,.55)", "circle-stroke-color": "#6E8595", "circle-stroke-width": .8});
  geo("pts", fc([])); capa("pts", "circle", "pts", {"circle-radius": [...Z, 3, 4, 6, 6, 9, 9, 12, 13], "circle-color": ["get", "k"], "circle-stroke-color": "#fff", "circle-stroke-width": 1.2, "circle-opacity": ["get", "a"], "circle-stroke-opacity": ["get", "a"]}, {"circle-sort-key": ["get", "o"]});
  geo("eleg", fc([])); capa("eleg", "circle", "eleg", {"circle-radius": [...Z, 3, 9, 9, 13, 12, 17], "circle-color": "rgba(0,0,0,0)", "circle-stroke-color": "#0B1A2E", "circle-stroke-width": 2.6});
  capa("pts-n", "symbol", "pts", halo, texto(13, {"text-field": ["get", "n"], "text-variable-anchor": ["left", "right", "top", "bottom"], "text-radial-offset": .95, "symbol-sort-key": ["-", 0, ["get", "o"]]}), {minzoom: 9});
}
function pintar() {
  if (!listo) return; const v = E.filter(o => tiene(o));
  map.getSource("pts").setData(fc(v.filter(o => dato(o)).map(o => {const q = dato(o); return punto([o.x, o.y], {i: o.i, k: color(q.v), o: q.v, a: enZona(o) ? 1 : .25, n: o.n})})));
  map.getSource("vacias").setData(fc(v.filter(o => !dato(o)).map(o => punto([o.x, o.y], {i: o.i})))); resaltar();
}
const resaltar = () => {if (listo) map.getSource("eleg").setData(fc([...new Set([est, sobre])].filter(Boolean).map(o => punto([o.x, o.y], {}))))};
function encuadrar(ms = 800, arriba = 60) {
  if (!listo || $("mapa").clientHeight < 160 || $("mapa").clientWidth < 160) return; const chico = movil.matches, pad = chico ? 26 : margenMapa(arriba);
  const v = est ? [est] : zona ? lista() : E, h = est ? .09 : zona ? .12 : .8, x = v.map(o => o.x), y = v.map(o => o.y);
  map.fitBounds([[Math.min(...x) - h, Math.min(...y) - h], [Math.max(...x) + h, Math.max(...y) + h]], {padding: pad, duration: quieto.matches ? 0 : ms, maxZoom: 12});
}
function notaDe(o, k = col) {
  const M = M_(), q = dato(o, k), cuando = M.mes ? `A ${LA(k)}, en promedio` : med === 1 ? `Noche del ${FECHA(k)}` : `Día ${FECHA(k)}`;
  return `<b>${o.t}</b>${cuando}, ${q ? cifra(q.v) : "sin datos suficientes"}`;
}
function iniciar() {
  map = nuevoMapa(armar);
  map.on("load", () => {listo = true; map.moveLayer("ciudades"); pintar(); encuadrar(0); dibujar(); document.body.dataset.listo = "1"});
  const cerca = p => {const f = map.queryRenderedFeatures([[p.x - 7, p.y - 7], [p.x + 7, p.y + 7]], {layers: ["pts", "vacias"]}); return f.length ? E[f[0].properties.i] : null};
  map.on("mousemove", e => {if (movil.matches) return; const q = cerca(e.point); map.getCanvas().style.cursor = q ? "pointer" : ""; if (q !== sobre) {sobre = q; resaltar(); dibujar()} q ? nota(e.point.x, e.point.y, notaDe(q)) : ocultar()});
  map.on("mouseout", () => {sobre = null; resaltar(); dibujar(); ocultar()}); map.on("move", () => {if (est || sobre) dibujar()});
  map.on("click", e => {const q = cerca(e.point); if (q && q !== est) elegir(q)});
}

// ---------- Trama. Cada fila es una estación, de norte a sur, y cada columna un año o un mes ----------
function caja() {
  const W = $("escena").clientWidth, H = $("escena").clientHeight, chico = movil.matches, p = $("portada"), M = M_(), n = lista().length, m = chico ? 0 : $("mapa").clientWidth, f = !chico && !$("ficha").hidden ? $("ficha").offsetWidth : 0;
  const y0 = chico ? $("mapa").offsetHeight + 40 : p.offsetTop + p.offsetHeight + 38, pie = M.mes ? 12 : 62, y1 = H - (chico ? 8 : 66) - pie, h = Math.min(30, (y1 - y0) / Math.max(1, n)), nombres = h >= 11.5;
  const x0 = m + (nombres ? chico ? 128 : f ? 190 : 230 : chico ? 92 : 142), x1 = W - (f ? f + 22 : chico ? 10 : 28);
  return {W, H, x0, x1, y0, y1: y0 + h * n, m, h, w: (x1 - x0) / M.cols.length, n, nombres, chico, f, pie};
}
let pedido = 0;
const dibujar = () => {if (!pedido) pedido = requestAnimationFrame(() => {pedido = 0; if (listo) pintarLienzo()})};
const corta = (g, s, w) => {if (g.measureText(s).width <= w) return s; while (s.length > 3 && g.measureText(s + "…").width > w) s = s.slice(0, -1); return s.trimEnd().replace(/,$/, "") + "…"};
function pintarLienzo() {
  const c = caja(), g = lienzo($("lienzo"), c.W, c.H), v = lista(), M = M_(), {x0, x1, y0, y1, w, h, chico} = c, tam = chico ? 12 : 13.5, j = M.cols.indexOf(col);
  const p = $("pista"); if (!chico) {p.style.left = x0 + w / 2 - 60 + "px"; p.style.right = c.W - x1 + w / 2 - 9 + "px"} else p.style.left = p.style.right = "";
  // Columna elegida y encabezado
  const cada = [1, 2, 3, 5, 10].find(q => q * w >= (M.mes ? 30 : 36)) || 10;
  M.cols.forEach((k, i) => {const t = M.mes ? `${k}h` : FECHA(k, {day: "numeric"}), x = x0 + (i + .5) * w, si = i === j, cabe = (k - (M.mes ? 0 : M.cols.at(-1))) % cada === 0 && Math.abs(i - j) * w >= 34; if (!si && cabe) g.letra(t, x, y0 - 9, "center", 400, "#43526A", tam);
    if (si) {g.font = `600 ${tam}px Jost`; const an = g.measureText(t).width + 10, xx = Math.max(x0 + an / 2 - 4, Math.min(x1 - an / 2 + 4, x)); g.fillStyle = "#0B1A2E"; g.fillRect(xx - an / 2, y0 - 24, an, 21); g.letra(t, xx, y0 - 9, "center", 600, "#fff", tam)}});
  // Celdas
  const sep = h > 7 ? 1 : 0, sw = w > 9 ? 1 : 0;
  v.forEach((o, r) => {
    const y = y0 + r * h; g.globalAlpha = 1; g.fillStyle = "#E4EAEF"; g.fillRect(x0, y, x1 - x0, h - sep);
    M.cols.forEach((k, i) => {const q = dato(o, k); if (!q) return; g.fillStyle = color(q.v); g.fillRect(x0 + i * w, y, w - sw + (sw ? 0 : .5), h - sep + (sep ? 0 : .5)); if (!q.ok && h >= 9) {g.fillStyle = "rgba(255,255,255,.8)"; g.fillRect(x0 + (i + .5) * w - 1.5, y + (h - sep) / 2 - 1.5, 3, 3)}});
    if (est && o !== est && o !== sobre) {g.globalAlpha = .45; g.fillStyle = "#F4F7F9"; g.fillRect(x0, y, x1 - x0, h)}
  });
  g.globalAlpha = 1;
  // Regiones o nombres
  const grupos = []; v.forEach((o, r) => {const u = grupos.at(-1); if (u && u.r === o.r) u.b = r + 1; else grupos.push({r: o.r, a: r, b: r + 1})});
  grupos.slice(1).forEach(q => {g.fillStyle = "#F4F7F9"; g.fillRect(x0 - 8, y0 + q.a * h - 1, x1 - x0 + 8, c.nombres ? 2.5 : 1.6)});
  if (c.nombres) {g.font = `400 ${Math.min(14.5, h + .8)}px Jost`; const tn = Math.min(chico ? 12.5 : 14.5, h + .8); v.forEach((o, r) => {const si = o === est || o === sobre; g.font = `${si ? 500 : 400} ${tn}px Jost`; g.letra(corta(g, o.t, x0 - c.m - (chico ? 12 : 24)), x0 - 9, y0 + (r + .5) * h + tn * .34, "right", si ? 500 : 400, si ? "#13233A" : "#43526A", tn)})}
  else {
    const alto = chico ? 13.5 : 15.5, q = grupos.map(u => ({...u, y: y0 + (u.a + u.b) / 2 * h})); q.forEach((u, i) => {if (i) u.y = Math.max(u.y, q[i - 1].y + alto)}); const tope = y1 - 2; for (let i = q.length - 1; i >= 0; i--) {const l = i === q.length - 1 ? tope : q[i + 1].y - alto; if (q[i].y > l) q[i].y = l}
    q.forEach(u => {const a = y0 + u.a * h + 1, b = y0 + u.b * h - 1, act = [est, sobre].some(o => o && o.r === u.r); g.raya(x0 - 5, a, x0 - 5, Math.max(b, a + 1.5), "#6E8595", 2); g.raya(x0 - 6, (a + b) / 2, x0 - 15, u.y, "#9FAEBD"); g.font = `400 ${tam}px Jost`; g.letra(corta(g, chico && u.r === "Arica y Parinacota" ? "Arica" : u.r, x0 - c.m - 22), x0 - 18, u.y + 4.5, "right", act ? 500 : 400, act ? "#13233A" : "#43526A", tam)});
  }
  // Fila elegida, unida a su lugar en el mapa
  for (const o of new Set([est, sobre])) {
    const r = v.indexOf(o); if (!o || r < 0) continue; const y = y0 + r * h; g.strokeStyle = "#0B1A2E"; g.lineWidth = 2; g.strokeRect(x0 - 1, y - 1.5, x1 - x0 + 2, Math.max(h, 3) + 2);
    if (!chico) {const q = map.project([o.x, o.y]); if (q.x > 0 && q.x < c.m && q.y > 0 && q.y < c.H) {let fin = x0 - 6; if (c.nombres) {g.font = `500 ${Math.min(chico ? 12.5 : 14.5, h + .8)}px Jost`; fin = x0 - 15 - g.measureText(corta(g, o.t, x0 - c.m - 24)).width} g.beginPath(); g.moveTo(q.x + 13, q.y); g.lineTo(c.m - 14, q.y); g.lineTo(Math.min(fin, c.m + 4), y + h / 2); g.lineTo(fin, y + h / 2); g.strokeStyle = "rgba(11,26,46,.75)"; g.lineWidth = 1.3; g.stroke()}}
  }
  // Cuántas estaciones miden y cuántas pasan el valor de la norma
  if (!M.mes) {
    const n = M.cols.map(k => {const q = v.map(o => dato(o, k)).filter(Boolean); return [q.length, q.filter(z => z.v > M.norma).length]}), top = Math.max(...n.map(q => q[0])), a = 40, yb = y1 + 10 + a;
    n.forEach(([t, s], i) => {const x = x0 + i * w; g.fillStyle = "#C3CDD7"; g.fillRect(x, yb - t / top * a, w - 1, t / top * a); g.fillStyle = "#C2502B"; g.fillRect(x, yb - s / top * a, w - 1, s / top * a)});
    if (!chico) {g.letra("Estaciones que miden", x0 - 9, y1 + 28, "right", 400, "#43526A", 13); g.letra(`Sobre ${M.norma} ${M.u}`, x0 - 9, y1 + 46, "right", 400, "#B0451F", 13)} else {g.letra("Miden", x0 - 9, y1 + 28, "right", 400, "#43526A", 12); g.letra(`Sobre ${M.norma}`, x0 - 9, y1 + 46, "right", 400, "#B0451F", 12)}
  }
  if (j >= 0) {g.strokeStyle = "#0B1A2E"; g.lineWidth = 2; g.strokeRect(x0 + j * w - 1.5, y0 - 4, w + 2, y1 - y0 + 5 + (c.pie > 20 ? c.pie - 11 : 2))}
}
function donde(ev) {const r = $("escena").getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, c = caja(), M = M_(); if (!listo || x < c.m || x > c.x1 || y < c.y0 - 26 || y > c.y1 + c.pie) return null; const i = Math.floor((x - c.x0) / c.w), k = i >= 0 && i < M.cols.length ? M.cols[i] : null, f = Math.floor((y - c.y0) / c.h); return {x, y, k, o: y >= c.y0 && f < c.n ? lista()[f] : null}}
$("toque").addEventListener("pointermove", ev => {
  if (ev.pointerType === "touch") return; const q = donde(ev), o = q?.o ?? null; $("toque").style.cursor = q ? "pointer" : ""; if (o !== sobre) {sobre = o; resaltar(); dibujar()}
  if (o) nota(q.x, q.y, notaDe(o, q.k ?? col)); else if (q && q.k !== null && !M_().mes) {const v = lista().map(e => dato(e, q.k)).filter(Boolean); nota(q.x, q.y, `<b>${FECHA(q.k)}</b>${v.filter(z => z.v > M_().norma).length} de ${v.length} estaciones sobre ${M_().norma} ${M_().u}`)} else ocultar();
});
$("toque").addEventListener("pointerleave", () => {sobre = null; resaltar(); dibujar(); ocultar()});
$("toque").addEventListener("click", ev => {const q = donde(ev); if (!q) return; parar(); if (q.k !== null) col = q.k; if (q.o && q.o !== est) elegir(q.o); else refrescar()});

// ---------- Textos ----------
const el = o => o.t.replace(/^(.+), (.+)$/, "$1 ($2)");
function textos() {ponerTextos(); vestir()}
function ponerTextos() {
  ponerRiesgo(MEDIDAS[med].k);
  const M = M_(), v = lista(), q = v.map(o => ({o, ...dato(o)})).filter(z => z.v !== undefined).sort((a, b) => b.v - a.v), lugar = zona ? `, ${ZONAS[zona][0]}` : "";
  $("titulo").textContent = M.n + lugar; let s = "";
  const uno = q.length === 1, alta = q.length ? uno ? `${el(q[0].o)} marca ${cifra(q[0].v)}.` : `La más ruidosa es ${el(q[0].o)}, con ${cifra(q[0].v)}, y la más tranquila ${el(q.at(-1).o)}, con ${cifra(q.at(-1).v)}.` : "No hay datos suficientes.";
  if (M.mes) {
    const mad = v.filter(o => {const k = o.m.indexOf(Math.min(...o.m)); return k >= 2 && k <= 4}).length;
    s = `A ${LA(col)}. ${alta} ${mad === v.length ? uno ? "Su hora más tranquila está" : `En las ${mad} la hora más tranquila está` : `En ${mad} de ${v.length} la hora más tranquila está`} entre las 2 y las 5 de la madrugada. Promedio ${TRAMO}.`;
  } else if (med === 1) {
    const k = v.filter(o => o.p[0] > M.norma).length;
    s = `La noche del ${FECHA(col)}. ${alta} En el promedio de ${N(M.cols.length)} noches, ${k === v.length ? uno ? "también pasa" : `las ${k} pasan` : `${k} de ${v.length} pasan`} de 45 dBA, lo que recomienda la OMS para el tránsito.`;
  } else {
    const c = v.filter(o => o.z), dif = c.map(o => Math.abs(o.p[1] - o.z[0]));
    s = `El día ${FECHA(col)}. ${alta}${c.length > 1 ? ` En las ${c.length} que tienen dato de marzo de 2024, el promedio de ahora se aleja ${D(Math.max(...dif))} decibeles o menos.` : ""} Chile todavía no tiene una norma para el ruido de la calle.`;
  }
  $("lectura").textContent = s;
  const L = M.lim, et = L.map((l, i) => i ? `${L[i - 1]} a ${l}` : `Hasta ${l}`).concat(`Más de ${L.at(-1)}`);
  $("leyenda").innerHTML = `<b>${M.mes ? "Promedio de la hora" : med === 1 ? "De 23 a 7 horas" : "De 7 a 23 horas"}, ${M.u}</b><div class="puntos">${et.map((t, i) => `<span><i style="background:${ESCALA[i]}"></i>${t}${med < 2 && L[i] === 45 ? "<em>, guía de la OMS de noche</em>" : ""}</span>`).reverse().join("")}</div>`;
  document.querySelectorAll(".modos button").forEach((b, i) => b.setAttribute("aria-pressed", i === med)); $("zona").value = zona;
  $("est").innerHTML = `<option value="">Elegir</option>` + v.map(o => `<option value="${o.i}">${o.t}</option>`).join(""); $("est").value = est && v.includes(est) ? est.i : "";
  const r = $("anio"); r.min = 0; r.max = M.cols.length - 1; r.value = M.cols.indexOf(col); r.setAttribute("aria-valuetext", rotulo(col)); $("anio-n").textContent = M.mes ? `${col}:00` : FECHA(col, {day: "numeric", month: "short"}); $("andar").setAttribute("aria-label", marcha ? "Detener" : M.mes ? "Recorrer las horas" : "Recorrer los días"); $("andar").innerHTML = marcha ? '<svg width="14" height="14"><path d="M1 0h4v14H1zM9 0h4v14H9z" fill="currentColor"/></svg>' : '<svg width="14" height="14"><path d="M2 0l12 7-12 7z" fill="currentColor"/></svg>';
}
function guardar() {const p = new URLSearchParams(), M = M_(); if (med) p.set("medida", M.k); if (zona) p.set("zona", zona); if (M.mes ? col !== 3 : col !== M.cols.at(-1)) p.set(M.mes ? "hora" : "fecha", M.mes ? col : DATA.fechas[col]); if (est) p.set("estacion", est.id); vistaEnlace(p)}
function refrescar(ms) {if (ms !== undefined) ocultar(); textos(); ficha(); pintar(); if (ms !== undefined) encuadrar(ms); dibujar(); guardar()}
const elegir = o => {est = o; if (!enZona(o)) zona = 0; $("ficha").scrollTop = 0; refrescar(900)};
const cerrarFicha = () => {est = null; refrescar(900)};
function parar() {if (marcha) {clearInterval(marcha); marcha = 0; textos()}}
function andar() {if (marcha) return parar(); const c = M_().cols; if (col === c.at(-1)) col = c[0]; marcha = setInterval(() => {const i = M_().cols.indexOf(col) + 1; if (i >= M_().cols.length) return parar(); col = M_().cols[i]; refrescar()}, 650); refrescar()}
function ponerMedida(m) {parar(); const antes = M_().mes; med = m; if (M_().mes) col = antes ? col : 3; else col = antes || !M_().cols.includes(col) ? M_().cols.at(-1) : col; if (est && !tiene(est)) {est = null; return refrescar(700)} refrescar()}

// ---------- Ficha ----------
function grafH(o) {
  const W = 350, H = 176, b0 = 35, b1 = 80, Y = q => 150 - (q - b0) / (b1 - b0) * 138, w = 306 / 24, X = i => 40 + i * w; let s = "";
  s += `<rect x="40" y="12" width="${7 * w}" height="138" fill="#E4E8F0"/><rect x="${40 + 23 * w}" y="12" width="${w}" height="138" fill="#E4E8F0"/>`;
  for (let q = 40; q <= b1; q += 10) s += `<line x1="40" x2="346" y1="${Y(q)}" y2="${Y(q)}" stroke="#D5DBE2"/><text x="34" y="${Y(q) + 4}" text-anchor="end">${q}</text>`;
  s += o.m.map((q, i) => `<rect x="${(X(i) + .8).toFixed(1)}" y="${Y(q).toFixed(1)}" width="${(w - 1.6).toFixed(1)}" height="${(150 - Y(q)).toFixed(1)}" fill="${color(q, MEDIDAS[0])}"${M_().mes && i === col ? ' stroke="#0B1A2E" stroke-width="2"' : ""}/>${i % 6 ? "" : `<text x="${X(i) + w / 2}" y="169" text-anchor="middle">${i}:00</text>`}`).join("");
  s += `<line x1="40" x2="346" y1="${Y(45)}" y2="${Y(45)}" stroke="#0B1A2E" stroke-dasharray="4 4"/>`;
  return `<svg class="serie" viewBox="0 0 ${W} ${H}" role="img" aria-label="Ruido promedio de cada hora">${s}</svg>`;
}
function ficha() {
  const f = $("ficha"), o = est; f.hidden = !o; $("app").classList.toggle("con-ficha", !!o); if (!o) return; const arriba = f.scrollTop, n = o.s[0], max = n.reduce((a, b) => b[1] > a[1] ? b : a), min = o.m.indexOf(Math.min(...o.m)), alt = o.m.indexOf(Math.max(...o.m));
  f.innerHTML = `<button class="cerrar">Cerrar</button><h2>${o.n}</h2><p class="sub">${o.c === o.n ? "" : o.c + ", "}${o.c === o.n ? "Región" : "región"} ${{Metropolitana: "Metropolitana", "Biobío": "del Biobío"}[o.r] || "de " + o.r}</p>
    <h3>Cómo suena en un día</h3>${grafH(o)}<p class="fuentes">Promedio de cada hora, en dBA, ${TRAMO}. Lo sombreado es la noche y la línea cortada son los 45 que recomienda la OMS para la noche.</p>
    <dl class="datos"><dt>Noche, de 23 a 7 horas</dt><dd>${cifra(o.p[0])}</dd><dt>Día, de 7 a 23 horas</dt><dd>${cifra(o.p[1])}</dd><dt>Hora más tranquila</dt><dd>${min}:00, ${N(o.m[min])}</dd><dt>Hora más ruidosa</dt><dd>${alt}:00, ${N(o.m[alt])}</dd><dt>Noche más ruidosa, ${FECHA(max[0])}</dt><dd>${cifra(max[1])}</dd><dt>Noches sobre 45</dt><dd>${n.filter(q => q[1] > 45).length} de ${n.length}</dd></dl>
    ${o.z ? `<h3>Marzo de 2024</h3><p>El Ministerio informó ${o.z[1]} dBA de noche y ${o.z[0]} de día.</p>` : ""}`; f.scrollTop = arriba;
}
function tabla() {$("tabla-e").tBodies[0].innerHTML = E.map(o => `<tr data-e="${o.i}"><td><button>${o.t}</button></td><td class="izq">${o.r}</td><td>${D(o.p[0])}</td><td>${o.s[0].filter(q => q[1] > 45).length} de ${o.s[0].length}</td><td>${D(o.p[1])}</td><td>${o.m.indexOf(Math.min(...o.m))}:00</td><td>${o.z ? o.z[1] : ""}</td><td>${o.z ? o.z[0] : ""}</td></tr>`).join("")}

// ---------- Arranque ----------
document.querySelector(".modos").innerHTML = MEDIDAS.map((M, i) => `<button data-modo="${i}">${M.b}</button>`).join("");
$("zona").innerHTML = ZONAS.map((z, i) => `<option value="${i}">${z[0]}</option>`).join(""); $("docs").innerHTML = FUENTES.map(f => `<li><a href="${f[1]}">${f[0]}</a></li>`).join("");
{const c = {total: E.length, horas: DATA.horas, noches: MEDIDAS[1].cols.length, dias: MEDIDAS[2].cols.length, tramo: TRAMO, meses: MESES[0].toUpperCase() + MESES.slice(1), viejas: E.filter(o => o.z).length, corte: new Date(DATA.corte).toLocaleDateString("es-CL", {day: "numeric", month: "long", year: "numeric"})}; document.querySelectorAll("[data-c]").forEach(e => {const v = c[e.dataset.c]; e.textContent = typeof v === "number" ? N(v) : v})}
document.addEventListener("click", ev => {
  const fila = ev.target.closest("tr[data-e]"); if (fila) {$("v-estaciones").close(); const o = E[+fila.dataset.e]; return elegir(o)}
  const b = ev.target.closest("button"); if (!b) return;
  if (b.dataset.modo) ponerMedida(+b.dataset.modo);
  else if (b.dataset.vista) {parar(); tabla(); $("v-" + b.dataset.vista).showModal()}
  else if (b.classList.contains("cerrar")) {const d = b.closest("dialog"); d ? d.close() : cerrarFicha()}
  else if (b.id === "andar") andar();
  else if (b.id === "mas" || b.id === "menos") map?.[b.id === "mas" ? "zoomIn" : "zoomOut"]();
  else if (b.id === "todo") {est = null; zona = 0; refrescar(900)}
  else if (b.id === "lamina" && listo) {parar(); const c = caja(); const hacer = () => hacerLamina(c.chico ? 0 : Math.max(0, c.y0 - 34), c.f ? c.x1 + 20 : c.W, "Datos de la Red de Monitoreo de Ruido Ambiental, Ministerio del Medio Ambiente. Relieve GEBCO 2024. Nadir, Camilo López Barra.", `nadir-ruido-${M_().k}-${simple(rotulo(col))}${est ? "-" + simple(est.t) : zona ? "-" + simple(ZONAS[zona][0]) : ""}.png`); if (c.chico) hacer(); else {encuadrar(0, c.y0 + 10); map.once("idle", () => {hacer(); map.once("idle", () => encuadrar(0))})}}
  else if (b.id === "csv-a") csv([["estacion", "comuna", "region", "latitud", "longitud", "fecha", "noche_dba", "dia_dba"], ...E.flatMap(o => DATA.fechas.map((f, k) => [o.n, o.c, o.r, o.y, o.x, f, o.a[0].get(k)?.v ?? "", o.a[1].get(k)?.v ?? ""]))], "nadir-ruido-diario.csv");
  else if (b.id === "csv-m") csv([["estacion", "comuna", ...HORAS.map(h => `hora_${h}`)], ...E.map(o => [o.n, o.c, ...o.m])], "nadir-ruido-por-hora.csv");
});
$("anio").addEventListener("input", ev => {parar(); col = M_().cols[+ev.target.value]; refrescar()});
$("zona").addEventListener("change", ev => {zona = +ev.target.value; est = null; refrescar(900)}); $("est").addEventListener("change", ev => ev.target.value === "" ? cerrarFicha() : elegir(E[+ev.target.value]));
addEventListener("keydown", ev => {if (ev.key === "Escape" && est && !document.querySelector("dialog[open]")) cerrarFicha()});
const leerEnlace = () => {const p = new URLSearchParams(location.hash.slice(1)); med = Math.max(0, MEDIDAS.findIndex(M => M.k === p.get("medida"))); zona = ZONAS[+p.get("zona")] ? +p.get("zona") : 0; const k = M_().mes ? +(p.get("hora") ?? 3) : DATA.fechas.indexOf(p.get("fecha")); col = M_().cols.includes(k) ? k : M_().mes ? 3 : M_().cols.at(-1); est = E.find(o => o.id === p.get("estacion")) || null; if (est && !tiene(est)) est = null; if (est && !enZona(est)) zona = 0};
leerEnlace(); textos(); ficha();
new ResizeObserver(() => {if (!listo) return; map.resize(); encuadrar(0); dibujar()}).observe($("escena"));
addEventListener("hashchange", () => {parar(); leerEnlace(); refrescar(0)});
conFuente(() => {try {iniciar()} catch (e) {sinMapa()}});
