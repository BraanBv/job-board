import { api } from "../api.js";
import { nombreFuente } from "../catalogos.js";
import { listaHabilidades, metaVacante } from "../componentes/filaVacante.js";
import { obtenerSesion, pintarCabecera } from "../sesion.js";
import { el, reemplazar } from "../ui.js";

const contenedor = document.querySelector("[data-detalle]");
const volver = () => el("a", { href: "/", clase: "detalle__volver", texto: "Volver a las vacantes" });

const pareceCorreo = (texto) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(texto);
const pareceUrl = (texto) => /^https?:\/\//i.test(texto);

/** Cómo postularse: enlace a la fuente original o el contacto que dejó la empresa. */
function bloquePostular(v) {
  if (v.fuente !== "plataforma") {
    // La URL viene de un sitio externo: solo se enlaza si es http(s).
    if (!pareceUrl(v.url)) return null;
    return el(
      "div",
      { clase: "detalle__postular" },
      el("p", { texto: `Esta vacante se publicó en ${nombreFuente(v.fuente)}. Ahí puedes postularte.` }),
      el("a", {
        href: v.url,
        clase: "boton",
        target: "_blank",
        rel: "noopener noreferrer",
        texto: `Postularme en ${nombreFuente(v.fuente)}`,
      }),
    );
  }

  const contacto = v.contacto ?? "";
  let accion = el("p", { texto: contacto });
  if (pareceCorreo(contacto)) {
    accion = el("a", { href: `mailto:${contacto}`, clase: "boton", texto: `Escribir a ${contacto}` });
  } else if (pareceUrl(contacto)) {
    accion = el("a", {
      href: contacto,
      clase: "boton",
      target: "_blank",
      rel: "noopener noreferrer",
      texto: "Postularme",
    });
  }

  return el("div", { clase: "detalle__postular" }, el("h2", { texto: "Cómo postularte" }), accion);
}

async function iniciar() {
  pintarCabecera();
  const id = Number(new URLSearchParams(window.location.search).get("id"));
  if (!Number.isInteger(id) || id < 1) {
    reemplazar(contenedor, volver(), el("p", { texto: "Falta el número de vacante en la dirección." }));
    return;
  }

  try {
    const [vacante, usuario] = await Promise.all([api(`/vacantes/${id}`), obtenerSesion()]);
    const delPerfil = usuario?.rol === "estudiante" ? new Set((await api("/perfil")).habilidades) : new Set();

    document.title = `${vacante.titulo} · Bolsa SJR`;
    reemplazar(
      contenedor,
      volver(),
      el("h1", { texto: vacante.titulo }),
      metaVacante(vacante),
      vacante.salario && el("p", { clase: "detalle__salario", texto: vacante.salario }),
      listaHabilidades(vacante.habilidades, delPerfil),
      vacante.descripcion && el("div", { clase: "detalle__descripcion", texto: vacante.descripcion }),
      bloquePostular(vacante),
    );
  } catch (error) {
    const mensaje =
      error.estado === 404
        ? "Esta vacante ya no está disponible. Probablemente ya se cubrió."
        : error.message;
    reemplazar(contenedor, volver(), el("p", { clase: "alerta", role: "alert", texto: mensaje }));
  }
}

iniciar();
