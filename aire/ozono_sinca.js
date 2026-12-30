// Calcula el ozono de cada estación desde la página del SINCA. Se pega en la consola del navegador, abierta en sinca.mma.gob.cl.
// Para cada hora usa el dato validado y, si no existe, el preliminar o el no validado. Las 8 horas piden 6 con dato, el día 18 ventanas y el año 274 días.
// El valor del año es el percentil 99 de los máximos diarios, k = 0,99 n al entero más próximo, como en el decreto 112 de 2002.
const leer = txt => {
  const H = new Map();
  for (const l of txt.split("\n").slice(1)) {
    const p = l.split(";"); if (p.length < 5 || !/^\d{6}$/.test(p[0])) continue;
    const k = [2, 3, 4].find(i => p[i] !== ""); if (!k) continue; const v = parseFloat(p[k].replace(",", ".")); if (!(v >= 0 && v < 500)) continue;
    const a = +p[0].slice(0, 2), y = a > 69 ? 1900 + a : 2000 + a; H.set(Date.UTC(y, +p[0].slice(2, 4) - 1, +p[0].slice(4, 6), +p[1].slice(0, 2)) / 36e5, [v, k]);
  }
  return H;
};
const resumir = H => {
  const t = [...H.keys()].sort((a, b) => a - b), A = {}; if (!t.length) return A;
  for (let d = Math.floor(t[0] / 24); d <= Math.floor(t.at(-1) / 24); d++) {
    let ventanas = 0, max = -1, horas = 0, val = 0;
    for (let h = d * 24; h < d * 24 + 24; h++) {
      let s = 0, n = 0; for (let j = 0; j < 8; j++) {const q = H.get(h - j); if (q) {s += q[0]; n++}} if (n >= 6) {ventanas++; max = Math.max(max, s / n)}
      const q = H.get(h); if (q) {horas++; val += q[1] === 2}
    }
    if (ventanas >= 18) (A[new Date(d * 864e5).getUTCFullYear()] ??= []).push([max, val * 2 >= horas]);
  }
  return Object.fromEntries(Object.entries(A).filter(([, v]) => v.length >= 274).map(([y, v]) => {const o = v.map(q => q[0]).sort((a, b) => a - b), n = o.length; return [y, {percentil99: o[Math.round(.99 * n) - 1], promedio: o.reduce((a, b) => a + b) / n, dias61: o.filter(q => q >= 61).length, validado: v.filter(q => q[1]).length * 2 >= n}]}));
};
const ozono = async (macropath, desde, hasta) => resumir(leer(await fetch(`/cgi-bin/APUB-MMA/apub.tsindico2.cgi?outtype=xcl&macro=${macropath}//0008.horario.horario.ic&from=${desde}&to=${hasta}&path=/usr/airviro/data/CONAMA/&lang=esp&rsrc=&macropath=`).then(r => r.text())));
// Ejemplo, El Bosque: console.table(await ozono("./RM/D17/Cal/0008", "970401", "261229"));
// Los años con percentil99 / promedio mayor que 3,3 se descartan.
