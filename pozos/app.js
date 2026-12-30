"use strict";
// ---------- Datos ----------
const DESDE = DATA.desde, HASTA = +DATA.ultima.slice(0, 4), fechaDec = s => {const [a, m, d] = s.split("-").map(Number); return a + (m - 1 + (d - 1) / 31) / 12};
const P = DATA.pozos.map((o, i) => {
  const s = MEDIDAS.map(M => o[M.k].map(q => ({f: q[0], a: +q[0].slice(0, 4), t: fechaDec(q[0]), v: q[1], bajo: q[2] === 1}))), v = s.map(q => q.filter(w => w.a >= DESDE));
  // Lo que quedó bajo el límite del laboratorio cuenta como cero al ordenar. Todos esos límites están bajo el máximo para beber.
  const med = v.map(q => q.length ? mediana(q.map(w => w.bajo ? 0 : w.v)) : null);
  return {...o, i, s, v, med, sobre: med.map((q, m) => q !== null && q > MEDIDAS[m].max), t: o.c && !o.n.includes(o.c) ? `${o.n}, ${o.c}` : o.n};
});
const ZONAS = ["Todo Chile", ...ORDEN.filter(r => P.some(o => o.r === r))];
P.sort((a, b) => ORDEN.indexOf(a.r) - ORDEN.indexOf(b.r) || b.y - a.y).forEach((o, i) => {o.i = i});

// ---------- Estado ----------
let med = 0, zona = 0, pozo = null, map = null, listo = false, sobre = null;
const enZona = o => !zona || o.r === ZONAS[zona], lista = (m = med) => P.filter(o => enZona(o) && o.med[m] !== null);
const color = (m, v) => {const k = MEDIDAS[m].lim.findIndex(l => v <= l); return ESCALA[k < 0 ? ESCALA.length - 1 : k]};
const num = v => v === 0 ? "0" : v >= 100 ? N(v) : v.toLocaleString("es-CL", {maximumSignificantDigits: v >= 1 ? 3 : 2, maximumFractionDigits: 4}), cifra = v => `${num(v)} mg/L`;
const dice = (o, m = med) => o.med[m] === 0 ? "bajo lo que el laboratorio puede medir" : cifra(o.med[m]);
const pl = (k, uno, mas) => `${N(k)} ${k === 1 ? uno : mas}`, region = r => DE[r] || "de " + r;

