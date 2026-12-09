/** Etiquetas legibles para los valores que maneja la API. */

export const JORNADAS = {
  "medio-tiempo": "Medio tiempo",
  "tiempo-completo": "Tiempo completo",
  "fines-de-semana": "Fines de semana",
};

export const FUENTES = {
  computrabajo: "Computrabajo",
  facebook: "Facebook",
  plataforma: "Publicada aquí",
};

export const nombreFuente = (fuente) => FUENTES[fuente] ?? fuente;
