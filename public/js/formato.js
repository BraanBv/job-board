/** Formato de textos que vienen de fuentes externas. */

const LOCALE = "es-MX";
const LETRAS = /\p{L}/gu;
const MAYUSCULAS = /\p{Lu}/gu;

/** Nombres propios que deben conservar su forma al bajar mayúsculas. */
const NOMBRES_PROPIOS = [
  [/\bsan juan del r[ií]o\b/giu, "San Juan del Río"],
  [/\bquer[eé]taro\b/giu, "Querétaro"],
  [/\bsjr\b/giu, "SJR"],
  [/\brh\b/giu, "RH"],
];

/**
 * "VACANTE DISPONIBLE EN SAN JUAN DEL RIO" -> "Vacante disponible en San Juan del Río".
 * Solo actúa si casi todo el texto está en mayúsculas; los títulos mixtos se respetan.
 */
export function suavizarMayusculas(texto) {
  const letras = texto.match(LETRAS) ?? [];
  const mayusculas = texto.match(MAYUSCULAS) ?? [];
  if (letras.length < 6 || mayusculas.length / letras.length < 0.7) return texto;

  let resultado = texto
    .toLocaleLowerCase(LOCALE)
    .replace(/(^|[.!?¡¿]\s*)(\p{L})/gu, (_, previo, letra) => previo + letra.toLocaleUpperCase(LOCALE));
  for (const [patron, reemplazo] of NOMBRES_PROPIOS) {
    resultado = resultado.replace(patron, reemplazo);
  }
  return resultado;
}

/** Inicial para el monograma de la empresa. */
export function inicial(texto) {
  const letra = (texto ?? "").match(/\p{L}|\p{N}/u)?.[0];
  return letra ? letra.toLocaleUpperCase(LOCALE) : "·";
}