// ---------- Mapa ----------
function armar(geo, capa, donde) {
  if (donde === "terreno") return;
  geo("viejos", fc([])); capa("viejos", "circle", "viejos", {"circle-radius": [...Z, 3, 1.6, 9, 4], "circle-color": "rgba(255,255,255,.6)", "circle-stroke-color": "#6E8595", "circle-stroke-width": .8});
  geo("pts", fc([])); capa("pts", "circle", "pts", {"circle-radius": [...Z, 3, ["case", ["get", "s"], 4, 2.6], 6, ["case", ["get", "s"], 6.5, 4.4], 9, ["case", ["get", "s"], 10, 7.5]], "circle-color": ["get", "k"], "circle-stroke-color": "#fff", "circle-stroke-width": [...Z, 3, .6, 7, 1.3], "circle-opacity": ["get", "a"], "circle-stroke-opacity": ["get", "a"]}, {"circle-sort-key": ["get", "o"]});
  geo("eleg", fc([])); capa("eleg", "circle", "eleg", {"circle-radius": [...Z, 3, 9, 9, 14], "circle-color": "rgba(0,0,0,0)", "circle-stroke-color": "#0B1A2E", "circle-stroke-width": 2.6});
  capa("pts-n", "symbol", "pts", halo, texto(13, {"text-field": ["get", "n"], "text-variable-anchor": ["left", "right", "top", "bottom"], "text-radial-offset": .95, "symbol-sort-key": ["-", 0, ["get", "o"]]}), {minzoom: 8.4});
}
function pintar() {
  if (!listo) return;
  map.getSource("pts").setData(fc(P.filter(o => o.med[med] !== null).map(o => punto([o.x, o.y], {i: o.i, k: color(med, o.med[med]), o: o.med[med] / MEDIDAS[med].max, s: o.sobre[med], a: enZona(o) ? 1 : .22, n: o.n}))));
  map.getSource("viejos").setData(fc(P.filter(o => o.med[med] === null && o.s[med].length).map(o => punto([o.x, o.y], {i: o.i})))); resaltar();
}
const resaltar = () => {if (listo) map.getSource("eleg").setData(fc([...new Set([pozo, sobre])].filter(Boolean).map(o => punto([o.x, o.y], {}))))};
function encuadrar(ms = 800, arriba = 60) {
  if (!listo || $("mapa").clientHeight < 160 || $("mapa").clientWidth < 160) return; const chico = movil.matches, v = pozo ? [pozo] : zona ? P.filter(enZona) : P, h = pozo ? .12 : zona ? .12 : .6, x = v.map(o => o.x), y = v.map(o => o.y);
  map.fitBounds([[Math.min(...x) - h, Math.min(...y) - h], [Math.max(...x) + h, Math.max(...y) + h]], {padding: chico ? 24 : margenMapa(arriba), duration: quieto.matches ? 0 : ms, maxZoom: 11.5});
}
function notaDe(o) {
  const v = o.v[med]; if (!v.length) {const u = o.s[med].at(-1); return `<b>${o.t}</b>Sin medición desde ${DESDE}. La última es de ${u.a}`}
  return `<b>${o.t}</b>${MEDIDAS[med].b}, ${o.med[med] === 0 ? "" : "mediana "}${dice(o)}. ${pl(v.length, "medición", "mediciones")} desde ${DESDE}`;
}
function iniciar() {
  map = nuevoMapa(armar);
  map.on("load", () => {listo = true; map.moveLayer("ciudades"); pintar(); encuadrar(0); dibujar(); document.body.dataset.listo = "1"});
  const cerca = p => {const f = map.queryRenderedFeatures([[p.x - 7, p.y - 7], [p.x + 7, p.y + 7]], {layers: ["pts", "viejos"]}).sort((a, b) => (b.properties.o ?? -1) - (a.properties.o ?? -1)); return f.length ? P[f[0].properties.i] : null};
  map.on("mousemove", e => {if (movil.matches) return; const q = cerca(e.point); map.getCanvas().style.cursor = q ? "pointer" : ""; if (q !== sobre) {sobre = q; resaltar(); dibujar()} q ? nota(e.point.x, e.point.y, notaDe(q)) : ocultar()});
  map.on("mouseout", () => {sobre = null; resaltar(); dibujar(); ocultar()}); map.on("click", e => {const q = cerca(e.point); if (q && q !== pozo) elegir(q)});
}

