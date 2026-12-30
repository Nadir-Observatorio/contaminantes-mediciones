"use strict";
// ---------- Datos ----------
const fechaDec = s => {const [a, m, d] = s.split("-").map(Number); return a + (m - 1 + (d - 1) / 31) / 12};
const L = DATA.lagos.map((o, i) => {
  const e = o.e.map((q, j) => ({...q, j, s: MEDIDAS.map(M => q[M.k].map(([f, v]) => ({f, a: +f.slice(0, 4), t: fechaDec(f), v: Math.abs(v), bajo: v < 0})))}));
  const v = MEDIDAS.map((M, m) => e.flatMap(q => q.s[m].filter(w => w.a >= M.desde).map(w => ({...w, e: q}))));
  return {...o, i, e, v, med: v.map(q => q.length ? mediana(q.map(w => w.v)) : null), tope: v.map(q => q.length > 0 && q.filter(w => w.bajo).length > q.length / 2), dias: v.map(q => new Set(q.map(w => w.f)).size), corto: o.n.replace(/^(Lago|Laguna) /, "")};
});
const clase = (m, v) => {const k = MEDIDAS[m].lim.findIndex(l => m ? v <= l : v < l); return k < 0 ? MEDIDAS[m].lim.length : k};
const color = (m, v) => MEDIDAS[m].col[clase(m, v)];
const FONDO = 26, P0 = 1, P1 = 4000;

// ---------- Estado ----------
let med = 0, zona = 0, lago = null, map = null, listo = false, sobre = null;
const enZona = o => o.y <= ZONAS[zona][1] && o.y > ZONAS[zona][2], lista = () => L.filter(o => enZona(o) && o.med[med] !== null);
const cifra = (v, m = med) => `${D(v, m && v < 10 ? 1 : MEDIDAS[m].dec)} ${MEDIDAS[m].u}`, conTope = (o, m = med) => (o.tope[m] ? "menos de " : "") + cifra(o.med[m], m);

