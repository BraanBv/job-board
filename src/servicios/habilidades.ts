import { prisma } from "../db.js";
import { textoAHabilidades } from "../dominio/habilidades.js";
import { HABILIDADES_CONOCIDAS } from "../scrapers/habilidades.js";

const MAX_SUGERENCIAS = 200;

/**
 * Habilidades para autocompletar: las que piden las vacantes actuales,
 * ordenadas por frecuencia, más las del catálogo del detector.
 */
export async function listarHabilidades(): Promise<string[]> {
  const filas = await prisma.vacante.findMany({
    where: { habilidades: { not: "" } },
    select: { habilidades: true },
  });

  const frecuencia = new Map<string, number>();
  for (const { habilidades } of filas) {
    for (const h of textoAHabilidades(habilidades)) {
      frecuencia.set(h, (frecuencia.get(h) ?? 0) + 1);
    }
  }
  for (const h of HABILIDADES_CONOCIDAS) {
    if (!frecuencia.has(h)) frecuencia.set(h, 0);
  }

  return [...frecuencia.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "es"))
    .slice(0, MAX_SUGERENCIAS)
    .map(([h]) => h);
}