// ---------- Gráfico. Cada columna es un pozo, de norte a sur, y nace en la línea del máximo para beber ----------
function caja() {
  const W = $("escena").clientWidth, H = $("escena").clientHeight, chico = movil.matches, p = $("portada"), m = chico ? 0 : $("mapa").clientWidth, f = !chico && !$("ficha").hidden ? $("ficha").offsetWidth : 0, n = lista().length;
  const x0 = m + (chico ? 48 : 78), x1 = W - (f ? f + 20 : chico ? 10 : 28), w = (x1 - x0) / Math.max(1, n), nombres = w >= 12;
  return {W, H, x0, x1, w: nombres ? Math.min(w, 72) : w, n, chico, f, nombres, y0: chico ? $("mapa").offsetHeight + 62 : p.offsetTop + p.offsetHeight + 60, y1: H - (nombres ? 158 : zona ? 24 : chico ? 100 : 106)};
}
let pedido = 0;
const dibujar = () => {if (!pedido) pedido = requestAnimationFrame(() => {pedido = 0; if (listo) pintarLienzo()})};
const Yde = c => {const M = MEDIDAS[med], a = Math.log10(M.piso), b = Math.log10(M.techo); return v => c.y1 - (Math.log10(Math.min(M.techo, Math.max(M.piso, v))) - a) / (b - a) * (c.y1 - c.y0)};
const corta = (g, s, w) => {if (g.measureText(s).width <= w) return s; while (s.length > 3 && g.measureText(s + "…").width > w) s = s.slice(0, -1); return s.trimEnd().replace(/,$/, "") + "…"};
function pintarLienzo() {
  const c = caja(), g = lienzo($("lienzo"), c.W, c.H), v = lista(), M = MEDIDAS[med], {x0, x1, y0, y1, w, chico} = c, Y = Yde(c), ym = Y(M.max), tam = chico ? 12 : 13.5; if (!v.length) return;
  g.fillStyle = "#FBEFEA"; g.fillRect(x0, y0, x1 - x0, ym - y0); g.fillStyle = "#EDF3F6"; g.fillRect(x0, ym, x1 - x0, y1 - ym);
  for (const m of M.marcas) {if (m !== M.max) g.raya(x0, Y(m), x1, Y(m), "rgba(67,82,106,.16)"); g.letra(num(m), x0 - 8, Y(m) + 4.5, "right", m === M.max ? 600 : 400, m === M.max ? "#13233A" : "#43526A", tam)}
  g.letra(`${M.b} en el agua de cada pozo, mg/L`, x0, y0 - 34, "left", 500, "#13233A", chico ? 13.5 : 15); g.letra("La escala crece por diez", x0, y0 - 14, "left", 400, "#43526A", tam);
  // Las altas se dibujan al final para que no queden tapadas cuando hay más de un pozo por píxel
  const orden = v.map((o, i) => [o, i]).sort((a, b) => a[0].med[med] - b[0].med[med]), an = c.nombres ? Math.min(30, w * .62) : Math.max(w - (w > 4 ? 1 : 0), 2);
  for (const [o, i] of orden) {
    const x = x0 + (i + .5) * w, q = o.med[med], y = q === 0 ? y1 - 4 : Y(q), si = o === pozo || o === sobre, a = pozo && !si ? .3 : 1; g.globalAlpha = a; g.fillStyle = color(med, q);
    // Sobre el máximo, una columna llena. Bajo el máximo, solo una marca, para que el largo no parezca cantidad
    if (y < ym) g.fillRect(x - an / 2, y, an, ym - y);
    else if (w >= 7) {g.globalAlpha = a * .16; g.fillRect(x - an / 2, ym, an, y - ym); g.globalAlpha = a; g.fillRect(x - an / 2, y - 2, an, 4)}
    else q === 0 ? g.disco(x, y, chico ? 1.4 : 2, GRIS) : g.disco(x, y, chico ? 1.6 : 2.3, color(med, q));
    if (w >= 7) for (const k of o.v[med]) if (!k.bajo) g.disco(x, Y(k.v), Math.min(3, w * .2), "#fff", "#13233A", 1);
  }
  g.globalAlpha = 1; g.raya(x0, ym, x1, ym, "#0B1A2E", 2);
  // Regiones o nombres
  if (c.nombres) v.forEach((o, i) => {const x = x0 + (i + .5) * w, si = o === pozo || o === sobre; g.save(); g.translate(x + 4.5, y1 + 8); g.rotate(-Math.PI / 2); g.font = `${si ? 500 : 400} ${Math.min(14, w)}px Jost`; g.letra(corta(g, o.n.replace(/^APR /, ""), 140), 0, 0, "right", si ? 500 : 400, si ? "#13233A" : "#43526A", Math.min(14, w)); g.restore()});
  else if (!zona) {
    const gr = []; v.forEach((o, i) => {const u = gr.at(-1); if (u && u.r === o.r) u.b = i + 1; else gr.push({r: o.r, a: i, b: i + 1})});
    const sepa = chico ? 15 : 17; gr.forEach((u, k) => {u.x = Math.max(x0 + (u.a + u.b) / 2 * w, k ? gr[k - 1].x + sepa : 0)}); for (let k = gr.length - 1, l = x1 - 4; k >= 0; k--, l -= sepa) {if (gr[k].x > l) gr[k].x = l; l = gr[k].x}
    gr.forEach((u, k) => {
      const a = x0 + u.a * w, b = x0 + u.b * w, x = u.x; if (k) g.raya(a, y0, a, y1, "rgba(67,82,106,.28)"); g.fillStyle = "#9FAEBD"; g.fillRect(a + 1, y1 + 5, Math.max(1, b - a - 2), 2);
      if (Math.abs(x - (a + b) / 2) > 2) g.raya((a + b) / 2, y1 + 7, x + 1, y1 + 15, "#9FAEBD"); g.save(); g.translate(x + 4, y1 + 21); g.rotate(-Math.PI / 3); g.font = `400 ${tam}px Jost`; g.letra(chico && u.r === "Arica y Parinacota" ? "Arica" : u.r === "Arica y Parinacota" ? "Arica y Par." : u.r, 0, 0, "right", 400, [pozo, sobre].some(o => o && o.r === u.r) ? "#13233A" : "#43526A", chico ? 11.5 : 13); g.restore();
    });
  }
  // La línea y su rótulo, siempre legible
  const rot = "Máximo para beber en Chile"; g.font = `600 ${chico ? 12.5 : 14}px Jost`; const ar = g.measureText(rot).width + 12, izq = x1 - ar; g.fillStyle = "#0B1A2E"; g.fillRect(izq, y0 - 26, ar, 21); g.letra(rot, izq + 6, y0 - 11, "left", 600, "#fff", chico ? 12.5 : 14); g.raya(x1 - 1, y0 - 6, x1 - 1, ym, "#0B1A2E", 2);
  for (const o of new Set([pozo, sobre])) {
    const i = v.indexOf(o); if (!o || i < 0) continue; const x = x0 + (i + .5) * w, y = o.med[med] === 0 ? y1 : Y(o.med[med]); g.strokeStyle = "#0B1A2E"; g.lineWidth = 2; const a = Math.max(an, 5); g.strokeRect(x - a / 2 - 1, Math.min(y, ym) - 1, a + 2, Math.max(3, Math.abs(y - ym)) + 2);
    if (o === pozo && !c.nombres) {g.font = "500 14px Jost"; const s = o.n, l = g.measureText(s).width / 2 + 6, xx = Math.max(x0 + l, Math.min(x1 - l, x)), yy = Math.max(y0 + 16, Math.min(y, ym) - 9); g.fillStyle = "rgba(255,255,255,.92)"; g.fillRect(xx - l, yy - 14, 2 * l, 19); g.letra(s, xx, yy, "center", 500, "#13233A", 14)}
  }
}
function donde(ev) {
  const r = $("escena").getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, c = caja(), v = lista(); if (!listo || !v.length || x < c.x0 - 2 || x > c.x1 + 2 || y < c.y0 - 4) return null;
  const k = (x - c.x0) / c.w, r0 = Math.max(0, Math.ceil(3 / c.w)); let i = Math.min(v.length - 1, Math.max(0, Math.floor(k))); if (c.nombres && k > v.length) return null;
  // Con columnas de menos de un píxel, manda la más alta de las que están bajo el puntero
  if (c.w < 3) for (let j = Math.max(0, i - r0); j <= Math.min(v.length - 1, i + r0); j++) if (v[j].med[med] > v[i].med[med]) i = j;
  return {x, y, o: v[i]};
}
$("toque").addEventListener("pointermove", ev => {if (ev.pointerType === "touch") return; const q = donde(ev); $("toque").style.cursor = q ? "pointer" : ""; if ((q?.o ?? null) !== sobre) {sobre = q?.o ?? null; resaltar(); dibujar()} q ? nota(q.x, q.y, notaDe(q.o)) : ocultar()});
$("toque").addEventListener("pointerleave", () => {sobre = null; resaltar(); dibujar(); ocultar()});
$("toque").addEventListener("click", ev => {const q = donde(ev); if (q) q.o === pozo ? cerrarFicha() : elegir(q.o)});

