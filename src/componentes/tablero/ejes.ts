// Spec 011, AD-243. Escalas y marcas de los ejes de los gráficos del tablero, con coma decimal. Sin dependencias: el tablero no usa
// bibliotecas de gráficos (J-24).
/**
 * El paso «redondo» de un eje: la base 1, 2 o 5 por una potencia de diez que no pasa de `crudo` (0,233 da 0,2). Solo esas tres bases,
 * como las marcas de Power BI, sin el 2,5 que rotulaba «2,50», «2,75» o medios alumnos.
 */
function pasoRedondo(crudo: number): number {
  const potencia = 10 ** Math.floor(Math.log10(crudo));
  const fraccion = crudo / potencia;
  const base = fraccion >= 5 ? 5 : fraccion >= 2 ? 2 : 1;
  return Number((base * potencia).toPrecision(12));
}

export interface Eje {
  minimo: number;
  maximo: number;
  paso: number;
  marcas: number[];
}

/** Los decimales que escribe un paso: 0 con paso 2, 1 con paso 0,2 y 2 con paso 0,05. */
const decimalesDe = (paso: number): number => (String(paso).split(".")[1] ?? "").length;

/** Cada marca es `minimo + i * paso`, sin acumular el paso, para que ni los decimales ni el redondeo desparejen la rejilla. */
function marcasDe(minimo: number, maximo: number, paso: number): number[] {
  const decimales = decimalesDe(paso);
  const marcas: number[] = [];
  for (let i = 0; minimo + i * paso <= maximo + paso / 1e6; i += 1) marcas.push(Number((minimo + i * paso).toFixed(decimales)));
  return marcas;
}

/** Un eje de 0 hasta el máximo de los datos, con marcas en los enteros, como el de las columnas de Power BI. */
export function ejeDesdeCero(maximoDeLosDatos: number): Eje {
  const maximo = Math.max(maximoDeLosDatos, 1);
  // Entero de 1 o más: ninguna marca rotula un medio alumno ni una media sección.
  const paso = maximo <= 10 ? 1 : Math.max(pasoRedondo(maximo / 5), 1);
  return { minimo: 0, maximo: Math.max(maximo * 1.05, paso), paso, marcas: marcasDe(0, maximo * 1.05, paso) };
}

const cae = (valor: number, paso: number): boolean => Math.abs(valor / paso - Math.round(valor / paso)) < 1e-9;

/**
 * Un eje ajustado a los datos, que no parte de 0 sino del mínimo menos un margen, como el de las líneas y las áreas de Power BI. Con
 * `conteo` (alumnos, secciones) parte de 0 y su paso es un entero de 1 o más. Si el máximo de los datos ya cae en una marca, el eje
 * termina ahí y no sube otro tramo.
 */
export function ejeAjustado(valores: readonly number[], opciones: { conteo?: boolean } = {}): Eje {
  const minimoDeDatos = Math.min(...valores);
  const maximoDeDatos = Math.max(...valores);
  const rango = maximoDeDatos - minimoDeDatos;
  const margen = rango > 0 ? rango * 0.15 : Math.max(Math.abs(maximoDeDatos) * 0.15, 0.2);
  // El paso sale del tramo que de verdad se dibuja: con `conteo` es de 0 hasta el máximo más un margen, no el rango de los datos
  // (30 y 28 darían 31 marcas de 1 en 1).
  const crudo = opciones.conteo ? Math.max(maximoDeDatos + margen, 0) / 4 : (rango + 2 * margen) / 4;
  const paso = opciones.conteo ? Math.max(pasoRedondo(crudo), 1) : pasoRedondo(crudo);
  const minimo = opciones.conteo ? 0 : Math.floor((minimoDeDatos - margen) / paso) * paso;
  const tope = cae(maximoDeDatos, paso) ? maximoDeDatos : Math.ceil((maximoDeDatos + margen) / paso) * paso;
  // Con todos los datos en 0 el tope cae sobre el mínimo: un tramo más evita un eje sin alto.
  const maximo = tope > minimo ? tope : minimo + paso;
  const decimales = decimalesDe(paso);
  return { minimo: Number(minimo.toFixed(decimales)), maximo: Number(maximo.toFixed(decimales)), paso, marcas: marcasDe(minimo, maximo, paso) };
}

/** El texto de una marca con los decimales de su paso y coma decimal: «3,2» con paso 0,2 y «20» con paso 10. */
export function textoDeMarca(valor: number, paso: number): string {
  return valor.toFixed(decimalesDe(paso)).replace(".", ",");
}

/**
 * Parte un nombre en hasta dos líneas de `maximo` caracteres, cortando con puntos suspensivos lo que sobra. El nombre completo va
 * aparte, en el título del elemento y en la tabla para el lector de pantalla.
 */
export function enDosLineas(texto: string, maximo: number): [string, string?] {
  if (texto.length <= maximo) return [texto];
  const palabras = texto.split(" ");
  let primera = "";
  let i = 0;
  while (i < palabras.length && `${primera} ${palabras[i]}`.trim().length <= maximo) {
    primera = `${primera} ${palabras[i]}`.trim();
    i += 1;
  }
  if (primera === "") return [`${texto.slice(0, Math.max(maximo - 1, 1))}…`];
  const resto = palabras.slice(i).join(" ");
  return [primera, resto.length <= maximo ? resto : `${resto.slice(0, Math.max(maximo - 1, 1)).trimEnd()}…`];
}