// ---------- Mapa ----------
function armar(geo, capa, donde) {
  if (donde === "terreno") return;
  capa("lagos-o", "fill", "lagos", {"fill-color": "#A9C7D7"});
  geo("medidos", BASE.medidos); capa("medidos", "fill", "medidos", {"fill-color": "#A9C7D7"}); capa("medidos-l", "line", "medidos", {"line-color": "#0B1A2E", "line-width": [...Z, 5, .3, 9, 1.1], "line-opacity": .7});
  geo("pts", fc([])); capa("pts", "circle", "pts", {"circle-radius": [...Z, 3, 3.4, 6, 5, 9, 6.5], "circle-color": ["get", "k"], "circle-opacity": ["get", "a"], "circle-stroke-color": "#fff", "circle-stroke-width": 1.3, "circle-stroke-opacity": ["get", "a"]});
  capa("eleg", "circle", "pts", {"circle-radius": 13, "circle-color": "rgba(0,0,0,0)", "circle-stroke-color": "#0B1A2E", "circle-stroke-width": 2.6}, {}, {filter: ["==", ["get", "i"], -1]});
  geo("est", fc([])); capa("est", "circle", "est", {"circle-radius": 4.5, "circle-color": "#fff", "circle-stroke-color": "#0B1A2E", "circle-stroke-width": 2}); capa("est-n", "symbol", "est", halo, texto(13, {"text-field": ["get", "n"], "text-variable-anchor": ["top", "bottom", "right", "left"], "text-radial-offset": .8}));
  capa("pts-n", "symbol", "pts", halo, texto([...Z, 5, 12.5, 9, 15], {"text-field": ["get", "n"], "text-variable-anchor": ["left", "right", "top", "bottom"], "text-radial-offset": .8, "symbol-sort-key": ["get", "o"]}), {minzoom: 5.2});
}
function pintar() {
  if (!listo) return;
  map.getSource("pts").setData(fc(L.filter(o => o.med[med] !== null && o !== lago).map(o => punto([o.x, o.y], {i: o.i, k: color(med, o.med[med]), a: enZona(o) ? 1 : .25, n: o.n, o: -o.dias[med]}))));
  const c = ["match", ["get", "i"], ...L.filter(o => o.med[med] !== null).flatMap(o => [o.i, color(med, o.med[med])]), "#A9C7D7"]; map.setPaintProperty("medidos", "fill-color", c);
  map.getSource("est").setData(fc(lago ? lago.e.filter(e => e.s[med].some(w => w.a >= MEDIDAS[med].desde)).map(e => punto([e.x, e.y], {n: e.n})) : []));
  resaltar();
}
const resaltar = () => {if (listo) map.setFilter("eleg", ["==", ["get", "i"], sobre && sobre !== lago ? sobre.i : -1])};
function encuadrar(ms = 800) {
  if (!listo) return; const chico = movil.matches, pad = chico ? 24 : margenMapa(); let b; if ($("mapa").clientHeight < 160 || $("mapa").clientWidth < 160) return;
  if (lago) {const x = lago.e.map(e => e.x), y = lago.e.map(e => e.y), f = BASE.medidos.features.find(q => q.properties.i === lago.i); (f ? f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates : []).forEach(p => p[0].forEach(c => {x.push(c[0]); y.push(c[1])})); b = [[Math.min(...x) - .015, Math.min(...y) - .015], [Math.max(...x) + .015, Math.max(...y) + .015]]}
  else {const v = zona ? lista() : L; b = [[Math.min(...v.map(o => o.x)) - (zona ? .15 : .4), Math.min(...v.map(o => o.y)) - (zona ? .15 : .8)], [Math.max(...v.map(o => o.x)) + (zona ? .15 : .4), Math.max(...v.map(o => o.y)) + (zona ? .15 : .8)]]}
  map.fitBounds(b, {padding: pad, duration: quieto.matches ? 0 : ms, maxZoom: 12.3});
}
const notaLago = o => `<b>${o.n}</b>${o.r}<br>${MEDIDAS[med].n}, mediana ${o.tope[med] ? "" : "de "}${conTope(o)}. ${o.v[med].length} ${o.v[med].length === 1 ? "medición" : "mediciones"} en ${o.dias[med]} ${o.dias[med] === 1 ? "día" : "días"}`;
function iniciar() {
  map = nuevoMapa(armar);
  map.on("load", () => {listo = true; map.moveLayer("ciudades"); pintar(); encuadrar(0); dibujar(); document.body.dataset.listo = "1"});
  const cerca = p => {const f = map.queryRenderedFeatures([[p.x - 8, p.y - 8], [p.x + 8, p.y + 8]], {layers: ["pts", "medidos"]}).map(q => L[q.properties.i]).filter(o => o.med[med] !== null); return f[0] || null};
  map.on("mousemove", e => {if (movil.matches) return; const q = cerca(e.point); map.getCanvas().style.cursor = q ? "pointer" : ""; if (q !== sobre) {sobre = q; resaltar(); dibujar()} q ? nota(e.point.x, e.point.y, notaLago(q)) : ocultar()});
  map.on("mouseout", () => {sobre = null; resaltar(); dibujar(); ocultar()});
  map.on("click", e => {const q = cerca(e.point); if (q && q !== lago) elegir(q)});
}

