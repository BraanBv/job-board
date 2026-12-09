import type { CookieOptions, RequestHandler, Response } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { ROLES, type Rol } from "../dominio/catalogos.js";
import { HttpError } from "./errores.js";

export interface Sesion {
  usuarioId: number;
  rol: Rol;
}

declare global {
  namespace Express {
    interface Request {
      sesion?: Sesion;
    }
  }
}

const opcionesCookie: CookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: config.produccion,
  path: "/",
};

export function iniciarSesion(res: Response, sesion: Sesion): void {
  const token = jwt.sign({ rol: sesion.rol }, config.sesion.secreto, {
    subject: String(sesion.usuarioId),
    expiresIn: `${config.sesion.duracionDias}d`,
  });
  res.cookie(config.sesion.nombreCookie, token, {
    ...opcionesCookie,
    maxAge: config.sesion.duracionDias * 24 * 60 * 60 * 1000,
  });
}

export function cerrarSesion(res: Response): void {
  res.clearCookie(config.sesion.nombreCookie, opcionesCookie);
}

/** Lee la cookie (si existe y es válida) y deja la sesión en `req.sesion`. */
export const leerSesion: RequestHandler = (req, _res, next) => {
  const token: unknown = req.cookies?.[config.sesion.nombreCookie];
  if (typeof token !== "string") return next();

  try {
    const datos = jwt.verify(token, config.sesion.secreto) as jwt.JwtPayload;
    const usuarioId = Number(datos.sub);
    if (Number.isInteger(usuarioId) && ROLES.includes(datos.rol)) {
      req.sesion = { usuarioId, rol: datos.rol };
    }
  } catch {
    // Token vencido o alterado: se trata como visitante anónimo.
  }
  next();
};

export const requiereSesion: RequestHandler = (req, _res, next) => {
  next(req.sesion ? undefined : new HttpError(401, "Inicia sesión para continuar"));
};

export const requiereRol =
  (rol: Rol): RequestHandler =>
  (req, _res, next) => {
    if (!req.sesion) return next(new HttpError(401, "Inicia sesión para continuar"));
    if (req.sesion.rol !== rol) return next(new HttpError(403, "Tu cuenta no tiene acceso a esta sección"));
    next();
  };

/** Uso dentro de handlers protegidos: la sesión ya fue validada por el middleware. */
export function sesionDe(req: { sesion?: Sesion }): Sesion {
  if (!req.sesion) throw new HttpError(401, "Inicia sesión para continuar");
  return req.sesion;
}
