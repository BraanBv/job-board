import { Router } from "express";
import { requiereRol, sesionDe } from "../autenticacion.js";
import { esquemaPerfil } from "../esquemas.js";
import { guardarPerfil, obtenerPerfil } from "../../servicios/perfiles.js";

export const rutasPerfil = Router();

rutasPerfil.use(requiereRol("estudiante"));

rutasPerfil.get("/", async (req, res) => {
  res.json(await obtenerPerfil(sesionDe(req).usuarioId));
});

rutasPerfil.put("/", async (req, res) => {
  res.json(await guardarPerfil(sesionDe(req).usuarioId, esquemaPerfil.parse(req.body)));
});
