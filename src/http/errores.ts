import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";

/** Error con un código HTTP y un mensaje que sí se puede mostrar al usuario. */
export class HttpError extends Error {
  constructor(
    readonly estado: number,
    mensaje: string,
  ) {
    super(mensaje);
    this.name = "HttpError";
  }
}

export const noEncontrado = (que = "Recurso") => new HttpError(404, `${que} no encontrado`);

export const rutaApiInexistente: RequestHandler = (_req, _res, next) => {
  next(new HttpError(404, "Esta ruta de la API no existe"));
};

/** Último middleware: convierte cualquier error en una respuesta JSON uniforme. */
export const manejadorErrores: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: "Corrige los campos marcados",
      campos: err.issues.map((i) => ({ campo: i.path.join("."), mensaje: i.message })),
    });
    return;
  }

  if (err instanceof HttpError) {
    res.status(err.estado).json({ error: err.message });
    return;
  }

  // JSON mal formado en el cuerpo.
  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json({ error: "El cuerpo de la petición no es JSON válido" });
    return;
  }

  console.error(err);
  res.status(500).json({ error: "Error interno del servidor" });
};
