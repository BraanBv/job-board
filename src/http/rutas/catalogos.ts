import { Router } from "express";
import { obtenerEstadisticas } from "../../servicios/estadisticas.js";
import { listarHabilidades } from "../../servicios/habilidades.js";

export const rutasCatalogos = Router();

/** Para el health check de la plataforma de despliegue. */
rutasCatalogos.get("/salud", (_req, res) => {
  res.json({ ok: true });
});

rutasCatalogos.get("/habilidades", async (_req, res) => {
  res.set("Cache-Control", "public, max-age=300").json(await listarHabilidades());
});

rutasCatalogos.get("/estadisticas", async (_req, res) => {
  res.set("Cache-Control", "public, max-age=60").json(await obtenerEstadisticas());
});