// ---------- Textos ----------
function textos() {ponerTextos(); vestir()}
function ponerTextos() {
  const M = MEDIDAS[med]; ponerRiesgo(M.k); const v = lista(), q = v.filter(o => o.sobre[med]).sort((a, b) => b.med[med] - a.med[med]), a = q.filter(o => o.apr).length, uno = q.filter(o => o.v[med].length === 1).length;
  $("titulo").textContent = M.n + (zona ? `, región ${region(ZONAS[zona])}` : ""); let s = zona ? "" : M.que + " ";
  if (!v.length) s += `No hay pozos medidos desde ${DESDE} en esta región.`;
  else {
    s += `De ${pl(v.length, "pozo o vertiente medido", "pozos y vertientes medidos")} desde ${DESDE}, ${q.length === 1 ? "uno tiene" : q.length === v.length ? "todos tienen" : q.length ? pl(q.length, "tiene", "tienen") : "ninguno tiene"} una mediana sobre ${cifra(M.max)}, el máximo para beber.`;
    if (q.length) s += ` ${a ? q.length === 1 ? "Es de un sistema de agua potable rural." : `${a === q.length ? "Todos" : N(a)} ${a === 1 ? "es de un sistema" : "son de sistemas"} de agua potable rural.` : q.length > 1 ? "Ninguno es de un sistema de agua potable rural." : ""}`.trimEnd() + " "; const rep = q.filter(o => o.v[med].filter(k => !k.bajo && k.v > M.max).length > 1), t = rep[0] || q[0]; if (q.length) s += `${q.length === 1 ? "Es" : rep.length ? "El más alto de los que lo superan en más de una medición es" : "El más alto es"} ${t.n.replace(/^Pozo en (.+), (\d+)$/, "el pozo $2 de $1").replace(/^Pozo en/, "el pozo de").replace(/^Vertiente/, "la vertiente")}${t.n.includes(t.c) ? "" : `, en ${t.c}`}, con ${cifra(t.med[med])}.`;
    if (!zona && med === 0) {const nt = v.filter(o => ORDEN.indexOf(o.r) < 3); s += ` De Arica a Antofagasta lo superan ${nt.filter(o => o.sobre[0]).length} de ${nt.length}.`}
    if (!zona && med === 1) {const rm = v.filter(o => o.r === "Metropolitana"); s += ` En la Región Metropolitana lo superan ${rm.filter(o => o.sobre[1]).length} de ${rm.length}.`}
    if (uno && q.length > 1) s += uno === q.length ? ` Los ${q.length} tienen una sola medición.` : ` De los ${q.length}, ${uno === 1 ? "uno tiene" : `${N(uno)} tienen`} una sola medición.`;
  }
  $("lectura").textContent = s;
  const L = M.lim, et = L.map((l, i) => i ? `${num(L[i - 1])} a ${num(l)}` : `Hasta ${num(l)}`).concat(`Más de ${num(L.at(-1))}`);
  $("leyenda").innerHTML = `<b>Mediana desde ${DESDE}, mg/L</b><div class="puntos">${et.map((t, i) => `<span><i style="background:${ESCALA[i]}"></i>${t}${L[i] === M.max ? "<em>, el máximo</em>" : ""}</span>`).reverse().join("")}<span><i style="background:${GRIS}"></i>No detectado, en el gráfico</span><span><i class="hueco"></i>Solo antes de ${DESDE}</span></div>`;
  document.querySelectorAll(".modos button").forEach((b, i) => b.setAttribute("aria-pressed", i === med)); $("zona").value = zona;
  const op = P.filter(enZona).filter(o => o.s[med].length), gr = [...new Set(op.map(o => o.r))];
  $("pozo").innerHTML = `<option value="">Elegir</option>` + gr.map(r => `<optgroup label="${r}">${op.filter(o => o.r === r).sort((x, y) => x.t.localeCompare(y.t, "es", {numeric: true})).map(o => `<option value="${o.i}">${o.t}</option>`).join("")}</optgroup>`).join(""); $("pozo").value = pozo ? pozo.i : "";
}
function guardar() {const p = new URLSearchParams(); if (med) p.set("medida", "nitrato"); if (zona) p.set("region", simple(ZONAS[zona])); if (pozo) p.set("pozo", pozo.id); vistaEnlace(p)}
function refrescar(ms) {ocultar(); textos(); ficha(); pintar(); if (ms !== undefined) encuadrar(ms); dibujar(); guardar()}
const elegir = o => {pozo = o; if (!enZona(o)) zona = 0; $("ficha").scrollTop = 0; refrescar(900)};
const cerrarFicha = () => {pozo = null; refrescar(900)};
const ponerMedida = m => {med = m; if (pozo && !pozo.s[med].length) {pozo = null; return refrescar(700)} refrescar()};

