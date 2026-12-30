"use strict";
// ---------- Datos ----------
const E = DATA.estaciones.map((o, i) => ({...o, i, a: o.s.map(v => new Map(v.map(q => [q[0], {a: q[0], v: q[1], d: q[2], ok: q[3]}]))), t: simple(o.n) === simple(o.c) || o.n.startsWith(o.c) ? o.n : `${o.c}, ${o.n}`}));
const ULTIMO = Math.max(...E.flatMap(o => o.s.flatMap(v => v.map(q => q[0])))), CORTE = new Date(DATA.corte + "T12:00").toLocaleDateString("es-CL", {day: "numeric", month: "long"});
MEDIDAS.forEach(M => {const v = E.flatMap(o => o.s[M.c].map(q => q[0])); M.cols = M.mes ? MESES.map((_, i) => i) : Array.from({length: ULTIMO - Math.min(...v) + 1}, (_, i) => Math.min(...v) + i)});

// ---------- Estado ----------
let med = 0, zona = 0, est = null, col = ULTIMO, map = null, listo = false, sobre = null, marcha = 0;
const M_ = () => MEDIDAS[med], enZona = o => !zona || ZONAS[zona][1].includes(o.r);
const dato = (o, k = col, M = M_()) => {if (M.mes) return o.m && o.m[k] !== null ? {v: o.m[k], ok: 1} : null; return o.a[M.c].get(k) || null};
const pasa = (v, M = M_()) => M.igual ? v >= M.norma : v > M.norma, DEL = {0: "Promedio", 1: "Promedio", 2: "Promedio", 3: "Valor"};
const tiene = (o, M = M_()) => M.mes ? !!o.m : o.s[M.c].length > 0, lista = () => E.filter(o => enZona(o) && tiene(o));
const color = (v, M = M_()) => {const k = M.lim.findIndex(l => v <= l); return ESCALA[k < 0 ? ESCALA.length - 1 : k]};
const cifra = (v, M = M_()) => `${D(v, M.dec && v < 100 ? 1 : 0)} ${M.u}`, rotulo = k => M_().mes ? MESES[k] : String(k);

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
  const M = M_(), q = dato(o, k), cuando = M.mes ? `Promedio de ${MESES[k]}, 2023 a 2025` : `${DEL[M.c]} de ${k}`;
  return `<b>${o.t}</b>${q ? `${cuando}, ${cifra(q.v)}${!M.mes && q.d ? `. ${q.d} ${q.d === 1 ? "día" : "días"} ${M.igual ? "desde" : "sobre"} ${M.dia}` : ""}${q.ok ? "" : ". Sin validar"}` : `${M.mes ? cuando : k}, sin datos suficientes`}`;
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
  M.cols.forEach((k, i) => {const t = M.mes ? MESES[k].slice(0, 3) : k, x = x0 + (i + .5) * w, si = i === j, cabe = (M.mes || (k - ULTIMO) % cada === 0) && Math.abs(i - j) * w >= 44; if (!si && (cabe || M.mes && w >= 28)) g.letra(t, x, y0 - 9, "center", 400, "#43526A", tam);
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
    const n = M.cols.map(k => {const q = v.map(o => dato(o, k)).filter(Boolean); return [q.length, q.filter(z => pasa(z.v)).length]}), top = Math.max(...n.map(q => q[0])), a = 40, yb = y1 + 10 + a;
    n.forEach(([t, s], i) => {const x = x0 + i * w; g.fillStyle = "#C3CDD7"; g.fillRect(x, yb - t / top * a, w - 1, t / top * a); g.fillStyle = "#C2502B"; g.fillRect(x, yb - s / top * a, w - 1, s / top * a)});
    if (!chico) {g.letra("Estaciones que miden", x0 - 9, y1 + 28, "right", 400, "#43526A", 13); g.letra(`Sobre ${M.norma} ${M.u}`, x0 - 9, y1 + 46, "right", 400, "#B0451F", 13)} else {g.letra("Miden", x0 - 9, y1 + 28, "right", 400, "#43526A", 12); g.letra(`Sobre ${M.norma}`, x0 - 9, y1 + 46, "right", 400, "#B0451F", 12)}
  }
  if (j >= 0) {g.strokeStyle = "#0B1A2E"; g.lineWidth = 2; g.strokeRect(x0 + j * w - 1.5, y0 - 4, w + 2, y1 - y0 + 5 + (c.pie > 20 ? c.pie - 11 : 2))}
}
function donde(ev) {const r = $("escena").getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, c = caja(), M = M_(); if (!listo || x < c.m || x > c.x1 || y < c.y0 - 26 || y > c.y1 + c.pie) return null; const i = Math.floor((x - c.x0) / c.w), k = i >= 0 && i < M.cols.length ? M.cols[i] : null, f = Math.floor((y - c.y0) / c.h); return {x, y, k, o: y >= c.y0 && f < c.n ? lista()[f] : null}}
$("toque").addEventListener("pointermove", ev => {
  if (ev.pointerType === "touch") return; const q = donde(ev), o = q?.o ?? null; $("toque").style.cursor = q ? "pointer" : ""; if (o !== sobre) {sobre = o; resaltar(); dibujar()}
  if (o) nota(q.x, q.y, notaDe(o, q.k ?? col)); else if (q && q.k !== null && !M_().mes) {const v = lista().map(e => dato(e, q.k)).filter(Boolean); nota(q.x, q.y, `<b>${q.k}</b>${v.filter(z => pasa(z.v)).length} de ${v.length} estaciones sobre ${M_().norma} ${M_().u}`)} else ocultar();
});
$("toque").addEventListener("pointerleave", () => {sobre = null; resaltar(); dibujar(); ocultar()});
$("toque").addEventListener("click", ev => {const q = donde(ev); if (!q) return; parar(); if (q.k !== null) col = q.k; if (q.o && q.o !== est) elegir(q.o); else refrescar()});

