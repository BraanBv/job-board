import { Router } from "express";
import { requiereRol, sesionDe } from "../autenticacion.js";
import { esquemaFiltros, esquemaId } from "../esquemas.js";
import { buscarVacantes, obtenerVacante, recomendarVacantes } from "../../servicios/vacantes.js";

export const rutasVacantes = Router();

// GET /api/vacantes?q=soldador&habilidades=excel,inglés&jornada=medio-tiempo&fuente=computrabajo&pagina=2
rutasVacantes.get("/", async (req, res) => {
  res.json(await buscarVacantes(esquemaFiltros.parse(req.query)));
});

// Va antes de "/:id" para que "recomendadas" no se lea como un id.
rutasVacantes.get("/recomendadas", requiereRol("estudiante"), async (req, res) => {
  res.json(await recomendarVacantes(sesionDe(req).usuarioId));
});

rutasVacantes.get("/:id", async (req, res) => {
  res.json(await obtenerVacante(esquemaId.parse(req.params.id)));
});
