"use strict";
// Tres ciudades y su plan regulador. Las cifras vienen de planes.js. Cada frase lleva su documento y su página.
const BCN = n => `https://www.bcn.cl/leychile/navegar?idNorma=${n}`;
const DOCP = {
  cop02: ["Copiapó, ordenanza del plan regulador, 2002", BCN(206008)], cop12: ["Copiapó, plan regulador del sector río, 2012", BCN(1043657)],
  cop25: ["Copiapó, informe ambiental del plan nuevo, 2025", "https://eae.mma.gob.cl/storage/documents/02_IA_PRC%20Copiap%C3%B3.pdf"], copd: ["Copiapó, diagnóstico del plan nuevo", "https://www.surplan.cl/participacion/PRC%20COPIAPO/PRCCOP_INF1_capIIv4.pdf"],
  ced: ["Metales en suelos de Copiapó, Cedeus, 2022", "https://www.cedeus.cl/wp-content/uploads/2022/11/Contaminacion-por-metales-en-suelos-de-Copiapo-Diagnostico-y-propuestas-publicas.pdf"],
  and13: ["Andacollo, informe ambiental del plan regulador, 2013", "https://eae.mma.gob.cl/storage/documents/02_1er_IA_PRC_Andacollo.pdf.pdf"], andp: ["Andacollo, plan de desarrollo comunal 2023 a 2029", "https://andacollochile.cl/new_transparencia/administrador/archivos/Actos_y_resoluciones_con_efectos_sobre_terceros/Pladecos/PLADECO%202023-2029.pdf"],
  andj: ["Metales en relaves de Andacollo, Journal of the Chilean Chemical Society", "https://www.jcchems.com/index.php/JCCHEMS/article/view/2128"],
  ill09: ["Illapel, ordenanza del plan regulador, publicada en 2009", BCN(1004979)], illa: ["Illapel, informe ambiental del plan nuevo", "https://eae.mma.gob.cl/storage/documents/02_1er_IA_PRC_Illapel.pdf.pdf"],
  illg: ["Aprobación del plan nuevo de Illapel, Gobierno Regional de Coquimbo, 2024", "https://www.gorecoquimbo.cl/noticias/core-aprueba-actualizacion-del-plan-regulador-de-illapel-para-crecer-de"],
};
const REGLA = {c: ["Se pueden construir casas", "#2F6F8F"], s: ["Solo vive quien cuida o es dueño", "#D9A441"], n: ["No se permiten casas", "#8C9A6B"], x: ["No se puede construir", "#8E1230"]};
const CIUDADES = {
  3101: {xy: [-70.315, -27.381], frase: "Prohíbe instalar relaves en la ciudad. Los que ya estaban solo se regulan junto al río.",
    plan: [["Dentro del área urbana está prohibido instalar relaves.", "cop02", "página 17"], ["En el sector del río, el suelo de un relave no se puede usar para nada mientras no se recupere. Vale también para los que el plano no marca.", "cop12", "artículos 6 y 22"], ["Para el resto de la ciudad no encontramos una zona ni una regla propia para los relaves que ya existen.", "cop02", "páginas 20 a 41"]],
    medido: [["Un estudio tomó 42 muestras de suelo y 71 de polvo de calles. El arsénico pasó la guía de Canadá en 41 de suelo y en 64 de polvo.", "ced", "página 5"], ["El suelo natural de la zona también tiene mucho metal. El estudio descarta que eso explique todo y pide evaluar la salud.", "ced", "páginas 5 y 6"]],
    viene: [["El plan nuevo está en trámite. Propone sanear los relaves cercanos al río y sumarlos a las áreas verdes.", "cop25", "página 107"]],
    limite: ["La capa del ministerio no trae el plan del río de 2012, que cubre 293,5 hectáreas. En esa franja las manzanas y las cifras por regla siguen el plan de 2002, así que ahí pueden estar equivocadas.", "copd", "página 39"]},
  4103: {xy: [-71.083, -30.235], frase: "Tiene una zona donde no se puede construir porque hay relaves. Cubre la mitad de lo que ocupan.",
    plan: [["La zona ZR-2 no es edificable por la existencia de relaves.", "andp", "página 31"], ["En las zonas ZU-1, ZU-2 y ZU-3 se pueden construir casas. En los textos revisados no aparece una distancia a los relaves.", "and13", "páginas 50 y 51"]],
    medido: [["En 99 muestras de suelo de la ciudad el mercurio superó varias veces el valor natural, y la fuente principal son los relaves abandonados.", "and13", "página 80"], ["Otro estudio midió seis puntos de los relaves más grandes de la ciudad. Sus índices marcan un alto grado de contaminación por cobre, mercurio y molibdeno en ese material.", "andj", "página 1"], ["Dos estudios de 2011 concluyeron que esos relaves no son un riesgo inminente para la salud. El mismo informe dice que la información no es concluyente.", "and13", "página 78"]],
    viene: [["El plan vigente es de 1993. El cambio partió en 2018 y en 2023 seguía en trámite.", "andp", "página 32"]],
    limite: ["No encontramos la ordenanza original de 1993. Las reglas salen de dos documentos oficiales que la resumen y que coinciden.", "and13", "páginas 50 y 51"]},
  4201: {xy: [-71.169, -31.632], frase: "La ordenanza de 2009 no nombra los relaves. Tampoco los trata como zona de riesgo.",
    plan: [["La ordenanza prohíbe las industrias contaminantes y peligrosas en la ciudad, pero no menciona los relaves.", "ill09", "artículos 15 y 27"], ["La municipalidad reconoce que el plan no recoge el riesgo de los relaves.", "illa", "página 115"]],
    medido: [["En los documentos revisados no encontramos mediciones del suelo de la ciudad.", null, ""]],
    viene: [["El plan nuevo pone los relaves en una zona de riesgo por intervención humana.", "illa", "página 115"], ["El Consejo Regional lo aprobó en julio de 2024.", "illg", ""], ["Al 28 de diciembre de 2026 no encontramos su publicación.", null, ""]],
    limite: ["Si el plan nuevo ya rige, las reglas de este mapa quedaron atrás. Hay que confirmarlo con la municipalidad.", null, ""]},
};
const pcto = (a, b) => {const v = a / b * 100; return v < 10 ? D(v) : N(v)};
const citar = q => `${q[0]}${q[1] ? ` <a href="${DOCP[q[1]][1]}">${DOCP[q[1]][0]}${q[2] ? `, ${q[2]}` : ""}</a>.` : ""}`;