// ---------- Textos ----------
const el = o => o.t.replace(/^(.+), (.+)$/, "$1 ($2)");
function textos() {ponerTextos(); vestir()}
function ponerTextos() {
  ponerRiesgo(MEDIDAS[med].k);
  const M = M_(), v = lista(), q = v.map(o => ({o, ...dato(o)})).filter(z => z.v !== undefined).sort((a, b) => b.v - a.v), lugar = zona ? `, ${ZONAS[zona][0].replace(/^De/, "de")}` : "", cab = M.mes ? "" : col === ULTIMO ? `En ${col}, hasta el ${CORTE},` : `En ${col}`;
  $("titulo").textContent = M.n + lugar; let s = QUE[med] + " ";
  if (M.mes) {
    const inv = v.filter(o => {const t = o.m.map(z => z ?? -1), k = t.indexOf(Math.max(...t)); return k >= 4 && k <= 7}).length;
    s = `Promedio de MP2,5 en cada mes, de 2023 a 2025. En ${inv === v.length ? `las ${inv}` : `${inv} de ${v.length}`} estaciones el mes más cargado está entre mayo y agosto. En ${MESES[col]} la más alta es ${el(q[0].o)}, con ${cifra(q[0].v)}.`;
    const f = v.filter(o => INCENDIOS.includes(o.r) && o.f?.["2023"] && o.f?.["2025"]); if (f.length > 3) s += ` Febrero de 2023 tuvo grandes incendios forestales. En ${f.length} estaciones del Maule a La Araucanía la mediana de ese mes fue ${N(mediana(f.map(o => o.f["2023"])))}, y la de febrero de 2025, ${N(mediana(f.map(o => o.f["2025"])))}.`;
  } else if (!q.length) s += `${cab} no hay estaciones con datos suficientes en esta zona.`;
  else {
    const k = q.filter(z => pasa(z.v)).length;
    if (med === 4) {
      s += `${cab.replace(/,?$/, ",")} ${q.length === 1 ? `la única estación con datos ${k ? "llegó" : "no llegó"}` : `${k === q.length ? `las ${k}` : `${k ? N(k) : "ninguna"} de ${q.length}`} estaciones ${k > 1 ? "llegaron" : "llegó"}`} a ${M.norma} ${M.u}, el valor de la norma chilena. La más alta fue ${el(q[0].o)}, con ${cifra(q[0].v)}.`;
      const t = v.flatMap(o => [...o.a[3].values()].map(z => ({o, ...z}))).sort((a, b) => b.v - a.v)[0], u = [...t.o.a[3].values()].at(-1); if (!zona) s += ` El valor más alto de toda la serie es de ${el(t.o)} en ${t.a}, ${cifra(t.v)}. En ${u.a}, su último año completo, tuvo ${cifra(u.v)}.`;
    } else s += `${cab.replace(/,?$/, ",")} ${k && k === q.length && k > 1 ? "las" : k ? N(k) : q.length > 1 ? "ninguna" : "no"} ${q.length > 1 ? `${k === q.length ? "" : "de "}${q.length} estaciones con datos ${k > 1 ? "promediaron" : "promedió"}` : k ? "estación, la única con datos, promedió" : "promedió la única estación con datos"} más de ${M.norma} ${M.u}, el valor anual de la norma chilena. La más alta fue ${el(q[0].o)}, con ${cifra(q[0].v)}.`;
    if (med === 0) {const b = q.filter(z => z.v <= M.oms).length; if (q.length > 1) s += b ? ` Hubo ${N(b)} con ${M.oms} o menos, lo que recomienda la OMS.` : ` Ninguna tuvo ${M.oms} o menos, lo que recomienda la OMS.`}
    if (med === 3 && !zona) {const t = v.flatMap(o => [...o.a[2].values()].map(z => ({o, ...z}))).sort((a, b) => b.v - a.v)[0]; s += ` El promedio más alto de toda la serie es de ${t.a}, ${cifra(t.v)} en ${el(t.o)}.`}
    if (med === 0 && !zona && col === ULTIMO) {const a = [2014, 2015, 2016], b = [ULTIMO - 2, ULTIMO - 1, ULTIMO], pr = (o, y) => y.reduce((t, z) => t + o.a[0].get(z).v, 0) / y.length, f = v.filter(o => [...a, ...b].every(y => o.a[0].has(y))); s += ` En las ${f.length} con datos en los dos períodos, la mediana pasó de ${D(mediana(f.map(o => pr(o, a))))} en 2014 a 2016 a ${D(mediana(f.map(o => pr(o, b))))} en ${b[0]} a ${b[2]}.`}
  }
  $("lectura").textContent = s;
  const L = M.lim, et = L.map((l, i) => i ? `${L[i - 1]} a ${l}` : `Hasta ${l}`).concat(`Más de ${L.at(-1)}`);
  $("leyenda").innerHTML = `<b>${DEL[M.c]} ${M.mes ? "del mes" : "del año"}, ${M.u}</b><div class="puntos">${et.map((t, i) => `<span><i style="background:${ESCALA[i]}"></i>${t}${M.norma && L[i] === M.norma ? `<em>, norma chilena</em>` : M.oms && L[i] === M.oms ? `<em>, guía de la OMS</em>` : ""}</span>`).reverse().join("")}</div>`;
  document.querySelectorAll(".modos button").forEach((b, i) => b.setAttribute("aria-pressed", i === med)); {const c = document.querySelector(".modos"), b = c.children[med]; if (c.scrollWidth > c.clientWidth) c.scrollLeft = b.offsetLeft - c.offsetLeft - (c.clientWidth - b.offsetWidth) / 2} $("zona").value = zona;
  $("est").innerHTML = `<option value="">Elegir</option>` + v.map(o => `<option value="${o.i}">${o.t}</option>`).join(""); $("est").value = est && v.includes(est) ? est.i : "";
  const r = $("anio"); r.min = 0; r.max = M.cols.length - 1; r.value = M.cols.indexOf(col); r.setAttribute("aria-valuetext", rotulo(col)); $("anio-n").textContent = M.mes ? MESES[col][0].toUpperCase() + MESES[col].slice(1) : col; $("andar").setAttribute("aria-label", marcha ? "Detener" : M.mes ? "Recorrer los meses" : "Recorrer los años"); $("andar").innerHTML = marcha ? '<svg width="14" height="14"><path d="M1 0h4v14H1zM9 0h4v14H9z" fill="currentColor"/></svg>' : '<svg width="14" height="14"><path d="M2 0l12 7-12 7z" fill="currentColor"/></svg>';
}
function guardar() {const p = new URLSearchParams(), M = M_(); if (med) p.set("medida", M.k); if (zona) p.set("zona", zona); if (M.mes ? col !== 6 : col !== ULTIMO) p.set(M.mes ? "mes" : "anio", M.mes ? col + 1 : col); if (est) p.set("estacion", est.id); vistaEnlace(p)}
function refrescar(ms) {if (ms !== undefined) ocultar(); textos(); ficha(); pintar(); if (ms !== undefined) encuadrar(ms); dibujar(); guardar()}
const elegir = o => {est = o; if (!enZona(o)) zona = 0; $("ficha").scrollTop = 0; refrescar(900)};
const cerrarFicha = () => {est = null; refrescar(900)};
function parar() {if (marcha) {clearInterval(marcha); marcha = 0; textos()}}
function andar() {if (marcha) return parar(); const c = M_().cols; if (col === c.at(-1)) col = c[0]; marcha = setInterval(() => {const i = M_().cols.indexOf(col) + 1; if (i >= M_().cols.length) return parar(); col = M_().cols[i]; refrescar()}, 650); refrescar()}
function ponerMedida(m) {parar(); const antes = M_().mes; med = m; if (M_().mes) col = antes ? col : 6; else col = antes || !M_().cols.includes(col) ? ULTIMO : col; if (est && !tiene(est)) {est = null; return refrescar(700)} refrescar()}