// ---------- Gráfico. Cada columna es un lago, de norte a sur ----------
function caja() {
  const W = $("escena").clientWidth, H = $("escena").clientHeight, chico = movil.matches, p = $("portada"), m = chico ? 0 : $("mapa").clientWidth, f = !chico && !$("ficha").hidden ? $("ficha").offsetWidth : 0, n = lista().length;
  const x0 = m + (chico ? 40 : 66), x1 = W - (f ? f + 20 : chico ? 10 : 28), w = (x1 - x0) / Math.max(1, n);
  return {W, H, x0, x1, y0: chico ? $("mapa").offsetHeight + 34 : p.offsetTop + p.offsetHeight + 40, y1: H - (w >= 11.5 ? chico ? 138 : 136 : 46), w, n, chico, f};
}
let pedido = 0;
const dibujar = () => {if (!pedido) pedido = requestAnimationFrame(() => {pedido = 0; if (listo) pintarLienzo()})};
const Yde = c => med ? v => c.y1 - (Math.log10(Math.min(P1, Math.max(P0, v))) - Math.log10(P0)) / (Math.log10(P1) - Math.log10(P0)) * (c.y1 - c.y0) : v => c.y0 + Math.min(v, FONDO) / FONDO * (c.y1 - c.y0);
function pintarLienzo() {
  const c = caja(), g = lienzo($("lienzo"), c.W, c.H), v = lista(), {x0, x1, y0, y1, w, chico} = c, Y = Yde(c), tam = chico ? 12 : 13.5, M = MEDIDAS[med];
  if (!med) {
    const h = g.createLinearGradient(0, y0, 0, y1); h.addColorStop(0, "#5D93AE"); h.addColorStop(.35, "#2F6687"); h.addColorStop(1, "#0C2B45"); g.fillStyle = h; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    for (let m = 0; m <= 25; m += 5) {if (m) g.raya(x0, Y(m), x1, Y(m), "rgba(255,255,255,.16)"); g.letra(m ? N(m) : "0 m", x0 - 8, Y(m) + 4.5, "right", 400, "#43526A", tam)}
  } else {
    g.fillStyle = "#fff"; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    for (const m of [1, 10, 100, 1000]) {g.raya(x0, Y(m), x1, Y(m), "#DCE2E8"); g.letra(N(m), x0 - 8, Y(m) + 4.5, "right", 400, "#43526A", tam)}
  }
  g.letra(med ? "Fósforo total, µg/L. Cada punto es un día de muestreo" : "Hasta dónde se ve el disco, en metros bajo la superficie", x0, y0 - 12, "left", 500, "#13233A", chico ? 13 : 15);
  // Regiones
  let ini = 0; v.forEach((o, i) => {
    if (i + 1 < v.length && v[i + 1].r === o.r) return; const a = x0 + ini * w, b = x0 + (i + 1) * w; if (i + 1 < v.length) g.raya(b, y0, b, y1, med ? "#C3CDD7" : "rgba(255,255,255,.35)");
    if (w < 11.5) {g.fillStyle = "#9FAEBD"; g.fillRect(a + 1, y1 + 5, b - a - 2, 2); g.font = `400 ${tam}px Jost`; const s = g.measureText(o.r).width < b - a ? o.r : ""; if (s) g.letra(s, (a + b) / 2, y1 + 22, "center", 400, "#43526A", tam)}
    ini = i + 1;
  });
  const r = Math.max(chico ? 2.6 : 3.4, Math.min(11, w * .42));
  v.forEach((o, i) => {
    const x = x0 + (i + .5) * w, si = o === lago || o === sobre; g.globalAlpha = lago && !si ? .45 : 1;
    if (si) {g.fillStyle = med ? "#E3EAF0" : "rgba(255,255,255,.22)"; g.fillRect(x - w / 2, y0, w, y1 - y0)}
    const y = Y(o.med[med]);
    if (!med) {
      const an = Math.max(1.5, Math.min(26, w * .72)), lz = g.createLinearGradient(0, y0, 0, y); lz.addColorStop(0, "rgba(226,243,247,.95)"); lz.addColorStop(1, "rgba(226,243,247,.28)"); g.fillStyle = lz; g.fillRect(x - an / 2, y0, an, y - y0);
      const q = o.v[0].map(k => k.v), a = Math.min(...q), b = Math.max(...q); if (b > a) {g.raya(x, Y(a), x, Y(b), "rgba(255,255,255,.75)", 1.3)}
      g.disco(x, y, r, color(0, o.med[0]), "#fff", w > 16 ? 2.4 : 1.5);
    } else {
      for (const k of o.v[1]) g.disco(x + ((k.t * 7) % 1 - .5) * w * .5, Y(k.v), chico ? 1.3 : 1.9, k.bajo ? null : "rgba(67,82,106,.4)", k.bajo ? "rgba(67,82,106,.4)" : null, .9);
      g.fillStyle = color(1, o.med[1]); g.fillRect(x - Math.min(14, w * .44), y - 2.5, Math.min(28, w * .88), 5);
    }
    if (w >= 11.5) {g.save(); g.translate(x + 4.5, y1 + 8); g.rotate(-Math.PI / 2); g.letra(o.corto, 0, 0, "right", si ? 500 : 400, si ? "#13233A" : "#43526A", Math.min(14, Math.max(11.5, w * .95))); g.restore()}
  });
  g.globalAlpha = 1;
  if (med) for (const l of M.lim) {g.raya(x0, Y(l), x1, Y(l), "#13233A", 1, [2, 5])}
}
function donde(ev) {const r = $("escena").getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, c = caja(); if (!listo || x < c.x0 || x > c.x1 || y < c.y0 - 4) return null; const v = lista(); return {x, y, o: v[Math.min(v.length - 1, Math.floor((x - c.x0) / c.w))]}}
$("toque").addEventListener("pointermove", ev => {if (ev.pointerType === "touch") return; const q = donde(ev); $("toque").style.cursor = q ? "pointer" : ""; if ((q?.o ?? null) !== sobre) {sobre = q?.o ?? null; resaltar(); dibujar()} q ? nota(q.x, q.y, notaLago(q.o)) : ocultar()});
$("toque").addEventListener("pointerleave", () => {sobre = null; resaltar(); dibujar(); ocultar()});
$("toque").addEventListener("click", ev => {const q = donde(ev); if (q) q.o === lago ? cerrarFicha() : elegir(q.o)});

