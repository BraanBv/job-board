import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { cerrarSesion, iniciarSesion, sesionDe, requiereSesion } from "../autenticacion.js";
import { esquemaLogin, esquemaRegistro } from "../esquemas.js";
import { autenticar, obtenerUsuario, registrar } from "../../servicios/usuarios.js";

export const rutasAuth = Router();

// Frena intentos de adivinar contraseñas o crear cuentas en masa.
const limitarIntentos = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test",
  message: { error: "Demasiados intentos. Espera 15 minutos y vuelve a intentarlo." },
});

rutasAuth.post("/registro", limitarIntentos, async (req, res) => {
  const usuario = await registrar(esquemaRegistro.parse(req.body));
  iniciarSesion(res, { usuarioId: usuario.id, rol: usuario.rol });
  res.status(201).json(usuario);
});

rutasAuth.post("/login", limitarIntentos, async (req, res) => {
  const { email, password } = esquemaLogin.parse(req.body);
  const usuario = await autenticar(email, password);
  iniciarSesion(res, { usuarioId: usuario.id, rol: usuario.rol });
  res.json(usuario);
});

rutasAuth.post("/logout", (_req, res) => {
  cerrarSesion(res);
  res.status(204).end();
});

rutasAuth.get("/yo", requiereSesion, async (req, res) => {
  res.json(await obtenerUsuario(sesionDe(req).usuarioId));
});