// ---------- Ficha ----------
function grafA(o, M) {
  const v = [...o.a[M.c].values()], W = 350, H = 176, a0 = Math.min(v[0].a, ULTIMO - 7), n = ULTIMO - a0 + 1, w = (W - 44) / n, top = Math.max(M.norma * 1.15, ...v.map(q => q.v)) * 1.05, Y = q => 150 - q / top * 138, X = a => 40 + (a - a0) * w, paso = [5, 10, 20, 50, 100, 200, 400].find(p => top / p <= 5), cada = [1, 2, 3, 5, 10].find(q => q * w >= 34);
  let s = ""; for (let q = 0; q <= top; q += paso) s += `<line x1="40" x2="${W - 4}" y1="${Y(q)}" y2="${Y(q)}" stroke="#E1E6EB"/><text x="34" y="${Y(q) + 4}" text-anchor="end">${q}</text>`;
  s += v.map(q => `<rect x="${(X(q.a) + .6).toFixed(1)}" y="${Y(q.v).toFixed(1)}" width="${(w - 1.2).toFixed(1)}" height="${(150 - Y(q.v)).toFixed(1)}" fill="${color(q.v, M)}"${q.a === col && !M_().mes ? ' stroke="#0B1A2E" stroke-width="2"' : ""}/>${q.ok ? "" : `<circle cx="${(X(q.a) + w / 2).toFixed(1)}" cy="${(Y(q.v) + 6).toFixed(1)}" r="1.8" fill="#fff"/>`}`).join("");
  for (let a = ULTIMO; a >= a0; a -= cada) s += `<text x="${X(a) + w / 2}" y="169" text-anchor="middle">${n > 12 ? "’" + String(a).slice(2) : a}</text>`;
  s += `<line x1="40" x2="${W - 4}" y1="${Y(M.norma)}" y2="${Y(M.norma)}" stroke="#0B1A2E" stroke-width="1.4"/>`; if (M.oms) s += `<line x1="40" x2="${W - 4}" y1="${Y(M.oms)}" y2="${Y(M.oms)}" stroke="#0B1A2E" stroke-dasharray="4 4"/>`;
  return `<svg class="serie" viewBox="0 0 ${W} ${H}" role="img" aria-label="Promedio de cada año">${s}</svg>`;
}
function grafM(m, C) {
  const W = 350, H = 150, top = Math.max(20, ...m) * 1.1, Y = q => 126 - q / top * 112, w = 306 / 12, X = i => 40 + i * w, paso = [5, 10, 20, 25, 50].find(p => top / p <= 5); let s = "";
  for (let q = 0; q <= top; q += paso) s += `<line x1="40" x2="346" y1="${Y(q)}" y2="${Y(q)}" stroke="#E1E6EB"/><text x="34" y="${Y(q) + 4}" text-anchor="end">${q}</text>`;
  s += m.map((q, i) => `${q === null ? "" : `<rect x="${X(i) + 1}" y="${Y(q).toFixed(1)}" width="${w - 2}" height="${(126 - Y(q)).toFixed(1)}" fill="${color(q, C)}"/>`}<text x="${X(i) + w / 2}" y="144" text-anchor="middle">${MESES[i][0].toUpperCase()}</text>`).join("");
  return `<svg class="serie" viewBox="0 0 ${W} ${H}" role="img" aria-label="Promedio de cada mes">${s}</svg>`;
}
function ficha() {
  const f = $("ficha"), o = est; f.hidden = !o; $("app").classList.toggle("con-ficha", !!o); if (!o) return; const arriba = f.scrollTop, orden = [M_(), ...MEDIDAS].filter((M, i, v) => v.findIndex(z => z.c === M.c && !z.mes) === i || (M.mes && 0));
  const partes = [...new Set([M_().mes ? MEDIDAS[0] : M_(), ...orden, ...MEDIDAS.filter(M => !M.mes)])].filter(M => !M.mes && o.s[M.c].length).map(M => {
    const v = [...o.a[M.c].values()], u = v.at(-1), max = v.reduce((a, b) => b.v > a.v ? b : a), s = v.filter(q => pasa(q.v, M)).length, dd = v.reduce((t, q) => t + q.d, 0), con = M.c === 0 && o.m ? grafM(o.m, MEDIDAS[1]) : "", sol = M.c === 3 && o.o ? grafM(o.o, M) : "", fb = M.c === 0 && o.f?.["2023"] ? o.f : null, ctx = CONTEXTO.find(q => q.m === M.c && q.c.includes(o.c) && u.a >= 2023);
    return `<h3>${M.c === 2 ? "Dióxido de azufre" : M.b}, ${M.c === 3 ? "los días más cargados" : "promedio"} de cada año</h3>${grafA(o, M)}<p class="fuentes">En ${M.u}. La línea es el valor de la norma chilena, ${M.norma}${M.oms ? `, y la cortada el de la OMS, ${M.oms}` : ""}.${M.c === 3 ? " El valor de cada año es el que solo superan 3 o 4 días." : ""}${v.some(q => !q.ok) ? " El punto blanco indica un año con la mayoría de sus días sin validar." : ""}</p>
      <dl class="datos"><dt>Último año con datos, ${u.a}</dt><dd>${cifra(u.v, M)}</dd><dt>Año más alto, ${max.a}</dt><dd>${cifra(max.v, M)}</dd><dt>Años ${M.igual ? "desde" : "sobre"} ${M.norma}</dt><dd>${s} de ${v.length}</dd>${M.c !== 2 ? `<dt>Días ${M.igual ? "desde" : "sobre"} ${M.dia} en ${u.a}</dt><dd>${u.d}</dd><dt>Días ${M.igual ? "desde" : "sobre"} ${M.dia} en todos esos años</dt><dd>${N(dd)}</dd>` : ""}</dl>
      ${ctx ? `<div class="contexto"><p>${ctx.t}</p><p class="fuentes">Fuente, <a href="${ctx.u}">${ctx.f}</a>.</p></div>` : ""}
      ${sol ? `<h3>Ozono, promedio de cada mes</h3>${sol}<p class="fuentes">Promedio de las 8 horas más cargadas de cada día, de 2023 a 2025.</p>` : ""}
      ${con ? `<h3>MP2,5, promedio de cada mes</h3>${con}<p class="fuentes">Promedio de 2023 a 2025.${fb ? ` Febrero de 2023 promedió ${fb["2023"]}. En ${juntar(Object.keys(fb).filter(a => a !== "2023"))}, febrero promedió ${juntar(Object.keys(fb).filter(a => a !== "2023").map(a => fb[a]))}.${INCENDIOS.includes(o.r) ? " Ese mes hubo grandes incendios forestales entre el Maule y La Araucanía." : ""}` : ""}</p>` : ""}`;
  });
  f.innerHTML = `<button class="cerrar">Cerrar</button><h2>${o.n}</h2><p class="sub">${o.c === o.n ? "" : o.c + ", "}${o.c === o.n ? "Región" : "región"} ${{Metropolitana: "Metropolitana", Maule: "del Maule", "Biobío": "del Biobío", Aysén: "de Aysén"}[o.r] || "de " + o.r}</p>${partes.join("")}<p><a href="${o.u}">Ver la estación en el sistema oficial</a></p>`; f.scrollTop = arriba;
}
function tabla() {$("tabla-e").tBodies[0].innerHTML = E.map(o => `<tr data-e="${o.i}"><td><button>${o.t}</button></td><td class="izq">${o.r}</td>${[0, 2, 3, 4].map(m => {const M = MEDIDAS[m], v = [...o.a[M.c].values()]; if (!v.length) return "<td></td><td></td><td></td>"; const u = v.at(-1); return `<td>${v[0].a === u.a ? u.a : `${v[0].a} a ${u.a}`}</td><td>${D(u.v, M.dec)}</td><td>${v.filter(q => pasa(q.v, M)).length} de ${v.length}</td>`}).join("")}</tr>`).join("")}

