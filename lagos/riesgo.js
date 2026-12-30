"use strict";
// Qué se midió, quién puede estar expuesto y qué daño puede causar. Las fuentes están en conjunto.js.
const EXPL = "Quienes se bañan, pescan o toman agua del lago, los animales que beben en la orilla y la vida del propio lago. Este mapa no cuenta personas.";
const RIESGO = {
  t: {n: "Transparencia", rotulo: "Señal", corto: "Un agua menos transparente no es tóxica por sí sola. Puede avisar que hay más algas, y algunas producen toxinas.", medido: "Hasta qué profundidad se ve un disco blanco, en pocas visitas al año.", dano: "Cuando el agua pierde transparencia por algas, llega menos luz al fondo y puede faltar oxígeno. Si las algas son cianobacterias, el contacto puede irritar la piel y los ojos, y tragar agua puede enfermar a personas y animales.", no: "Por qué el agua está turbia. Puede ser por algas, barro o su color natural. Tampoco dice si es seguro bañarse.", f: [DOC.cdc_alga]},
  p: {n: "Fósforo total", corto: "No es tóxico en estas cantidades. En exceso alimenta algas y cianobacterias, y algunas producen toxinas.", medido: "El fósforo total en el agua de cada lago, en pocas visitas al año.", dano: "Con mucho fósforo el lago se llena de algas y pierde oxígeno, y mueren peces. Las cianobacterias pueden irritar la piel y los ojos, y tragar esa agua puede enfermar a personas y mascotas.", no: "Que haya algas tóxicas en un lago. Para eso hay que buscarlas en el agua, y este registro no lo trae. Tampoco dice de dónde viene el fósforo.", f: [DOC.cdc_alga]},
};
for (const r of Object.values(RIESGO)) r.expuesto = EXPL;
