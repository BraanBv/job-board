import cookieParser from "cookie-parser";
import express from "express";
import helmet from "helmet";
import { fileURLToPath } from "node:url";
import { config } from "./config.js";
import { leerSesion } from "./http/autenticacion.js";
import { manejadorErrores, rutaApiInexistente } from "./http/errores.js";
import { rutasAuth } from "./http/rutas/auth.js";
import { rutasCatalogos } from "./http/rutas/catalogos.js";
import { rutasEmpresa } from "./http/rutas/empresa.js";
import { rutasPerfil } from "./http/rutas/perfil.js";
import { rutasVacantes } from "./http/rutas/vacantes.js";

const carpetaPublica = fileURLToPath(new URL("../public", import.meta.url));

/** Arma la aplicación sin escuchar en un puerto (así se puede probar con supertest). */
export function crearApp() {
  const app = express();

  app.disable("x-powered-by");
  // En producción corre detrás del proxy de la plataforma: la IP real (límite de intentos)
  // y el HTTPS (cookie secure) vienen en las cabeceras X-Forwarded-*.
  if (config.produccion) app.set("trust proxy", 1);
  app.use(helmet());
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());
  app.use(leerSesion);

  app.use("/api/auth", rutasAuth);
  app.use("/api/vacantes", rutasVacantes);
  app.use("/api/perfil", rutasPerfil);
  app.use("/api/empresa", rutasEmpresa);
  app.use("/api", rutasCatalogos);
  app.use("/api", rutaApiInexistente);

  // Páginas sin extensión: /entrar sirve public/entrar.html.
  app.use(express.static(carpetaPublica, { extensions: ["html"] }));

  app.use(manejadorErrores);
  return app;
}
