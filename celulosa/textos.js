"use strict";
// Textos y colores. Las cifras se calculan en app.js desde los datos.
const LADO = [{n: "Río arriba de la planta", c: "#1F7F78"}, {n: "Río abajo de la planta", c: "#C2412D"}, {n: "En el humedal, con mareas", c: "#7A6A9B"}];
const CISNE = "#13233A", ORO = "#8A6414";
const MEDIDAS = [
  {k: "sulfato", n: "Sulfato", u: "mg/L", tope: 42, paso: 10, dec: 1, norma: 18, e: "Sal disuelta que usan los procesos de blanqueo y tratamiento de la celulosa. También la traen las rocas, el mar y otras industrias. En este río es naturalmente muy baja."},
  {k: "conductividad", n: "Conductividad", u: "µS/cm", tope: 350, paso: 100, dec: 0, norma: 123, e: "Mide cuántas sales lleva el agua disueltas, sin decir cuáles."},
  {k: "cloruro", n: "Cloruro", u: "mg/L", tope: 36, paso: 10, dec: 1, norma: 11, e: "Una de las sales más comunes. Cerca de la costa también llega con la marea."},
];
const CARGAS = [
  {k: "sulfato", n: "Sulfato"}, {k: "cloruro", n: "Cloruro"}, {k: "solidos", n: "Sólidos suspendidos"}, {k: "fosforo", n: "Fósforo"}, {k: "nitrogeno", n: "Nitrógeno Kjeldahl"},
];
// Año decimal, rótulo corto, fecha, título, texto, fuente y enlace
const HITOS = [
  [2004.1, "Parte la planta", "Inicios de 2004", "Empieza a operar la planta de celulosa", "La Planta Valdivia, en la comuna de Mariquina, comienza a descargar al río Cruces, unos 25 kilómetros aguas arriba del humedal.", "Estudio en PLOS ONE, 2019", "https://doi.org/10.1371/journal.pone.0226331"],
  [2004.75, "", "Segundo semestre de 2004", "Los cisnes se van o mueren", "El censo mensual cae con rapidez. Desaparece el luchecillo, la planta acuática que comían. Un estudio de 2019 describe un cambio brusco en la calidad del agua, coincidente con el inicio de la planta, y dice que se planteó como la causa supuesta, sin demostrarlo.", "Estudio en PLOS ONE, 2019", "https://doi.org/10.1371/journal.pone.0226331"],
  [2013.57, "Fallo civil", "27 de julio de 2013", "Condena por daño ambiental", "El Primer Juzgado Civil de Valdivia acoge la demanda del Estado, declara el daño ambiental en el humedal y ordena repararlo.", "Sentencia, Revista de Derecho del Consejo de Defensa del Estado", "https://www.cde.cl/estudiosybiblioteca/wp-content/uploads/sites/15/2023/03/rev_30_11-responsabilidad-medioambiental.pdf"],
  [2014.05, "Mueren peces", "Enero de 2014", "Aparecen peces muertos en Rucaco", "En los días de la mortandad hubo un derrame interno de licor verde en la planta. El Estado demandó por daño ambiental. Diez años después, el Tercer Tribunal Ambiental rechazó la demanda porque no se pudo concluir que la descarga hubiera causado la muerte de los peces. El caso siguió a la Corte Suprema con el rol 37446-2024. En un proceso aparte, sobre la multa a la empresa, esa corte rechazó en 2022 los recursos de las dos partes. Dio por establecido que el derrame llegó al río con una calidad que no pudo causar esa mortandad.", "Sentencia D-41-2018 del Tercer Tribunal Ambiental", "https://3ta.cl/wp-content/uploads/2024/07/D_41_2018_sentencia.pdf"],
  [2020.37, "Récord", "Mayo de 2020", "El número más alto del registro", "La población creció casi todos los años desde 2012, hasta el máximo de mayo de 2020. Después volvió a caer.", "Censos del santuario, 2000 a 2025", "https://parqueslosrios.cl/sitio/wp-content/uploads/2026/02/Diciembre-2025.pdf"],
  [2021.4, "", "Desde 2021", "La segunda caída", "El censo baja otra vez a miles y, algunos meses, a cientos. Entre los factores que se han informado está el ataque de lobos marinos, registrado desde 2018. Este visor no permite decir cuánto pesa cada causa.", "Diario Sostenible, mayo de 2025", "https://www.diariosostenible.cl/noticia/actualidad/2025/05/revelan-cifras-de-cisnes-de-cuello-negro-muertos-en-santuario-rio-cruces"],
  [2025.08, "Norma", "31 de enero de 2025", "Entra en vigencia la norma del río", "Tras casi veinte años de trámite, y una versión de 2015 que fue anulada, la cuenca del río Valdivia tiene límites de calidad para el agua. Se sobrepasan si el percentil 75 de las muestras supera el valor en dos años seguidos, o si un año hay tres o más muestras sobre él.", "Decreto 21 de 2024, Ministerio del Medio Ambiente", "https://planesynormas.mma.gob.cl/archivos/DO_D.S._21_del_10.05.2024.pdf"],
];
const FUENTES = [
  ["Calidad de aguas superficiales, registro histórico, Dirección General de Aguas", "https://snia.mop.gob.cl/"],
  ["Informe de monitoreo de avifauna, diciembre de 2025, con el censo mensual de cisnes desde 2000", "https://parqueslosrios.cl/sitio/wp-content/uploads/2026/02/Diciembre-2025.pdf"],
  ["Emisiones a cuerpos de agua 2006 a 2024, Registro de Emisiones y Transferencias de Contaminantes, licencia CC BY", "https://datosretc.mma.gob.cl/dataset/emisiones-al-agua"],
  ["Normas de calidad de la cuenca del río Valdivia, decreto 21 de 2024", "https://planesynormas.mma.gob.cl/archivos/DO_D.S._21_del_10.05.2024.pdf"],
  ["Cambios del humedal del río Cruces y del cisne de cuello negro, PLOS ONE, 2019", "https://doi.org/10.1371/journal.pone.0226331"],
  ["Sentencia civil de 2013 por daño ambiental en el humedal", "https://www.cde.cl/estudiosybiblioteca/wp-content/uploads/sites/15/2023/03/rev_30_11-responsabilidad-medioambiental.pdf"],
  ["Causa D-41-2018, con su rol en la Corte Suprema, Tercer Tribunal Ambiental", "https://3ta.cl/demandas-de-reparacion-por-dano-ambiental/"],
  ["Fallo de la Corte Suprema de 2022 sobre la multa, rol 24812-2020, en el boletín de la Superintendencia del Medio Ambiente", "https://portal.sma.gob.cl/boletin-jurisprudencial/Boletin-jurisprudencial-20042023.pdf"],
  ["Sentencia D-41-2018 del Tercer Tribunal Ambiental, sobre los peces de 2014", "https://3ta.cl/wp-content/uploads/2024/07/D_41_2018_sentencia.pdf"],
];
