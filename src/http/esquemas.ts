import { z } from "zod";
import { JORNADAS, ROLES } from "../dominio/catalogos.js";
import { normalizarHabilidades } from "../dominio/habilidades.js";

const textoOpcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((s) => s || undefined)
    .optional();

const listaHabilidades = z
  .array(z.string().max(60))
  .max(30, "Máximo 30 habilidades")
  .transform(normalizarHabilidades);

/** Acepta `?habilidades=a,b` y `?habilidades=a&habilidades=b`. */
const habilidadesQuery = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((v) => normalizarHabilidades((Array.isArray(v) ? v : (v ?? "").split(",")).slice(0, 10)));

export const esquemaRegistro = z.object({
  rol: z.enum(ROLES),
  nombre: z.string().trim().min(2, "Escribe tu nombre").max(120),
  email: z.email("Escribe un correo válido").trim().toLowerCase(),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres").max(200),
});
export type DatosRegistro = z.infer<typeof esquemaRegistro>;

export const esquemaLogin = z.object({
  email: z.string().trim().toLowerCase(),
  password: z.string(),
});

export const esquemaFiltros = z.object({
  q: textoOpcional(100),
  habilidades: habilidadesQuery,
  jornada: z.enum(JORNADAS).optional().catch(undefined),
  fuente: textoOpcional(30),
  pagina: z.coerce.number().int().min(1).max(500).catch(1),
});
export type FiltrosVacantes = z.infer<typeof esquemaFiltros>;

export const esquemaId = z.coerce.number().int().positive();

export const esquemaPerfil = z.object({
  nombre: z.string().trim().min(2).max(120),
  carrera: z.string().trim().max(120),
  escuela: z.string().trim().max(120),
  semestre: z.coerce.number().int().min(1).max(14).nullable().optional(),
  habilidades: listaHabilidades,
  disponibilidad: z.enum(JORNADAS).nullable().optional(),
  resumen: textoOpcional(1000),
  telefono: textoOpcional(20),
});
export type DatosPerfil = z.infer<typeof esquemaPerfil>;

export const esquemaVacanteEmpresa = z.object({
  titulo: z.string().trim().min(3, "Escribe el puesto").max(120),
  descripcion: z.string().trim().min(20, "Describe la vacante en al menos 20 caracteres").max(5000),
  salario: textoOpcional(80),
  ubicacion: textoOpcional(120),
  jornada: z.enum(JORNADAS),
  habilidades: listaHabilidades,
  contacto: z.string().trim().min(3, "Indica cómo postularse").max(200),
});
export type DatosVacanteEmpresa = z.infer<typeof esquemaVacanteEmpresa>;
