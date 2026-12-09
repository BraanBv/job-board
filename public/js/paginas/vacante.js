import { api } from "../api.js";
import { JORNADAS, nombreFuente } from "../catalogos.js";
import { cuandoSePublico, listaHabilidades, tituloVacante } from "../componentes/filaVacante.js";
import { suavizarMayusculas } from "../formato.js";
import { obtenerSesion, pintarCabecera } from "../sesion.js";
import { el, reemplazar } from "../ui.js";

const contenedor = document.querySelector("[data-detalle]");
const volver = () => el("a", { href: "/vacantes", clase: "detalle__volver", texto: "Volver a las vacantes" });

const pareceCorreo = (texto) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(texto);
const pareceUrl = (texto) => /^https?:\/\//i.test(texto);

/** La acción principal: enlace a la fuente original o el contacto que dejó la empresa. */
function accionPostular(v) {
  if (v.fuente !== "plataforma") {
    // La URL viene de un sitio externo: solo se enlaza si es http(s).
    if (!pareceUrl(v.url)) return null;
    return el(
      "div",
      { clase: "postular" },
      el("a", {
        href: v.url,
        clase: "boton boton--ancho",
        target: "_blank",
        rel: "noopener noreferrer",
        texto: `Postularme en ${nombreFuente(v.fuente)}`,
      }),
      el("p", { clase: "postular__nota", texto: "Se abre en una pestaña nueva." }),
    );
  }

  const contacto = v.contacto ?? "";
  if (pareceCorreo(contacto)) {
    return el(
      "div",
      { clase: "postular" },
      el("a", { href: `mailto:${contacto}`, clase: "boton boton--ancho", texto: "Enviar correo" }),
      el("p", { clase: "postular__nota", texto: contacto }),
    );
  }
  if (pareceUrl(contacto)) {
    return el(
      "div",
      { clase: "postular" },
      el("a", {
        href: contacto,
        clase: "boton boton--ancho",
        target: "_blank",
        rel: "noopener noreferrer",
        texto: "Postularme",
      }),
    );
  }
  return el(
    "div",
    { clase: "postular" },
    el("p", { clase: "postular__titulo", texto: "Cómo postularte" }),
    el("p", { texto: contacto }),
  );
}

/** Ficha lateral con los datos clave y la acción de postularse. */
function ficha(v) {
  const dato = (termino, valor) => (valor ? [el("dt", { texto: termino }), el("dd", { texto: valor })] : []);

  return el(
    "aside",
    { clase: "ficha", "aria-label": "Resumen de la vacante" },
    v.salario
      ? el("p", { clase: "ficha__salario" }, el("mark", { texto: v.salario }))
      : el("p", { clase: "ficha__salario ficha__salario--vacio", texto: "Sueldo no publicado" }),
    el(
      "dl",
      { clase: "ficha__datos" },
      ...dato("Ubicación", v.ubicacion),
      ...dato("Jornada", JORNADAS[v.jornada]),
      ...dato("Publicada", cuandoSePublico(v)),
      ...dato("Origen", nombreFuente(v.fuente)),
    ),
    accionPostular(v),
  );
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
    const titulo = tituloVacante(vacante);

    document.title = `${titulo} · Bolsa SJR`;
    reemplazar(
      contenedor,
      volver(),
      // Orden en el DOM: encabezado, ficha, cuerpo. En móvil la acción de postularse
      // queda justo debajo del título; en escritorio la ficha se acomoda a la derecha.
      el(
        "div",
        { clase: "detalle__rejilla" },
        el(
          "header",
          { clase: "detalle__encabezado" },
          el("p", {
            clase: "detalle__empresa",
            texto: suavizarMayusculas(vacante.empresa ?? "Empresa confidencial"),
          }),
          el("h1", { texto: titulo }),
          listaHabilidades(vacante.habilidades, delPerfil),
        ),
        ficha(vacante),
        el(
          "div",
          { clase: "detalle__cuerpo" },
          el("h2", { clase: "detalle__subtitulo", texto: "Descripción" }),
          vacante.descripcion
            ? el("div", { clase: "detalle__descripcion", texto: vacante.descripcion })
            : el("p", {
                clase: "detalle__sin-descripcion",
                texto: "La fuente no incluyó una descripción. Consulta los detalles al postularte.",
              }),
        ),
      ),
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
