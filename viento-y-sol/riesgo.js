"use strict";
// Qué se midió, quién puede estar expuesto y qué daño puede causar. Las fuentes están en conjunto.js.
const RIESGO = {
  crecimiento: {n: "Viento y sol", rotulo: "Efectos", corto: "Producir con viento y sol no contamina el aire. Sus efectos son locales, sobre vecinos, suelo y fauna.",
    medido: "La cantidad de centrales, su potencia y el año en que partieron. No es una medición de contaminación.", expuesto: "Quienes viven al lado de un parque eólico, los suelos que quedan bajo los paneles, y las aves y murciélagos que vuelan entre las aspas.",
    dano: "El ruido de las aspas puede molestar. Los choques matan aves y murciélagos. Ocupar suelo agrícola quita superficie de cultivo. A cambio, cada megawatt hora que reemplaza carbón o petróleo evita humo y gases.", no: "No compara el daño evitado con el daño local, y no dice si una central está bien o mal ubicada.", f: [DOC.oms_ruido]},
  vecinos: {n: "Ruido de los aerogeneradores", corto: "El ruido constante puede molestar. Estar cerca no prueba que haya ruido sobre la norma.",
    medido: "La distancia entre los aerogeneradores y las zonas donde vive gente. El ruido no está medido en este mapa.", expuesto: () => {const q = DATA.suma[DATA.distancias.indexOf(2000)]; return `Entre ${GENTE(q[0])} y ${GENTE(q[2])} personas viven a menos de 2 kilómetros de un aerogenerador, según el Censo 2024.`},
    dano: "La Organización Mundial de la Salud incluyó en 2018 a los aerogeneradores en sus guías de ruido. Recomienda, con evidencia limitada, no pasar de 45 decibeles promedio del día completo. El efecto que sí encontró es la molestia. Sobre el sueño, los seis estudios que revisó no coincidían.", no: "Cuánto ruido llega a cada casa. Eso depende del modelo, el viento, el relieve y la hora, y se comprueba midiendo en el lugar.", f: [DOC.oms_ruido, DOC.censo]},
  suelo: {n: "Suelo bajo los paneles", rotulo: "Efectos", corto: "Aquí no hay un contaminante. Lo que está en juego es el suelo que deja de cultivarse mientras hay paneles.",
    medido: "Las hectáreas de paneles y la clase del suelo que hay debajo.", expuesto: "La agricultura de cada zona. Las clases I a III son las mejores para cultivar.",
    dano: "La superficie queda sin su cultivo mientras funciona la central.", no: "Si ese suelo se estaba cultivando antes, ni si quedará en buen estado después.", f: [["Capacidad de uso del suelo, estudios agrológicos de Ciren", "https://www.ciren.cl/"]]},
};
