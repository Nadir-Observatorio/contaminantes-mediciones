"use strict";
// El suelo de Graneros y sus alrededores. Aquí el origen no serían los relaves. Las cifras salen de suelo.js.
const RED = "border-radius:50%;width:.85rem;height:.85rem;", NODIS = "#FFFFFF", CASO = {c: 0, n: "Graneros", r: "O'Higgins", caso: true};
const altoAs = q => q.as > SUELO.piso, claseAs = q => altoAs(q) ? CLASES.find(z => q.as / DATA.guia.as <= z[0])[2] : NODIS;
const FILAS = Object.values(SUELO.puntos.reduce((a, q) => {(a[q.n] ||= {n: q.n, v: []}).v.push(q); return a}, {})).map(o => ({...o, alto: o.v.filter(altoAs).sort((a, b) => a.as - b.as), bajo: o.v.filter(q => !altoAs(q))})).sort((a, b) => b.alto.length - a.alto.length || b.v.length - a.v.length);
const GRA = FILAS.find(o => o.n === "Graneros");
const LUGARES_G = [["Graneros", -70.7261, -34.071], ["Codegua", -70.657, -34.0405], ["San Francisco de Mostazal", -70.7081, -33.9794], ["Machalí", -70.6572, -34.1907], ["Fundición Caletones", -70.4777, -34.0944]];

function capasSuelo(geo, capa) {
  geo("suelo", fc([])); capa("suelo", "circle", "suelo", {"circle-radius": [...Z, 7, ["case", ["get", "a"], 4, 2.6], 11, ["case", ["get", "a"], 9, 5.5]], "circle-color": ["get", "k"], "circle-stroke-color": ["case", ["get", "a"], "#fff", "#5B6B80"], "circle-stroke-width": 1.2}, {"circle-sort-key": ["get", "as"]});
  geo("lug", fc([])); capa("lug-p", "circle", "lug", {"circle-radius": 5, "circle-color": "#13233A", "circle-stroke-color": "#fff", "circle-stroke-width": 1.5}, {}, {filter: ["==", ["get", "f"], 1]});
  capa("lug", "symbol", "lug", halo, texto(14.5, {"text-field": ["get", "n"], "text-variable-anchor": ["top", "bottom", "left", "right"], "text-radial-offset": .8, "text-allow-overlap": false}));
}
function pintarSuelo() {
  const si = modo === 5;
  map.getSource("suelo").setData(fc(si ? SUELO.puntos.map(q => punto(q.xy, {p: q.p, n: q.n, as: q.as, a: altoAs(q), k: claseAs(q)})) : []));
  map.getSource("lug").setData(fc(si ? LUGARES_G.map(q => punto([q[1], q[2]], {n: q[0], f: +q[0].startsWith("Fundición")})) : []));
}
const apagarSuelo = () => {const n = sobre?.v ? sobre.n : null; map.setPaintProperty("suelo", "circle-opacity", n ? ["case", ["==", ["get", "n"], n], 1, .2] : 1); map.setPaintProperty("suelo", "circle-stroke-opacity", n ? ["case", ["==", ["get", "n"], n], 1, .25] : 1)};
const notaPunto = q => `<b>${q.n}${q.u ? ", dentro de la ciudad" : ""}</b>Arsénico ${altoAs(q) ? `${D(q.as)} miligramos por kilo, ${D(q.as / DATA.guia.as)} veces la guía` : `anotado como ${N(q.as)}. No se puede comparar con la guía`}. Cobre ${N(q.cu)}. Plomo ${N(q.pb)}`;
const notaFila = o => `<b>${o.n}</b>${o.alto.length} de ${cuantos(o.v.length, "muestra pasa", "muestras pasan")} de ${SUELO.piso}${o.bajo.length ? `. En ${cuantos(o.bajo.length, "muestra", "muestras")} no se puede saber si pasa la guía` : ""}`;

