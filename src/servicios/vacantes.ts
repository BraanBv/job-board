import type { Prisma, Vacante } from "@prisma/client";
import { prisma } from "../db.js";
import { FRASES_JORNADA, FUENTE_PLATAFORMA, type Jornada } from "../dominio/catalogos.js";
import { textoAHabilidades } from "../dominio/habilidades.js";
import { noEncontrado } from "../http/errores.js";
import type { FiltrosVacantes } from "../http/esquemas.js";

export const POR_PAGINA = 20;

/** Lo que la API expone de una vacante. */
export interface VacantePublica {
  id: number;
  fuente: string;
  titulo: string;
  empresa: string | null;
  ubicacion: string | null;
  salario: string | null;
  habilidades: string[];
  url: string;
  publicada: string | null;
  jornada: string | null;
  creadaEn: Date;
}

export interface VacanteDetalle extends VacantePublica {
  descripcion: string | null;
  contacto: string | null;
}

export interface VacanteRecomendada extends VacantePublica {
  coincidencias: string[];
}

/** Las vacantes de la plataforma no tienen URL externa: se ven en nuestra página de detalle. */
const urlDe = (v: Vacante) => (v.fuente === FUENTE_PLATAFORMA ? `/vacante?id=${v.id}` : v.url);

export function aPublica(v: Vacante): VacantePublica {
  return {
    id: v.id,
    fuente: v.fuente,
    titulo: v.titulo,
    empresa: v.empresa,
    ubicacion: v.ubicacion,
    salario: v.salario,
    habilidades: textoAHabilidades(v.habilidades),
    url: urlDe(v),
    publicada: v.publicada,
    jornada: v.jornada,
    creadaEn: v.creadaEn,
  };
}

export function aDetalle(v: Vacante): VacanteDetalle {
  return { ...aPublica(v), descripcion: v.descripcion, contacto: v.contacto };
}

function condicionJornada(jornada: Jornada): Prisma.VacanteWhereInput {
  return {
    OR: [
      { jornada },
      ...FRASES_JORNADA[jornada].flatMap((frase) => [
        { titulo: { contains: frase } },
        { descripcion: { contains: frase } },
      ]),
    ],
  };
}

function construirWhere(f: FiltrosVacantes): Prisma.VacanteWhereInput {
  const condiciones: Prisma.VacanteWhereInput[] = f.habilidades.map((h) => ({
    habilidades: { contains: h },
  }));

  if (f.q) {
    condiciones.push({
      OR: [
        { titulo: { contains: f.q } },
        { descripcion: { contains: f.q } },
        { empresa: { contains: f.q } },
        { habilidades: { contains: f.q.toLowerCase() } },
      ],
    });
  }
  if (f.jornada) condiciones.push(condicionJornada(f.jornada));

  return { fuente: f.fuente, AND: condiciones };
}

export async function buscarVacantes(filtros: FiltrosVacantes) {
  const where = construirWhere(filtros);
  const [total, vacantes] = await prisma.$transaction([
    prisma.vacante.count({ where }),
    prisma.vacante.findMany({
      where,
      orderBy: [{ creadaEn: "desc" }, { id: "desc" }],
      skip: (filtros.pagina - 1) * POR_PAGINA,
      take: POR_PAGINA,
    }),
  ]);

  return {
    datos: vacantes.map(aPublica),
    total,
    pagina: filtros.pagina,
    paginas: Math.max(1, Math.ceil(total / POR_PAGINA)),
  };
}

export async function obtenerVacante(id: number): Promise<VacanteDetalle> {
  const vacante = await prisma.vacante.findUnique({ where: { id } });
  if (!vacante) throw noEncontrado("Vacante");
  return aDetalle(vacante);
}

/**
 * Qué tan bien encaja una vacante con un estudiante: una unidad por
 * habilidad en común, más una si la jornada coincide con su disponibilidad.
 */
export function puntuar(
  vacante: { habilidades: string[]; jornada: string | null },
  perfil: { habilidades: string[]; disponibilidad: string | null },
): { puntaje: number; coincidencias: string[] } {
  const delPerfil = new Set(perfil.habilidades);
  const coincidencias = vacante.habilidades.filter((h) => delPerfil.has(h));
  const bonoJornada = perfil.disponibilidad && vacante.jornada === perfil.disponibilidad ? 1 : 0;
  return { puntaje: coincidencias.length + bonoJornada, coincidencias };
}

const MAX_CANDIDATAS = 300;

export async function recomendarVacantes(usuarioId: number, limite = 6): Promise<VacanteRecomendada[]> {
  const perfil = await prisma.perfilEstudiante.findUnique({ where: { usuarioId } });
  const habilidades = textoAHabilidades(perfil?.habilidades);
  if (!perfil || habilidades.length === 0) return [];

  const candidatas = await prisma.vacante.findMany({
    where: { OR: habilidades.map((h) => ({ habilidades: { contains: h } })) },
    orderBy: { creadaEn: "desc" },
    take: MAX_CANDIDATAS,
  });

  const datosPerfil = { habilidades, disponibilidad: perfil.disponibilidad };
  return candidatas
    .map((v) => {
      const publica = aPublica(v);
      return { publica, ...puntuar(publica, datosPerfil) };
    })
    .filter((r) => r.coincidencias.length > 0)
    .sort((a, b) => b.puntaje - a.puntaje)
    .slice(0, limite)
    .map((r) => ({ ...r.publica, coincidencias: r.coincidencias }));
}
