import { Router } from "express";
import { requiereRol, sesionDe } from "../autenticacion.js";
import { esquemaId, esquemaVacanteEmpresa } from "../esquemas.js";
import {
  editarVacante,
  eliminarVacante,
  listarVacantesDeEmpresa,
  publicarVacante,
} from "../../servicios/vacantesEmpresa.js";

export const rutasEmpresa = Router();

rutasEmpresa.use(requiereRol("empresa"));

rutasEmpresa.get("/vacantes", async (req, res) => {
  res.json(await listarVacantesDeEmpresa(sesionDe(req).usuarioId));
});

rutasEmpresa.post("/vacantes", async (req, res) => {
  const vacante = await publicarVacante(sesionDe(req).usuarioId, esquemaVacanteEmpresa.parse(req.body));
  res.status(201).json(vacante);
});

rutasEmpresa.put("/vacantes/:id", async (req, res) => {
  const id = esquemaId.parse(req.params.id);
  res.json(await editarVacante(sesionDe(req).usuarioId, id, esquemaVacanteEmpresa.parse(req.body)));
});

rutasEmpresa.delete("/vacantes/:id", async (req, res) => {
  await eliminarVacante(sesionDe(req).usuarioId, esquemaId.parse(req.params.id));
  res.status(204).end();
});
