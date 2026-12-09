import bcrypt from "bcryptjs";
import { prisma } from "../db.js";
import type { Rol } from "../dominio/catalogos.js";
import { HttpError, noEncontrado } from "../http/errores.js";
import type { DatosRegistro } from "../http/esquemas.js";

const RONDAS_BCRYPT = 10;

export interface UsuarioPublico {
  id: number;
  nombre: string;
  email: string;
  rol: Rol;
}

const aPublico = (u: { id: number; nombre: string; email: string; rol: string }): UsuarioPublico => ({
  id: u.id,
  nombre: u.nombre,
  email: u.email,
  rol: u.rol as Rol,
});

/** Crea la cuenta y, según el rol, su perfil de estudiante o su empresa. */
export async function registrar(datos: DatosRegistro): Promise<UsuarioPublico> {
  const existe = await prisma.usuario.findUnique({ where: { email: datos.email } });
  if (existe) throw new HttpError(409, "Ya existe una cuenta con ese correo");

  const usuario = await prisma.usuario.create({
    data: {
      email: datos.email,
      nombre: datos.nombre,
      rol: datos.rol,
      passwordHash: await bcrypt.hash(datos.password, RONDAS_BCRYPT),
      ...(datos.rol === "estudiante"
        ? { perfil: { create: {} } }
        : { empresa: { create: { nombre: datos.nombre } } }),
    },
  });
  return aPublico(usuario);
}

/** Mismo mensaje si el correo no existe o la contraseña falla, para no revelar cuentas. */
export async function autenticar(email: string, password: string): Promise<UsuarioPublico> {
  const usuario = await prisma.usuario.findUnique({ where: { email } });
  const valida = usuario ? await bcrypt.compare(password, usuario.passwordHash) : false;
  if (!usuario || !valida) throw new HttpError(401, "Correo o contraseña incorrectos");
  return aPublico(usuario);
}

export async function obtenerUsuario(id: number): Promise<UsuarioPublico> {
  const usuario = await prisma.usuario.findUnique({ where: { id } });
  if (!usuario) throw noEncontrado("Usuario");
  return aPublico(usuario);
}
