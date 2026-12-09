/**
 * Detecta habilidades en un texto libre (útil para Facebook, donde no hay
 * campo de habilidades). Amplía la lista según lo que pidan las vacantes.
 */
const CATALOGO: Record<string, RegExp> = {
  excel: /\bexcel\b/i,
  "microsoft office": /\b(office|paqueter[ií]a office|word)\b/i,
  inglés: /\bingl[eé]s\b/i,
  ventas: /\bventas?\b|\bvendedor/i,
  "atención al cliente": /atenci[oó]n (al|a) cliente/i,
  "licencia de manejo": /licencia (de )?manejo|licencia vigente/i,
  montacargas: /montacargas/i,
  soldadura: /\bsoldad(ura|or)/i,
  "control de calidad": /control de calidad|inspector de calidad/i,
  almacén: /\balmac[eé]n|almacenista/i,
  contabilidad: /contab(le|ilidad)|contador/i,
  programación: /programaci[oó]n|programador|desarrollador/i,
  autocad: /autocad/i,
  "mantenimiento industrial": /mantenimiento (industrial|el[eé]ctrico|mec[aá]nico)/i,
  electricidad: /\belectricista|el[eé]ctric[oa]\b/i,
  producción: /operador(a)? de producci[oó]n|ayudante general/i,
  cocina: /\bcocin(a|ero|era)\b/i,
  limpieza: /\blimpieza\b|intendencia/i,
  "recursos humanos": /recursos humanos|\brrhh\b|reclutamiento/i,
};

/** Nombres de las habilidades que se saben detectar (sugerencias en la interfaz). */
export const HABILIDADES_CONOCIDAS = Object.keys(CATALOGO);

export function detectarHabilidades(texto: string): string[] {
  return Object.entries(CATALOGO)
    .filter(([, regex]) => regex.test(texto))
    .map(([nombre]) => nombre);
}
