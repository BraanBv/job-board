import { api } from "./api.js";
import { el, reemplazar } from "./ui.js";

/** @typedef {{ id: number, nombre: string, email: string, rol: "estudiante" | "empresa" }} Usuario */

/** @type {Promise<Usuario | null> | undefined} */
let sesion;

/** Usuario con sesión iniciada o null. Se consulta una sola vez por página. */
export function obtenerSesion() {
  sesion ??= api("/auth/yo").catch(() => null);
  return sesion;
}

async function salir() {
  await api("/auth/logout", { metodo: "POST" });
  window.location.assign("/");
}

/** Llena la navegación de la cabecera según quién está viendo. */
export async function pintarCabecera() {
  const nav = document.querySelector("[data-nav]");
  if (!nav) return;
  const usuario = await obtenerSesion();

  const aqui = window.location.pathname;
  /** Enlace de navegación; marca la página actual para lectores de pantalla y estilos. */
  const enlace = (href, texto, clase = "nav__enlace") =>
    el("a", { href, clase, texto, "aria-current": aqui === href ? "page" : undefined });
  const botonSalir = el("button", { type: "button", clase: "nav__enlace", texto: "Salir", onClick: salir });
  const vacantes = enlace("/vacantes", "Vacantes");

  if (!usuario) {
    reemplazar(
      nav,
      vacantes,
      enlace("/entrar", "Entrar"),
      enlace("/entrar?modo=registro&rol=empresa", "Publicar vacante", "boton boton--chico"),
    );
  } else if (usuario.rol === "estudiante") {
    reemplazar(nav, vacantes, enlace("/perfil", "Mi solicitud"), botonSalir);
  } else {
    reemplazar(nav, vacantes, enlace("/empresa", "Mis vacantes"), botonSalir);
  }
}

/** Manda a /entrar si no hay sesión con el rol pedido. */
export async function exigirRol(rol) {
  const usuario = await obtenerSesion();
  if (usuario?.rol === rol) return usuario;
  const destino = encodeURIComponent(window.location.pathname);
  window.location.replace(`/entrar?siguiente=${destino}`);
  return new Promise(() => {}); // la página se está yendo
}