// ---------- Textos ----------
function textos() {ponerTextos(); vestir()}
function ponerTextos() {
  ponerRiesgo(MEDIDAS[med].k);
  const M = MEDIDAS[med], v = lista(), o = [...v].sort((a, b) => b.med[med] - a.med[med]), donde_ = zona ? `, ${ZONAS[zona][0]}` : "", firme = o.filter(q => q.dias[med] >= 3), n = firme.length > 3 ? firme : o, el = q => (q.n.startsWith("Laguna") ? "la laguna " : "el lago ") + q.corto, pl = (k, uno, mas) => `${N(k)} ${k === 1 ? uno : mas}`, entre = firme.length > 3 ? "Entre los que se midieron tres días o más, " : "";
  if (!med) {
    const claros = v.filter(q => q.med[0] >= 12).length, turbios = v.filter(q => q.med[0] < 1.5).length;
    $("titulo").textContent = `Hasta dónde se ve en los lagos${donde_}`;
    $("lectura").textContent = `Se baja un disco blanco y se anota a qué profundidad deja de verse. De ${v.length} lagos y lagunas medidos desde 2021, ${pl(claros, "llega a 12 metros o más", "llegan a 12 metros o más")} y ${pl(turbios, "no alcanza", "no alcanzan")} 1,5. ${entre || "En esta zona "}las medianas van de ${cifra(n.at(-1).med[0])} en ${el(n.at(-1))} a ${cifra(n[0].med[0])} en ${el(n[0])}.`;
  } else {
    const bajos = v.filter(q => q.med[1] <= 10).length, altos = v.filter(q => q.med[1] > 100).length;
    $("titulo").textContent = `Fósforo en los lagos${donde_}`;
    $("lectura").textContent = `El fósforo alimenta las algas. Cuando sobra, el agua se pone verde y pierde oxígeno. De ${v.length} lagos y lagunas medidos desde 2014, ${pl(bajos, "tiene", "tienen")} una mediana de 10 µg/L o menos y ${pl(altos, "pasa", "pasan")} de 100. ${entre || "En esta zona "}la más alta es la de ${el(n[0])}, con ${cifra(n[0].med[1])}.`;
  }
  const et = med ? ["Hasta 10", "10 a 35", "35 a 100", "Más de 100"] : ["Menos de 1,5", "1,5 a 3", "3 a 6", "6 a 12", "12 o más"], orden = et.map((t, i) => [t, i]);
  $("leyenda").innerHTML = `<b>${M.n}, mediana en ${med ? "µg/L" : "metros"}</b><div class="puntos">${(med ? orden : orden.reverse()).map(([t, i]) => `<span><i style="background:${M.col[i]}"></i>${t}</span>`).join("")}</div>`;
  document.querySelectorAll(".modos button").forEach((b, i) => b.setAttribute("aria-pressed", i === med)); $("zona").value = zona; $("lago").innerHTML = `<option value="">Elegir</option>` + v.map(q => `<option value="${q.i}">${q.n}</option>`).join(""); $("lago").value = lago ? lago.i : "";
}
function guardar() {const p = new URLSearchParams(); if (med) p.set("medida", "fosforo"); if (zona) p.set("zona", zona); if (lago) p.set("lago", simple(lago.n)); vistaEnlace(p)}
function refrescar(ms) {ocultar(); textos(); ficha(); pintar(); if (ms !== undefined) encuadrar(ms); dibujar(); guardar()}
const elegir = o => {lago = o; if (!enZona(o)) zona = 0; $("ficha").scrollTop = 0; refrescar(900)};
const cerrarFicha = () => {lago = null; refrescar(900)};
const ponerMedida = m => {med = m; if (lago && lago.med[med] === null) {lago = null; return refrescar(700)} refrescar()};

