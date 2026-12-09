import { randomUUID } from "node:crypto";
import { prisma } from "../db.js";
import { FUENTE_PLATAFORMA } from "../dominio/catalogos.js";
import { habilidadesATexto } from "../dominio/habilidades.js";
import { HttpError, noEncontrado } from "../http/errores.js";
import type { DatosVacanteEmpresa } from "../http/esquemas.js";
import { detectarHabilidades } from "../scrapers/habilidades.js";
import { aDetalle, type VacanteDetalle } from "./vacantes.js";

const UBICACION_POR_DEFECTO = "San Juan del Río, Qro.";

async function empresaDe(usuarioId: number) {
  const empresa = await prisma.empresa.findUnique({ where: { usuarioId } });
  if (!empresa) throw new HttpError(403, "Tu cuenta no tiene una empresa asociada");
  return empresa;
}

/** Campos comunes a crear y editar. Suma las habilidades que se detectan en el texto. */
function datosVacante(datos: DatosVacanteEmpresa) {
  const detectadas = detectarHabilidades(`${datos.titulo} ${datos.descripcion}`);
  return {
    titulo: datos.titulo,
    descripcion: datos.descripcion,
    salario: datos.salario ?? null,
    ubicacion: datos.ubicacion ?? UBICACION_POR_DEFECTO,
    jornada: datos.jornada,
    contacto: datos.contacto,
    habilidades: habilidadesATexto([...datos.habilidades, ...detectadas]),
  };
}

async function vacantePropia(usuarioId: number, vacanteId: number) {
  const empresa = await empresaDe(usuarioId);
  const vacante = await prisma.vacante.findFirst({ where: { id: vacanteId, empresaId: empresa.id } });
  if (!vacante) throw noEncontrado("Vacante");
  return vacante;
}

export async function listarVacantesDeEmpresa(usuarioId: number): Promise<VacanteDetalle[]> {
  const empresa = await empresaDe(usuarioId);
  const vacantes = await prisma.vacante.findMany({
    where: { empresaId: empresa.id },
    orderBy: { creadaEn: "desc" },
  });
  return vacantes.map(aDetalle);
}

export async function publicarVacante(
  usuarioId: number,
  datos: DatosVacanteEmpresa,
): Promise<VacanteDetalle> {
  const empresa = await empresaDe(usuarioId);
  const vacante = await prisma.vacante.create({
    data: {
      ...datosVacante(datos),
      fuente: FUENTE_PLATAFORMA,
      idExterno: randomUUID(),
      url: "", // se calcula al exponerla; ver aPublica()
      empresa: empresa.nombre,
      empresaId: empresa.id,
    },
  });
  return aDetalle(vacante);
}

export async function editarVacante(
  usuarioId: number,
  vacanteId: number,
  datos: DatosVacanteEmpresa,
): Promise<VacanteDetalle> {
  await vacantePropia(usuarioId, vacanteId);
  const vacante = await prisma.vacante.update({ where: { id: vacanteId }, data: datosVacante(datos) });
  return aDetalle(vacante);
}

export async function eliminarVacante(usuarioId: number, vacanteId: number): Promise<void> {
  await vacantePropia(usuarioId, vacanteId);
  await prisma.vacante.delete({ where: { id: vacanteId } });
}