// ---------- Arranque ----------
document.querySelector(".modos").innerHTML = MEDIDAS.map((M, i) => `<button data-modo="${i}">${M.b}</button>`).join("");
$("zona").innerHTML = ZONAS.map((z, i) => `<option value="${i}">${z[0]}</option>`).join(""); $("docs").innerHTML = FUENTES.map(f => `<li><a href="${f[1]}">${f[0]}</a></li>`).join("");
{const nv = E.flatMap(o => o.s.slice(0, 3).flat()), oz = E.filter(o => o.s[3].length), c = {total: E.length, mp25: E.filter(o => o.s[0].length).length, mp10: E.filter(o => o.s[1].length).length, so2: E.filter(o => o.s[2].length).length, anios: nv.length, oz: oz.length, ozanios: oz.reduce((t, o) => t + o.s[3].length, 0), corte: `${CORTE} de ${ULTIMO}`, sinvalidar: N(nv.filter(q => !q[3]).length / nv.length * 100), descartes: DATA.descartes, imposibles: DATA.imposibles, movidas: DATA.movidas}; document.querySelectorAll("[data-c]").forEach(e => {const v = c[e.dataset.c]; e.textContent = typeof v === "number" ? N(v) : v})}
document.addEventListener("click", ev => {
  const fila = ev.target.closest("tr[data-e]"); if (fila) {$("v-estaciones").close(); const o = E[+fila.dataset.e]; if (!tiene(o)) {med = [0, 2, 3, 4].find(m => o.s[MEDIDAS[m].c].length); col = ULTIMO} return elegir(o)}
  const b = ev.target.closest("button"); if (!b) return;
  if (b.dataset.modo) ponerMedida(+b.dataset.modo);
  else if (b.dataset.vista) {parar(); tabla(); $("v-" + b.dataset.vista).showModal()}
  else if (b.classList.contains("cerrar")) {const d = b.closest("dialog"); d ? d.close() : cerrarFicha()}
  else if (b.id === "andar") andar();
  else if (b.id === "mas" || b.id === "menos") map?.[b.id === "mas" ? "zoomIn" : "zoomOut"]();
  else if (b.id === "todo") {est = null; zona = 0; refrescar(900)}
  else if (b.id === "lamina" && listo) {parar(); const c = caja(); const hacer = () => hacerLamina(c.chico ? 0 : Math.max(0, c.y0 - 34), c.f ? c.x1 + 20 : c.W, "Datos del SINCA, Ministerio del Medio Ambiente. Relieve GEBCO 2024. Nadir, Camilo López Barra.", `nadir-aire-${M_().k}-${simple(rotulo(col))}${est ? "-" + simple(est.t) : zona ? "-" + simple(ZONAS[zona][0]) : ""}.png`); if (c.chico) hacer(); else {encuadrar(0, c.y0 + 10); map.once("idle", () => {hacer(); map.once("idle", () => encuadrar(0))})}}
  else if (b.id === "csv-a") csv([["estacion", "comuna", "region", "codigo_sinca", "latitud", "longitud", "contaminante", "anio", "valor_ug_m3", "dias_sobre_valor_diario", "mayoria_validada"], ...E.flatMap(o => [0, 2, 3, 4].flatMap(m => o.s[MEDIDAS[m].c].map(q => [o.n, o.c, o.r, o.id, o.y, o.x, m === 3 ? "SO2" : m === 4 ? "O3 percentil 99 de 8 horas" : MEDIDAS[m].b, q[0], q[1], m === 3 ? "" : q[2], q[3] ? "si" : "no"])))], "nadir-aire-anual.csv");
  else if (b.id === "csv-m") csv([["estacion", "comuna", "region", "codigo_sinca", ...MESES], ...E.filter(o => o.m).map(o => [o.n, o.c, o.r, o.id, ...o.m.map(q => q ?? "")])], "nadir-aire-mp25-meses.csv");
});
$("anio").addEventListener("input", ev => {parar(); col = M_().cols[+ev.target.value]; refrescar()});
$("zona").addEventListener("change", ev => {zona = +ev.target.value; est = null; refrescar(900)}); $("est").addEventListener("change", ev => ev.target.value === "" ? cerrarFicha() : elegir(E[+ev.target.value]));
addEventListener("keydown", ev => {if (ev.key === "Escape" && est && !document.querySelector("dialog[open]")) cerrarFicha()});
const leerEnlace = () => {const p = new URLSearchParams(location.hash.slice(1)); med = Math.max(0, MEDIDAS.findIndex(M => M.k === p.get("medida"))); zona = ZONAS[+p.get("zona")] ? +p.get("zona") : 0; const k = M_().mes ? +(p.get("mes") || 7) - 1 : +(p.get("anio") || ULTIMO); col = M_().cols.includes(k) ? k : M_().mes ? 6 : ULTIMO; est = E.find(o => o.id === p.get("estacion")) || null; if (est && !tiene(est)) est = null; if (est && !enZona(est)) zona = 0};
leerEnlace(); textos(); ficha();
new ResizeObserver(() => {if (!listo) return; map.resize(); encuadrar(0); dibujar()}).observe($("escena"));
addEventListener("hashchange", () => {parar(); leerEnlace(); refrescar(0)});
conFuente(() => {try {iniciar()} catch (e) {sinMapa()}});