// ---------- Ficha ----------
const ENTRE = {media: v => v.reduce((s, q) => s + q, 0) / v.length, p33: v => {const o = [...v].sort((a, b) => a - b), k = (o.length - 1) * .33, i = Math.floor(k); return o[i] + (o[Math.min(i + 1, o.length - 1)] - o[i]) * (k - i)}};
function grafT(o) {
  const v = o.v[0], W = 350, H = 230; if (!v.length) return `<p class="fuentes">La base no trae transparencia de este lago.</p>`;
  const top = Math.max(3, Math.ceil(Math.max(...v.map(w => w.v)) * 1.1)), Y = q => 26 + q / top * (H - 34), X = t => 40 + (t - 2021) / 5 * (W - 48), paso = top > 12 ? 5 : top > 5 ? 2 : 1, nm = NORMAS[o.n], lin = nm ? [...new Set(Object.values(nm.t))].sort((a, b) => a - b) : [];
  return `<svg class="serie" viewBox="0 0 ${W} ${H}" role="img" aria-label="Transparencia en cada medición"><defs><linearGradient id="agua" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5D93AE"/><stop offset="1" stop-color="#12395A"/></linearGradient></defs><rect x="40" y="26" width="${W - 48}" height="${H - 34}" fill="url(#agua)"/>${Array.from({length: Math.floor(top / paso) + 1}, (_, i) => `<text x="34" y="${Y(i * paso) + 4}" text-anchor="end">${i * paso}</text>${i ? `<line x1="40" x2="${W - 8}" y1="${Y(i * paso)}" y2="${Y(i * paso)}" stroke="#fff" opacity=".18"/>` : ""}`).join("")}${[2021, 2022, 2023, 2024, 2025].map(a => `<text x="${X(a + .5)}" y="16" text-anchor="middle">${a}</text>`).join("")}${lin.length > 0 && lin.length < 3 ? lin.map(l => `<line x1="40" x2="${W - 8}" y1="${Y(l)}" y2="${Y(l)}" stroke="#FFD98A" stroke-width="1.6" stroke-dasharray="6 4"/>`).join("") : ""}${v.map(w => `<circle cx="${X(w.t).toFixed(1)}" cy="${Y(w.v).toFixed(1)}" r="3.6" fill="#fff" opacity=".88"/>`).join("")}</svg><p class="fuentes">Cada círculo es una medición, en metros bajo la superficie.${lin.length > 0 && lin.length < 3 ? ` Las líneas amarillas son los límites de la norma, ${lin.map(l => D(l, 0)).join(" y ")} metros.` : ""}</p>`;
}
function grafP(o) {
  const v = o.e.flatMap(e => e.s[1]), W = 350, H = 210; if (!v.length) return `<p class="fuentes">La base no trae fósforo total de este lago.</p>`;
  const a0 = Math.min(2014, Math.min(...v.map(w => w.a))), hi = Math.max(2, Math.log10(Math.max(...v.map(w => w.v)) * 1.3)), Y = q => 180 - Math.log10(Math.max(1, q)) / hi * 168, X = t => 44 + (t - a0) / (2026 - a0) * (W - 50), nm = NORMAS[o.n], sep = a0 < 1995 ? 10 : a0 < 2008 ? 5 : 3;
  let s = ""; for (let e = 0; e <= hi; e++) s += `<line x1="44" x2="${W - 6}" y1="${Y(10 ** e)}" y2="${Y(10 ** e)}" stroke="#E1E6EB"/><text x="38" y="${Y(10 ** e) + 4}" text-anchor="end">${N(10 ** e)}</text>`;
  for (let a = Math.ceil(a0 / sep) * sep; a < 2026; a += sep) s += `<text x="${X(a)}" y="${H - 8}" text-anchor="middle">${a}</text>`;
  if (nm) s += nm.p.map(q => `<line x1="44" x2="${W - 6}" y1="${Y(q[0])}" y2="${Y(q[0])}" stroke="#13233A" stroke-dasharray="5 4"/>`).join("");
  if (a0 < 2014) s += `<line x1="${X(2014)}" x2="${X(2014)}" y1="10" y2="180" stroke="#9FAEBD"/>`;
  s += v.map(w => `<circle cx="${X(w.t).toFixed(1)}" cy="${Y(w.v).toFixed(1)}" r="2.7" fill="${w.bajo ? "#fff" : color(1, w.v)}" stroke="${w.bajo ? "#6E8595" : "#fff"}" stroke-width="${w.bajo ? 1 : .5}" opacity=".85"/>`).join("");
  return `<svg class="serie" viewBox="0 0 ${W} ${H}" role="img" aria-label="Fósforo total en cada medición">${s}</svg><p class="fuentes">En µg/L, con escala que crece por diez. Los vacíos quedaron bajo lo que el laboratorio podía medir.${nm ? ` La línea cortada es el límite de la norma, ${juntar(nm.p.map(q => `${q[0]} en ${q[1]}`))}.` : ""}${a0 < 2014 ? " La línea vertical marca 2014, cuando cambió la forma de medir e informar. No conviene comparar un lado con el otro." : ""}</p>`;
}
function ficha() {
  const f = $("ficha"), o = lago; f.hidden = !o; $("app").classList.toggle("con-ficha", !!o); if (!o) return; const nm = NORMAS[o.n], T = o.v[0], arriba = f.scrollTop;
  const filas = o.e.map(e => {const v = e.s[med].filter(w => w.a >= MEDIDAS[med].desde).map(w => w.v); return {e, v, x: v.length ? mediana(v) : null, b: e.s[med].filter(w => w.a >= MEDIDAS[med].desde && w.bajo).length > v.length / 2}}).filter(q => q.v.length);
  const conNorma = !med && nm ? Object.entries(nm.t).map(([n, l]) => {const e = o.e.find(q => q.n === n), v = e ? e.s[0].filter(w => w.a >= 2021).map(w => w.v) : []; return v.length ? {n, l, c: v.length, x: ENTRE[nm.f](v)} : null}).filter(Boolean) : [];
  const graf = [`<h3>Transparencia desde 2021</h3>${grafT(o)}`, `<h3>Fósforo total, toda la serie</h3>${grafP(o)}`]; if (med) graf.reverse();
  f.innerHTML = `<button class="cerrar">Cerrar</button><h2>${o.n}</h2><p class="sub">Región ${o.r === "Metropolitana" ? "Metropolitana" : o.r === "Maule" ? "del Maule" : o.r === "Biobío" ? "del Biobío" : "de " + o.r}. ${o.e.length} ${o.e.length === 1 ? "estación" : "estaciones"} en el registro.</p>
    <dl class="datos">${MEDIDAS.map((M, m) => `<dt>${M.n}, mediana desde ${M.desde}</dt><dd>${o.med[m] === null ? "Sin datos" : conTope(o, m)}</dd>`).join("")}</dl>
    ${Math.max(...o.dias) < 3 ? "<p>Se ha medido muy pocas veces. Sirve como primera señal y no para describir cómo es el lago todo el año.</p>" : ""}
    ${graf[0]}
    ${conNorma.length ? `<h3>Transparencia y norma</h3><table class="est"><thead><tr><th>Estación</th><th>${nm.c}</th><th>Mínimo exigido</th></tr></thead><tbody>${conNorma.map(q => `<tr><td>${q.n.replace(" (punto nuevo)", "")}</td><td>${D(q.x)} m</td><td>${D(q.l, q.l % 1 ? 1 : 0)} m</td></tr>`).join("")}</tbody></table><p class="fuentes">${nm.nota}</p>` : ""}
    ${(CONTEXTO[o.n] || []).map(c => `<div class="contexto"><p>${c[0]}</p><p class="fuentes">Fuente, <a href="${c[2]}">${c[1]}</a>.</p></div>`).join("")}
    ${filas.length > 1 && !conNorma.length ? `<h3>Por estación</h3><table class="est"><thead><tr><th>Estación</th><th>Mediciones</th><th>Mediana</th></tr></thead><tbody>${filas.map(q => `<tr><td>${q.e.n}</td><td>${q.v.length}</td><td>${q.b ? "&lt; " : ""}${cifra(q.x)}</td></tr>`).join("")}</tbody></table>` : ""}
    ${graf[1]}`;
  f.scrollTop = arriba;
}
function tabla() {$("tabla-l").tBodies[0].innerHTML = L.map(o => `<tr data-l="${o.i}"><td><button>${o.n}</button></td><td class="izq">${o.r}</td>${MEDIDAS.map((M, m) => {const v = o.v[m].map(w => w.v); return v.length ? `<td>${o.tope[m] ? "&lt; " : ""}${D(o.med[m], m && o.med[m] >= 10 ? 0 : 1)}</td><td>${D(Math.min(...v), m ? 0 : 1)} a ${D(Math.max(...v), m ? 0 : 1)}</td><td>${o.dias[m]}</td>` : "<td></td><td></td><td></td>"}).join("")}</tr>`).join("")}