function barrasPlan(c, g) {
  const an = c.x1 - c.x0, tope = Math.max(...CIU.map(o => Object.values(PLANES[o.c].rel).reduce((a, b) => a + b, 0)));
  CIU.forEach((o, i) => {
    const p = PLANES[o.c], y = c.y0 + i * c.h, foco = o === sel || o === sobre; enTrama.push({x: c.m, y: y - 14, h: c.h, o});
    if (foco) {g.fillStyle = "#E6E9EC"; g.fillRect(c.m + 8, y - 14, (c.f ? c.W - c.f - 16 : c.W) - c.m - 14, c.h - 6)}
    g.letra(o.n, c.x0, y + 12, "left", 500, "#13233A", 21); g.font = "400 14.5px Jost"; let yy = y + 32; for (const l of renglones(g, CIUDADES[o.c].frase, an).slice(0, Math.max(0, Math.floor((c.h - 122) / 18)))) {g.letra(l, c.x0, yy, "left", 400, "#34435A", 14.5); yy += 18}
    yy += 5; const t = Object.values(p.rel).reduce((a, b) => a + b, 0); g.letra(`${D(t)} ha de relaves en la ciudad, según la regla de ese suelo`, c.x0, yy, "left", 500, "#13233A", 13.5); yy += 7;
    let x = c.x0; for (const k of "xnsc") {const a = p.rel[k] / tope * an; if (!a) continue; g.fillStyle = REGLA[k][1]; g.fillRect(x, yy, Math.max(1.5, a - 1), 16); if (a > 34) g.letra(D(p.rel[k]), x + a / 2, yy + 12.5, "center", 500, k === "s" || k === "n" ? "#13233A" : "#fff", 12.5); x += a}
    yy += 36; g.letra(c.chico || c.f ? `Suelo para casas, ${pcto(p.casas[1], p.casas[0])} % a 100 metros y ${pcto(p.casas[2], p.casas[0])} % a 500` : `Del suelo donde se pueden construir casas, el ${pcto(p.casas[1], p.casas[0])} % está a 100 metros o menos de un relave y el ${pcto(p.casas[2], p.casas[0])} % a 500 o menos`, c.x0, yy, "left", 500, "#13233A", 13.5); yy += 7;
    g.fillStyle = "#DCE5EA"; g.fillRect(c.x0, yy, an, 12); g.fillStyle = "#8FB4C5"; g.fillRect(c.x0, yy, an * p.casas[2] / p.casas[0], 12); g.fillStyle = "#143F54"; g.fillRect(c.x0, yy, Math.max(1.5, an * p.casas[1] / p.casas[0]), 12);
  });
}
function notaPlan(o) {const p = PLANES[o.c]; return `<b>${o.n}</b>${p.dep} relaves tocan la ciudad, ${p.ab} abandonados. ${D(p.casas[1])} hectáreas para casas están a 100 metros o menos de uno`}
function fichaPlan(o) {
  const p = PLANES[o.c], t = CIUDADES[o.c], lista = v => `<ul class="dichos">${v.map(q => `<li>${citar(q)}</li>`).join("")}</ul>`;
  return `<h3>Lo que dice el plan</h3>${lista(t.plan)}
  <h3>Los relaves de la ciudad</h3><dl class="datos"><dt>Depósitos que tocan el límite urbano</dt><dd>${p.dep}</dd><dt>De ellos, abandonados</dt><dd>${p.ab}</dd>${"xnsc".split("").filter(k => p.rel[k]).map(k => `<dt>${REGLA[k][0]}</dt><dd>${D(p.rel[k])} ha</dd>`).join("")}${p.zr2 ? `<dt>Superficie de la zona ZR-2</dt><dd>${D(p.zr2[0])} ha</dd><dt>De ella, con un relave del catastro</dt><dd>${D(p.zr2[1])} ha</dd>` : ""}</dl><p class="fuentes">Las hectáreas indican qué permite el plan en el suelo que hoy ocupa el relave.</p>
  <h3>El suelo donde se pueden construir casas</h3><dl class="datos"><dt>En toda la ciudad</dt><dd>${N(p.casas[0])} ha</dd><dt>A 500 metros o menos de un relave</dt><dd>${N(p.casas[2])} ha</dd><dt>A 100 metros o menos</dt><dd>${D(p.casas[1])} ha</dd><dt>Colegios a 500 metros o menos, 2021</dt><dd>${p.colegios}</dd></dl><p class="fuentes">Incluye suelo ya construido. No es suelo libre.</p>
  <h3>Quién vive a 100 metros o menos</h3><table class="est"><thead><tr><th>Regla del suelo</th><th>Estimación</th><th>Máximo</th></tr></thead><tbody>${"csnx".split("").filter(k => p.gente[k][2]).map(k => `<tr><td class="largo-t">${REGLA[k][0]}</td><td>${suelta(p.gente[k][1])}</td><td>${suelta(p.gente[k][2])}</td></tr>`).join("")}<tr><td><b>Todas</b></td><td>${suelta(p.todos[1])}</td><td>${suelta(p.todos[2])}</td></tr></tbody></table><p class="fuentes">Ninguna manzana, o muy pocas, queda entera dentro de los 100 metros. Por eso el mínimo es menos de 50 y se da la estimación por superficie. Una manzana que cruza dos reglas se cuenta en el máximo de ambas.</p>
  <h3>Metales en los relaves de la ciudad</h3><dl class="datos"><dt>Muestras tomadas sobre ellos</dt><dd>${p.mue.k}</dd>${METALES.map(m => `<dt>${m.n}, sobre ${cifra(DATA.guia[m.k])} g/t</dt><dd>${p.mue[m.k]}</dd>`).join("")}</dl>
  <h3>Lo que ya se midió en la ciudad</h3>${lista(t.medido)}<h3>Lo que viene</h3>${lista(t.viene)}<h3>Límite de este caso</h3><p>${citar(t.limite)}</p>`;
}
