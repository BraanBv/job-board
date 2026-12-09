import { JORNADAS, nombreFuente } from "../catalogos.js";
import { suavizarMayusculas } from "../formato.js";
import { el, tiempoRelativo } from "../ui.js";

/**
 * Chips de habilidades; las que coinciden con el perfil van primero, "subrayadas".
 * @param {string[]} habilidades
 * @param {Set<string>} [delPerfil]
 * @param {number} [maximo] Cuántas mostrar antes de resumir con "+N".
 */
export function listaHabilidades(habilidades, delPerfil = new Set(), maximo = Infinity) {
  if (!habilidades.length) return null;
  const ordenadas = [...habilidades].sort((a, b) => Number(delPerfil.has(b)) - Number(delPerfil.has(a)));
  const visibles = ordenadas.slice(0, maximo);
  const ocultas = ordenadas.length - visibles.length;

  return el(
    "ul",
    { clase: "habilidades", "aria-label": "Habilidades" },
    ...visibles.map((h) =>
      el(
        "li",
        { clase: delPerfil.has(h) ? "habilidad habilidad--coincide" : "habilidad" },
        h,
        delPerfil.has(h) && el("span", { clase: "solo-lectores", texto: " (la tienes)" }),
      ),
    ),
    ocultas > 0 && el("li", { clase: "habilidad habilidad--mas", texto: `+${ocultas}` }),
  );
}

export const tituloVacante = (v) => suavizarMayusculas(v.titulo);
export const cuandoSePublico = (v) => v.publicada ?? tiempoRelativo(v.creadaEn);

/**
 * Una vacante como anuncio clasificado. Toda la fila es clicable (enlace extendido en el título).
 * @param {object} v Vacante de la API.
 * @param {{ delPerfil?: Set<string>, extra?: Node }} [opciones]
 */
export function filaVacante(v, { delPerfil, extra } = {}) {
  return el(
    "li",
    { clase: "vacante" },
    el(
      "div",
      { clase: "vacante__cuerpo" },
      el(
        "h3",
        { clase: "vacante__titulo" },
        el("a", { href: `/vacante?id=${v.id}`, texto: tituloVacante(v) }),
      ),
      el(
        "p",
        { clase: "vacante__meta" },
        v.empresa && el("span", { clase: "vacante__empresa", texto: suavizarMayusculas(v.empresa) }),
        v.ubicacion && el("span", { texto: v.ubicacion }),
        v.jornada && el("span", { texto: JORNADAS[v.jornada] ?? v.jornada }),
      ),
      listaHabilidades(v.habilidades, delPerfil, 4),
      extra,
    ),
    el(
      "div",
      { clase: "vacante__lado" },
      v.salario && el("p", { clase: "vacante__salario" }, el("mark", { texto: v.salario })),
      el(
        "p",
        { clase: "vacante__origen" },
        el("span", { clase: `fuente fuente--${v.fuente}`, texto: nombreFuente(v.fuente) }),
        el("span", { texto: cuandoSePublico(v) }),
      ),
    ),
  );
}

/** Filas de relleno mientras carga la lista (sin animación). */
export function esqueletoVacantes(filas = 5) {
  return el(
    "ul",
    { clase: "lista-vacantes", "aria-hidden": "true" },
    ...Array.from({ length: filas }, () =>
      el(
        "li",
        { clase: "vacante vacante--esqueleto" },
        el(
          "div",
          { clase: "vacante__cuerpo" },
          el("span", { clase: "esqueleto esqueleto--titulo" }),
          el("span", { clase: "esqueleto esqueleto--meta" }),
        ),
      ),
    ),
  );
}
