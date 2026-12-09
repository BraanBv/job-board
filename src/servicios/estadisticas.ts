import { prisma } from "../db.js";
import { listarHabilidades } from "./habilidades.js";

const HABILIDADES_DESTACADAS = 8;

export interface Estadisticas {
  total: number;
  porFuente: Record<string, number>;
  /** Última vez que un scraper confirmó una vacante; null si aún no hay datos. */
  actualizadoEn: Date | null;
  habilidadesTop: string[];
}

/** Números reales para la portada: cuántas vacantes hay, de dónde vienen y qué piden. */
export async function obtenerEstadisticas(): Promise<Estadisticas> {
  const [grupos, ultima, habilidades] = await Promise.all([
    prisma.vacante.groupBy({ by: ["fuente"], _count: { _all: true } }),
    prisma.vacante.aggregate({ _max: { vistaEn: true } }),
    listarHabilidades(),
  ]);

  const porFuente = Object.fromEntries(grupos.map((g) => [g.fuente, g._count._all]));
  return {
    total: Object.values(porFuente).reduce((suma, n) => suma + n, 0),
    porFuente,
    actualizadoEn: ultima._max.vistaEn,
    habilidadesTop: habilidades.slice(0, HABILIDADES_DESTACADAS),
  };
}