// ---------- Ficha ----------
function graf(o, m) {
  const M = MEDIDAS[m], v = o.s[m], W = 350, H = 190, a0 = Math.min(v[0].a, 2014), top = Math.max(M.max * 1.6, ...v.map(q => q.v)) * 1.08, Y = q => 160 - q / top * 148, X = t => 50 + (t - a0) / (HASTA + 1 - a0) * (W - 58);
  const e = 10 ** Math.floor(Math.log10(top / 4)), paso = [1, 2, 5, 10].map(k => k * e).find(k => top / k <= 5), sep = [2, 3, 5, 10].find(k => (HASTA + 1 - a0) / k <= 7) || 10; let s = "";
  for (let q = 0; q <= top; q += paso) s += `<line x1="50" x2="${W - 6}" y1="${Y(q)}" y2="${Y(q)}" stroke="#E1E6EB"/><text x="44" y="${Y(q) + 4}" text-anchor="end">${num(+q.toPrecision(3))}</text>`;
  for (let a = Math.ceil(a0 / sep) * sep; a <= HASTA; a += sep) s += `<text x="${X(a + .5)}" y="180" text-anchor="middle">${a}</text>`;
  s += `<rect x="${X(DESDE)}" y="12" width="${X(HASTA + 1) - X(DESDE)}" height="148" fill="#EDF3F6" opacity=".9"/><line x1="50" x2="${W - 6}" y1="${Y(M.max)}" y2="${Y(M.max)}" stroke="#0B1A2E" stroke-width="1.6"/>`;
  s += v.map(q => `<circle cx="${X(q.t).toFixed(1)}" cy="${Y(q.bajo ? 0 : q.v).toFixed(1)}" r="4" fill="${q.bajo ? "#fff" : color(m, q.v)}" stroke="${q.bajo ? "#6E8595" : "#13233A"}" stroke-width="1"/>`).join("");
  return `<svg class="serie" viewBox="0 0 ${W} ${H}" role="img" aria-label="${M.b} en cada medición">${s}</svg>`;
}
function ficha() {
  const f = $("ficha"), o = pozo; f.hidden = !o; $("app").classList.toggle("con-ficha", !!o); if (!o) return; const arriba = f.scrollTop;
  const partes = [med, 1 - med].map(m => {
    const M = MEDIDAS[m], s = o.s[m], v = o.v[m]; if (!s.length) return `<h3>${M.b}</h3><p class="fuentes">${m ? "Sin mediciones que se puedan usar desde 2014." : "Sin mediciones en la base."}</p>`;
    const k = v.filter(q => !q.bajo && q.v > M.max).length, u = s.at(-1), alto = s.reduce((a, b) => !b.bajo && (a.bajo || b.v > a.v) ? b : a), vac = s.some(q => q.bajo);
    return `<h3>${M.b}</h3>${graf(o, m)}<p class="fuentes">Cada círculo es una medición, en mg/L. La línea es el máximo para beber, ${num(M.max)}. El fondo celeste marca desde ${DESDE}.${vac ? " Los vacíos quedaron bajo lo que el laboratorio puede medir." : ""}</p>
      <dl class="datos"><dt>Mediana desde ${DESDE}</dt><dd>${v.length ? o.med[m] === 0 ? "Bajo lo medible" : cifra(o.med[m]) : "Sin medir"}</dd>${v.length ? `<dt>Mediciones sobre el máximo desde ${DESDE}</dt><dd>${k} de ${v.length}</dd>` : ""}<dt>Última, ${u.f.split("-").reverse().join("-")}</dt><dd>${u.bajo ? "Bajo lo medible" : cifra(u.v)}</dd>${s.length > 1 && !alto.bajo ? `<dt>Más alta, ${alto.a}</dt><dd>${cifra(alto.v)}</dd>` : ""}</dl>`;
  });
  const pocas = o.v[med].length > 0 && o.v[med].length < 3;
  f.innerHTML = `<button class="cerrar">Cerrar</button><h2>${o.n}</h2><p class="sub">${o.c ? o.c + ", región" : "Región"} ${region(o.r)}. ${o.apr ? "Pozo de agua potable rural." : o.n.startsWith("Vertiente") ? "Vertiente." : "Punto de la red de medición."}</p>${o.d ? `<p><b>Ubicación dudosa.</b> El registro lo anota en ${o.cr} y sus coordenadas caen en ${o.c}. No se sabe cuál de los dos datos está mal.</p>` : o.cr ? `<p>El registro lo anota en ${o.cr}. Aquí se usa la comuna de sus coordenadas.</p>` : ""}
    <p>Es agua del pozo y no de la llave. ${pocas ? `Desde ${DESDE} hay ${pl(o.v[med].length, "medición", "mediciones")} de ${MEDIDAS[med].b.toLowerCase()}, así que es una primera señal.` : ""}</p>${partes.join("")}<p class="fuentes">Código ${o.id} de la Dirección General de Aguas.</p>`; f.scrollTop = arriba;
}
let soloSobre = false;
function tabla() {
  const celda = (o, m) => o.med[m] === null ? "<td></td><td></td>" : `<td${o.sobre[m] ? ' class="alto"' : ""}>${o.med[m] === 0 ? "Bajo lo medible" : num(o.med[m])}</td><td>${o.v[m].length}</td>`;
  $("tabla-p").tBodies[0].innerHTML = P.filter(o => (o.med[0] !== null || o.med[1] !== null) && (!soloSobre || o.sobre[0] || o.sobre[1])).map(o => `<tr data-p="${o.i}"><td><button>${o.n}</button></td><td class="izq">${o.c}${o.d ? "<br><small>Dudosa</small>" : ""}</td><td class="izq">${o.r}</td>${celda(o, 0)}${celda(o, 1)}</tr>`).join("");
}

