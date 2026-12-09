/** Reglas para quedarnos solo con vacantes de San Juan del Río, Qro. */

export const UBICACION_SJR = "San Juan del Río, Querétaro";

// "San Juan del Río", "Sn Juan del Rio", "SJR", "S.J.R."
const SJR = /s(a)?n\.?\s*juan\s+del\s+r[ií]o|\bs\.?\s?j\.?\s?r\b\.?/i;

// Otras ciudades que suelen aparecer en grupos de empleo de la región.
const OTRAS_CIUDADES =
  /quer[eé]taro capital|ciudad de quer[eé]taro|\bel marqu[eé]s\b|corregidora|tequisquiapan|pedro escobedo|amealco|colón|ezequiel montes|cadereyta|polotitl[aá]n|palmillas|celaya|quer[eé]taro,? qro\b|\bcdmx\b|ciudad de m[eé]xico|toluca|aculco|huichapan|nopala/i;

export const mencionaSJR = (texto: string) => SJR.test(texto);

/**
 * Para texto libre (Facebook):
 * - Menciona SJR → se acepta (aunque mencione otra ciudad, p. ej. "SJR y Tequis").
 * - Menciona otra ciudad y no SJR → se descarta.
 * - No menciona ninguna → se acepta, porque solo se leen grupos de SJR.
 */
export function esVacanteDeSJR(texto: string): boolean {
  if (mencionaSJR(texto)) return true;
  return !OTRAS_CIUDADES.test(texto);
}
