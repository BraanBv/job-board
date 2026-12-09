/**
 * Las habilidades se guardan en SQLite como texto separado por comas
 * ("excel,inglés"). Estas funciones son la única puerta de entrada y salida
 * de ese formato.
 */

/** "  Atención   al Cliente " -> "atención al cliente". Quita comas para no romper el CSV. */
export function normalizarHabilidad(habilidad: string): string {
  return habilidad.replace(/,/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
}

/** Normaliza, quita vacías y duplicadas, conservando el orden. */
export function normalizarHabilidades(habilidades: readonly string[]): string[] {
  return [...new Set(habilidades.map(normalizarHabilidad).filter(Boolean))];
}

export function habilidadesATexto(habilidades: readonly string[]): string {
  return normalizarHabilidades(habilidades).join(",");
}

export function textoAHabilidades(texto: string | null | undefined): string[] {
  return texto ? texto.split(",").filter(Boolean) : [];
}