// ---------- Arranque ----------
document.querySelector(".modos").innerHTML = MEDIDAS.map((M, i) => `<button data-modo="${i}">${M.b}</button>`).join("");
$("zona").innerHTML = ZONAS.map((z, i) => `<option value="${i}">${z}</option>`).join(""); $("docs").innerHTML = FUENTES.map(f => `<li><a href="${f[1]}">${f[0]}</a></li>`).join("");
{const u = DATA.cuenta.comuna, n = m => P.filter(o => o.med[m] !== null).length, md = m => P.reduce((s, o) => s + o.v[m].length, 0), c = {total: P.length, corregidas: u.distintas - u.dudosas, dudosas: u.dudosas, vacias: u.vacias, pas: n(0), pno3: n(1), mas: md(0), mno3: md(1), ciegas: DATA.cuenta.as_ciegas, sinunidad: DATA.cuenta.no3_sin_unidad, leidas: DATA.cuenta.no3_leidas, unaAs: P.filter(o => o.v[0].length === 1).length, unaNo3: P.filter(o => o.v[1].length === 1).length, corte: new Date(DATA.ultima + "T12:00").toLocaleDateString("es-CL", {day: "numeric", month: "long", year: "numeric"})}; document.querySelectorAll("[data-c]").forEach(e => {const v = c[e.dataset.c]; e.textContent = typeof v === "number" ? N(v) : v})}
document.addEventListener("click", ev => {
  const fila = ev.target.closest("tr[data-p]"); if (fila) {$("v-pozos").close(); const o = P[+fila.dataset.p]; if (o.med[med] === null || !o.sobre[med] && o.sobre[1 - med]) med = 1 - med; return elegir(o)}
  const b = ev.target.closest("button"); if (!b) return;
  if (b.dataset.modo) ponerMedida(+b.dataset.modo);
  else if (b.dataset.vista) {tabla(); $("v-" + b.dataset.vista).showModal()}
  else if (b.classList.contains("cerrar")) {const d = b.closest("dialog"); d ? d.close() : cerrarFicha()}
  else if (b.id === "mas" || b.id === "menos") map?.[b.id === "mas" ? "zoomIn" : "zoomOut"]();
  else if (b.id === "todo") {pozo = null; zona = 0; refrescar(900)}
  else if (b.id === "lamina" && listo) {const c = caja(), hacer = () => hacerLamina(c.chico ? 0 : Math.max(0, c.y0 - 58), c.f ? c.x1 + 20 : c.W, "Agua del pozo, no de la llave. Datos de la Dirección General de Aguas. Relieve GEBCO 2024. Nadir, Camilo López Barra.", `nadir-pozos-${simple(MEDIDAS[med].b)}${pozo ? "-" + simple(pozo.n) : zona ? "-" + simple(ZONAS[zona]) : ""}.png`); if (c.chico) hacer(); else {encuadrar(0, c.y0 + 10); map.once("idle", () => {hacer(); map.once("idle", () => encuadrar(0))})}}
  else if (b.id === "csv-p") csv([["pozo", "comuna", "comuna_en_el_registro", "ubicacion_dudosa", "region", "codigo_dga", "latitud", "longitud", "agua_potable_rural", "arsenico_mediana_mg_l", "arsenico_mediciones", "nitrato_mediana_mg_l_no3", "nitrato_mediciones"], ...P.map(o => [o.n, o.c, o.cr ?? o.c, o.d ? "si" : "no", o.r, o.id, o.y, o.x, o.apr ? "si" : "no", ...[0, 1].flatMap(m => [o.med[m] === null ? "" : o.med[m] === 0 ? "bajo lo medible" : +o.med[m].toPrecision(4), o.v[m].length])])], "nadir-pozos.csv");
  else if (b.id === "csv-m") csv([["pozo", "codigo_dga", "fecha", "medida", "bajo_limite", "valor_mg_l"], ...P.flatMap(o => MEDIDAS.flatMap((M, m) => o.s[m].map(q => [o.n, o.id, q.f, m ? "Nitrato como NO3" : "Arsenico total", q.bajo ? "si" : "no", q.v])))], "nadir-pozos-mediciones.csv");
});
$("solo").addEventListener("change", ev => {soloSobre = ev.target.checked; tabla()});
$("zona").addEventListener("change", ev => {zona = +ev.target.value; pozo = null; refrescar(900)}); $("pozo").addEventListener("change", ev => ev.target.value === "" ? cerrarFicha() : elegir(P[+ev.target.value]));
addEventListener("keydown", ev => {if (ev.key === "Escape" && pozo && !document.querySelector("dialog[open]")) cerrarFicha()});
const leerEnlace = () => {const p = new URLSearchParams(location.hash.slice(1)); med = p.get("medida") === "nitrato" ? 1 : 0; zona = Math.max(0, ZONAS.findIndex(z => simple(z) === p.get("region"))); pozo = P.find(o => o.id === p.get("pozo")) || null; if (pozo && !pozo.s[med].length) med = 1 - med; if (pozo && !enZona(pozo)) zona = 0};
leerEnlace(); textos(); ficha();
new ResizeObserver(() => {if (!listo) return; map.resize(); encuadrar(0); dibujar()}).observe($("escena"));
addEventListener("hashchange", () => {leerEnlace(); refrescar(0)});
conFuente(() => {try {iniciar()} catch (e) {sinMapa()}});
