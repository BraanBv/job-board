import { prisma } from "../db.js";
import { habilidadesATexto, textoAHabilidades } from "../dominio/habilidades.js";
import { noEncontrado } from "../http/errores.js";
import type { DatosPerfil } from "../http/esquemas.js";

export async function obtenerPerfil(usuarioId: number) {
  const usuario = await prisma.usuario.findUnique({
    where: { id: usuarioId },
    include: { perfil: true },
  });
  if (!usuario) throw noEncontrado("Usuario");

  const p = usuario.perfil;
  return {
    nombre: usuario.nombre,
    email: usuario.email,
    carrera: p?.carrera ?? "",
    escuela: p?.escuela ?? "",
    semestre: p?.semestre ?? null,
    habilidades: textoAHabilidades(p?.habilidades),
    disponibilidad: p?.disponibilidad ?? null,
    resumen: p?.resumen ?? null,
    telefono: p?.telefono ?? null,
  };
}

export async function guardarPerfil(usuarioId: number, datos: DatosPerfil) {
  const perfil = {
    carrera: datos.carrera,
    escuela: datos.escuela,
    semestre: datos.semestre ?? null,
    habilidades: habilidadesATexto(datos.habilidades),
    disponibilidad: datos.disponibilidad ?? null,
    resumen: datos.resumen ?? null,
    telefono: datos.telefono ?? null,
  };

  await prisma.usuario.update({
    where: { id: usuarioId },
    data: {
      nombre: datos.nombre,
      perfil: { upsert: { create: perfil, update: perfil } },
    },
  });
  return obtenerPerfil(usuarioId);
}