// Izquierda, las que no se pueden comparar. Derecha, el valor de cada una de las demás
function barrasSuelo(c, g, ft) {
  const wb = c.chico ? 62 : 112, a = c.x0 + wb + 22, X = v => a + (v - SUELO.piso) / 120 * (c.x1 - a), G0 = DATA.guia.as;
  rotular(c, g, c.chico || c.f ? "Arsénico, miligramos por kilo" : "Arsénico en cada muestra de suelo, en miligramos por kilo");
  g.letra(c.chico ? "20 o menos" : "20 o menos, no se sabe", c.x0, c.y0 - 7, "left", 400, "#43526A", 12);
  for (const v of c.chico ? [40, 80, 120] : [40, 60, 80, 100, 120, 140]) {g.raya(X(v), c.y0 - 2, X(v), c.y1, "#DCE2E8"); g.letra(v, X(v), c.y0 - 7, "center", 400, "#43526A", 12)}
  g.raya(a - 11, c.y0 - 2, a - 11, c.y1, "#13233A", 1.4, [5, 4]); g.letra(`Más de ${SUELO.piso}`, c.x1 + (c.chico ? 56 : 90), c.y0 - (c.chico ? 26 : 7), "right", 400, "#43526A", 12);
  const r = Math.min(c.chico ? 2.3 : 3.4, c.h / 9), paso = r * 2 + 2.2, fil = Math.max(2, Math.min(4, Math.floor((c.h - 5) / paso)));
  c.v.forEach((o, i) => {
    const y = c.y0 + (i + .5) * c.h, col = Math.ceil(o.bajo.length / fil), px = Math.min(paso, (wb - 2 * r) / Math.max(1, col - 1));
    o.bajo.forEach((_, j) => g.disco(c.x0 + r + Math.floor(j / fil) * px, y + (j % fil - (fil - 1) / 2) * paso, r, NODIS, "#5B6B80", 1));
    o.alto.forEach((q, j) => g.disco(X(q.as), y + [0, -1, 1][j % 3] * Math.min(6, c.h * .2), Math.min(6, c.h * .3), claseAs(q), "#13233A", 1));
    g.letra(`${o.alto.length} de ${o.v.length}`, c.x1 + (c.chico ? 56 : 90), y + ft * .34, "right", 500, "#13233A", ft - .5);
  });
}
function textosSuelo() {
  const t = SUELO.puntos, s = t.filter(altoAs).length, u = GRA.v.filter(q => q.u);
  $("titulo").textContent = `En Graneros, al menos ${GRA.alto.length} de ${GRA.v.length} muestras de suelo pasan la guía canadiense de arsénico`;
  $("lectura").textContent = `Aquí el origen no serían los relaves. Un estudio lo asocia a lo que emite la fundición Caletones, y lo da como una explicación posible. Midió el suelo en ${t.length} puntos de Rancagua y sus alrededores en 2012 y 2013. En ${s} el arsénico pasó de ${SUELO.piso} miligramos por kilo, y ${GRA.alto.length} de ellos están en Graneros. La guía de Canadá para casas y parques es ${cifra(DATA.guia.as)}. Dentro de la ciudad de Graneros pasaron ${u.filter(altoAs).length} de ${u.length}.`;
}
const leyendaSuelo = i => `<b>Arsénico frente a la guía de ${cifra(DATA.guia.as)}</b><div class="puntos">${CLASES.slice(1).map(q => `<span>${i(q[2], RED)}${q[1]}</span>`).join("")}<span>${i("#fff", RED + "box-shadow:inset 0 0 0 1.5px #5B6B80;")}${SUELO.piso} o menos, no se sabe si pasa</span></div><small>Cada círculo es una muestra. El lugar exacto puede variar unos 400 metros.</small><button id="ver-caso" class="boton">${sel ? "Cerrar el caso" : "Ver el caso completo"}</button>`;
function fichaSuelo() {
  const t = SUELO.puntos, u = GRA.v.filter(q => q.u), sobreCu = GRA.v.filter(q => q.cu > DATA.guia.cu).length, sobrePb = t.filter(q => q.pb > DATA.guia.pb).length, art = `<a href="${ART[1]}">Estudio de 2022</a>`, max = Math.max(...GRA.v.map(q => q.as));
  return `<h3>Lo que se midió en la comuna</h3><dl class="datos"><dt>Muestras de suelo</dt><dd>${GRA.v.length}</dd><dt>Con más de ${SUELO.piso} de arsénico</dt><dd>${GRA.alto.length}</dd><dt>Dentro de la ciudad, con más de ${SUELO.piso}</dt><dd>${u.filter(altoAs).length} de ${u.length}</dd><dt>Valor más alto</dt><dd>${D(max)}</dd><dt>Cobre sobre ${cifra(DATA.guia.cu)}</dt><dd>${sobreCu}</dd></dl><p class="fuentes">En miligramos por kilo. La guía de arsénico es ${cifra(DATA.guia.as)} y es canadiense, porque Chile no tiene norma de suelo. La de cobre protege a las plantas. ${sobrePb ? `En ${cuantos(sobrePb, "muestra", "muestras")} de las ${t.length} el plomo pasa` : `Ninguna de las ${t.length} muestras pasa`} la guía de plomo de ${cifra(DATA.guia.pb)}.</p>
  <h3>De dónde vendría</h3><ul class="dichos"><li>El arsénico aparece junto al azufre. El estudio dice que podría venir del material particulado que emite la fundición Caletones. ${art}.</li><li>El viento sopla sobre todo desde la cordillera hacia el valle. ${art}.</li><li>El estudio relaciona los relaves con el cobre y el molibdeno del río Cachapoal, no con este arsénico. ${art}.</li></ul>
  <h3>Lo que no se sabe</h3><ul class="dichos"><li>Cómo está hoy. Las muestras son de 2012 y 2013, y no encontramos mediciones de suelo más nuevas en Graneros.</li><li>Cuánto hay en la superficie, que es lo que se toca o levanta el viento. Se tomó tierra entre 20 y 30 centímetros de profundidad.</li><li>Cuánto hay en los patios. Los puntos de ciudad son espacios públicos abiertos, como juegos infantiles, campos, humedales y zonas industriales.</li><li>Cuánto arsénico tenía ese suelo de forma natural.</li><li>Si alguien se enfermó. Eso no se midió.</li></ul>
  <h3>Un dato anterior</h3><p>El mismo estudio cita otro de 2004 que midió 333 en un punto de Graneros. No se compara con este, porque no revisamos cómo se tomó.</p>
  <button id="csv-suelo" class="boton">Descargar las ${t.length} muestras</button><p class="fuentes">Datos de A. Valdés Durán, G. Aliaga, K. Deckart y otros, CC BY 4.0. Se agregó la comuna y si el punto está dentro de un límite urbano.</p>`;
}
const descargarSuelo = () => csv([["punto", "comuna", "dentro_de_limite_urbano", "longitud", "latitud", "arsenico_mg_kg", "plomo_mg_kg", "cobre_mg_kg", "arsenico_comparable_con_la_guia"], ...SUELO.puntos.map(q => [q.p, q.n, q.u ? "si" : "no", ...q.xy, q.as, q.pb, q.cu, altoAs(q) ? "si" : "no"])], "nadir-suelo-graneros-y-alrededores.csv");
