/** Valores cerrados que comparten la API, la base de datos y el front-end. */

export const ROLES = ["estudiante", "empresa"] as const;
export type Rol = (typeof ROLES)[number];

export const JORNADAS = ["medio-tiempo", "tiempo-completo", "fines-de-semana"] as const;
export type Jornada = (typeof JORNADAS)[number];

/**
 * Las vacantes scrapeadas no traen jornada como campo; se reconocen por
 * estas frases en el título o la descripción.
 */
export const FRASES_JORNADA: Record<Jornada, string[]> = {
  "medio-tiempo": ["medio tiempo", "part time", "medio turno"],
  "tiempo-completo": ["tiempo completo", "full time"],
  "fines-de-semana": ["fines de semana", "fin de semana", "sábado y domingo"],
};

/** Fuente que se asigna a las vacantes publicadas por empresas registradas. */
export const FUENTE_PLATAFORMA = "plataforma";
