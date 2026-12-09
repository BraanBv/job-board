import { Router } from "express";
import { listarHabilidades } from "../../servicios/habilidades.js";

export const rutasCatalogos = Router();

rutasCatalogos.get("/habilidades", async (_req, res) => {
  res.set("Cache-Control", "public, max-age=300").json(await listarHabilidades());
});