// ---------- Arranque ----------
$("zona").innerHTML = ZONAS.map((z, i) => `<option value="${i}">${z[0]}</option>`).join(""); $("docs").innerHTML = FUENTES.map(f => `<li><a href="${f[1]}">${f[0]}</a></li>`).join("");
{const c = {transparencia: L.reduce((s, o) => s + o.v[0].length, 0), lagosT: L.filter(o => o.v[0].length).length, fosforo: L.reduce((s, o) => s + o.v[1].length, 0), lagosP: L.filter(o => o.v[1].length).length, antes: L.reduce((s, o) => s + o.e.reduce((t, e) => t + e.s[1].filter(w => w.a < 2014).length, 0), 0), descartes: DATA.descartes, pocos: L.filter(o => Math.max(...o.dias) < 3).length, bajos: N(L.reduce((s, o) => s + o.v[1].filter(w => w.bajo).length, 0) / L.reduce((s, o) => s + o.v[1].length, 0) * 100)}; document.querySelectorAll("[data-c]").forEach(e => {const v = c[e.dataset.c]; e.textContent = typeof v === "number" ? N(v) : v})}
document.addEventListener("click", ev => {
  const fila = ev.target.closest("tr[data-l]"); if (fila) {$("v-lagos").close(); const o = L[+fila.dataset.l]; if (o.med[med] === null) med = 1 - med; return elegir(o)}
  const b = ev.target.closest("button"); if (!b) return;
  if (b.dataset.modo) ponerMedida(+b.dataset.modo);
  else if (b.dataset.vista) {tabla(); $("v-" + b.dataset.vista).showModal()}
  else if (b.classList.contains("cerrar")) {const d = b.closest("dialog"); d ? d.close() : cerrarFicha()}
  else if (b.id === "mas" || b.id === "menos") map?.[b.id === "mas" ? "zoomIn" : "zoomOut"]();
  else if (b.id === "todo") {lago = null; zona = 0; refrescar(900)}
  else if (b.id === "lamina" && listo) {const c = caja(); hacerLamina(c.chico ? 0 : Math.max(0, c.y0 - 34), c.f ? c.x1 + 20 : c.W, "Datos de la Dirección General de Aguas. Lagos de la BCN, relieve GEBCO 2024. Nadir, Camilo López Barra.", `nadir-lagos-${simple(MEDIDAS[med].n)}${lago ? "-" + simple(lago.n) : zona ? "-" + simple(ZONAS[zona][0]) : ""}.png`)}
  else if (b.id === "csv-l") csv([["lago", "region", "latitud", "longitud", ...MEDIDAS.flatMap(M => [`${simple(M.n)}_mediana_${M.u.replace("µ", "u").replace("/", "_")}`, `${simple(M.n)}_mayoria_bajo_limite`, `${simple(M.n)}_mediciones`, `${simple(M.n)}_dias`])], ...L.map(o => [o.n, o.r, o.y, o.x, ...MEDIDAS.flatMap((M, m) => [o.med[m] === null ? "" : +o.med[m].toFixed(2), o.tope[m] ? "si" : "no", o.v[m].length, o.dias[m]])])], "nadir-lagos.csv");
  else if (b.id === "csv-m") csv([["lago", "estacion", "codigo", "latitud", "longitud", "fecha", "medida", "unidad", "bajo_limite", "valor"], ...L.flatMap(o => o.e.flatMap(e => MEDIDAS.flatMap((M, m) => e.s[m].map(w => [o.n, e.n, e.cod, e.y, e.x, w.f, M.n, M.u, w.bajo ? "si" : "no", w.v]))))], "nadir-lagos-mediciones.csv");
});
$("zona").addEventListener("change", ev => {zona = +ev.target.value; lago = null; refrescar(900)}); $("lago").addEventListener("change", ev => ev.target.value === "" ? cerrarFicha() : elegir(L[+ev.target.value]));
addEventListener("keydown", ev => {if (ev.key === "Escape" && lago && !document.querySelector("dialog[open]")) cerrarFicha()});
const leerEnlace = () => {const p = new URLSearchParams(location.hash.slice(1)); med = p.get("medida") === "fosforo" ? 1 : 0; zona = ZONAS[+p.get("zona")] ? +p.get("zona") : 0; lago = L.find(o => simple(o.n) === p.get("lago")) || null; if (lago && lago.med[med] === null) med = 1 - med; if (lago && !enZona(lago)) zona = 0};
leerEnlace(); textos(); ficha();
new ResizeObserver(() => {if (!listo) return; map.resize(); encuadrar(0); dibujar()}).observe($("escena"));
addEventListener("hashchange", () => {leerEnlace(); refrescar(0)});
conFuente(() => {try {iniciar()} catch (e) {sinMapa()}});
