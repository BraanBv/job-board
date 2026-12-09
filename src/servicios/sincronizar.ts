import { prisma } from "../db.js";
import type { Scraper, VacanteScrapeada } from "../scrapers/tipos.js";

export interface Resultado {
  fuente: string;
  encontradas: number;
  nuevas: number;
  actualizadas: number;
  eliminadas: number;
  error?: string;
}

const datosListado = (v: VacanteScrapeada) => ({
  titulo: v.titulo,
  url: v.url,
  empresa: v.empresa ?? null,
  ubicacion: v.ubicacion ?? null,
  salario: v.salario ?? null,
  publicada: v.publicada ?? null,
});

/**
 * Corre un scraper y deja la base de datos igual a lo que hay publicado:
 * crea las vacantes nuevas, actualiza las existentes y borra las cubiertas.
 */
export async function sincronizar(scraper: Scraper): Promise<Resultado> {
  const inicio = new Date();
  const resultado: Resultado = {
    fuente: scraper.fuente,
    encontradas: 0,
    nuevas: 0,
    actualizadas: 0,
    eliminadas: 0,
  };

  let vacantes: VacanteScrapeada[];
  try {
    vacantes = await scraper.obtener();
  } catch (err) {
    // Si la fuente falla no borramos nada: no sabemos qué sigue publicado.
    return { ...resultado, error: (err as Error).message };
  }
  resultado.encontradas = vacantes.length;

  const existentes = new Set(
    (
      await prisma.vacante.findMany({
        where: { fuente: scraper.fuente, idExterno: { in: vacantes.map((v) => v.idExterno) } },
        select: { idExterno: true },
      })
    ).map((v) => v.idExterno),
  );

  for (let vacante of vacantes) {
    if (existentes.has(vacante.idExterno)) {
      await prisma.vacante.update({
        where: { fuente_idExterno: { fuente: scraper.fuente, idExterno: vacante.idExterno } },
        data: { ...datosListado(vacante), vistaEn: inicio },
      });
      resultado.actualizadas++;
      continue;
    }

    if (scraper.completarDetalle) {
      try {
        vacante = await scraper.completarDetalle(vacante);
      } catch (err) {
        console.warn(`[${scraper.fuente}] sin detalle para ${vacante.url}: ${(err as Error).message}`);
      }
    }

    await prisma.vacante.create({
      data: {
        ...datosListado(vacante),
        fuente: scraper.fuente,
        idExterno: vacante.idExterno,
        descripcion: vacante.descripcion ?? null,
        habilidades: (vacante.habilidades ?? []).join(","),
        creadaEn: inicio,
        vistaEn: inicio,
      },
    });
    resultado.nuevas++;
  }

  // Limpieza de vacantes cubiertas.
  if (scraper.vigencia.tipo === "desaparece") {
    // Solo si la corrida trajo algo; un listado vacío suele ser un bloqueo, no "cero vacantes".
    if (vacantes.length > 0) {
      const { count } = await prisma.vacante.deleteMany({
        where: { fuente: scraper.fuente, vistaEn: { lt: inicio } },
      });
      resultado.eliminadas = count;
    }
  } else {
    const limite = new Date(inicio.getTime() - scraper.vigencia.dias * 24 * 60 * 60 * 1000);
    const { count } = await prisma.vacante.deleteMany({
      where: { fuente: scraper.fuente, creadaEn: { lt: limite } },
    });
    resultado.eliminadas = count;
  }

  return resultado;
}
