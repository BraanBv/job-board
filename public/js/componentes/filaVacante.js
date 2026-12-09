import { nombreFuente, JORNADAS } from "../catalogos.js";
import { el, tiempoRelativo } from "../ui.js";

/**
 * Chips de habilidades; las que coinciden con el perfil se resaltan.
 * @param {string[]} habilidades
 * @param {Set<string>} [delPerfil]
 */
export function listaHabilidades(habilidades, delPerfil = new Set()) {
  if (!habilidades.length) return null;
  const ordenadas = [...habilidades].sort((a, b) => Number(delPerfil.has(b)) - Number(delPerfil.has(a)));
  return el(
    "ul",
    { clase: "habilidades", "aria-label": "Habilidades" },
    ...ordenadas.map((h) =>
      el("li", { clase: delPerfil.has(h) ? "habilidad habilidad--coincide" : "habilidad", texto: h }),
    ),
  );
}

/** Empresa, ubicación, jornada, cuándo y de dónde viene. */
export function metaVacante(v, clase = "meta") {
  return el(
    "p",
    { clase },
    v.empresa && el("span", { texto: v.empresa }),
    v.ubicacion && el("span", { texto: v.ubicacion }),
    v.jornada && el("span", { texto: JORNADAS[v.jornada] ?? v.jornada }),
    el("span", { texto: v.publicada ?? tiempoRelativo(v.creadaEn) }),
    el("span", { texto: nombreFuente(v.fuente) }),
  );
}

/**
 * Una vacante como fila de la lista.
 * @param {object} v Vacante de la API.
 * @param {{ delPerfil?: Set<string>, extra?: Node }} [opciones]
 */
export function filaVacante(v, { delPerfil, extra } = {}) {
  return el(
    "li",
    { clase: "vacante" },
    el("h3", { clase: "vacante__titulo" }, el("a", { href: `/vacante?id=${v.id}`, texto: v.titulo })),
    el("p", { clase: "vacante__salario", texto: v.salario ?? "" }),
    metaVacante(v, "vacante__meta"),
    listaHabilidades(v.habilidades, delPerfil),
    extra,
  );
}
