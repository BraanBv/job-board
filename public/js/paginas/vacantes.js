import { api } from "../api.js";
import { esqueletoVacantes, filaVacante } from "../componentes/filaVacante.js";
import { crearSelectorHabilidades, cargarSugerencias } from "../componentes/selectorHabilidades.js";
import { obtenerSesion, pintarCabecera } from "../sesion.js";
import { debounce, el, reemplazar } from "../ui.js";

const $ = (selector) => document.querySelector(selector);
const nodos = {
  buscador: $("[data-buscador]"),
  q: $("#q"),
  jornadas: $("[data-jornadas]"),
  fuente: $("#fuente"),
  resumen: $("[data-resumen]"),
  quitarFiltros: $("[data-quitar-filtros]"),
  resultados: $("[data-resultados]"),
  paginacion: $("[data-paginacion]"),
  paraTi: $("[data-para-ti]"),
  paraTiContenido: $("[data-para-ti-contenido]"),
  sugerencias: $("[data-sugerencias]"),
  sugerenciasLista: $("[data-sugerencias-lista]"),
};

const SIN_FILTROS = { q: "", habilidades: [], jornada: "", fuente: "" };
const MAX_SUGERENCIAS = 6;

/** Los filtros viven en la URL para poder compartir la búsqueda y usar "atrás". */
function leerFiltros() {
  const p = new URLSearchParams(window.location.search);
  return {
    q: p.get("q") ?? "",
    habilidades: (p.get("habilidades") ?? "").split(",").filter(Boolean),
    jornada: p.get("jornada") ?? "",
    fuente: p.get("fuente") ?? "",
    pagina: Math.max(1, Number(p.get("pagina")) || 1),
  };
}

function aQuery(filtros) {
  const p = new URLSearchParams();
  if (filtros.q) p.set("q", filtros.q);
  if (filtros.habilidades.length) p.set("habilidades", filtros.habilidades.join(","));
  if (filtros.jornada) p.set("jornada", filtros.jornada);
  if (filtros.fuente) p.set("fuente", filtros.fuente);
  if (filtros.pagina > 1) p.set("pagina", String(filtros.pagina));
  return p.toString();
}

let filtros = leerFiltros();
/** Habilidades del estudiante, para resaltar coincidencias. */
let delPerfil = new Set();
let ultimaPeticion = 0;
/** Última página de resultados, para repintarla cuando llegan las habilidades del perfil. */
let ultimaRespuesta = null;

const selector = crearSelectorHabilidades($("[data-selector-habilidades]"), {
  inicial: filtros.habilidades,
  alCambiar: (habilidades) => actualizar({ habilidades }),
});

const hayFiltros = () =>
  Boolean(filtros.q || filtros.habilidades.length || filtros.jornada || filtros.fuente);

function pintarControles() {
  // No pisar lo que el usuario está escribiendo (p. ej. un espacio al final).
  if (document.activeElement !== nodos.q) nodos.q.value = filtros.q;
  nodos.jornadas.querySelector(`input[value="${filtros.jornada}"]`).checked = true;
  nodos.fuente.value = filtros.fuente;
  selector.fijar(filtros.habilidades);
  nodos.quitarFiltros.hidden = !hayFiltros();
  pintarSugerencias();
}

function textoResumen(total) {
  const vacantes = total === 1 ? "1 vacante" : `${total.toLocaleString("es-MX")} vacantes`;
  return hayFiltros() ? `${vacantes} con esos filtros` : `${vacantes} disponibles`;
}

/** Atajos con las habilidades más pedidas; un clic las agrega como filtro. */
let masPedidas = [];
function pintarSugerencias() {
  const disponibles = masPedidas.filter((h) => !filtros.habilidades.includes(h)).slice(0, MAX_SUGERENCIAS);
  nodos.sugerencias.hidden = disponibles.length === 0;
  reemplazar(
    nodos.sugerenciasLista,
    ...disponibles.map((h) =>
      el(
        "li",
        null,
        el("button", {
          type: "button",
          clase: "sugerencia",
          texto: h,
          onClick: () => actualizar({ habilidades: [...filtros.habilidades, h] }),
        }),
      ),
    ),
  );
}

function pintarVacio() {
  return el(
    "div",
    { clase: "vacio" },
    el("p", { clase: "vacio__titulo", texto: hayFiltros() ? "Sin resultados" : "Aún no hay vacantes" }),
    el("p", {
      texto: hayFiltros()
        ? "Ninguna vacante cumple todos los filtros. Quita una habilidad o busca con otra palabra."
        : "Las vacantes se agregan solas cada pocas horas. Vuelve más tarde.",
    }),
    hayFiltros() &&
      el("button", {
        type: "button",
        clase: "boton boton--secundario",
        texto: "Quitar filtros",
        onClick: () => actualizar(SIN_FILTROS),
      }),
  );
}

function pintarPaginacion({ pagina, paginas }) {
  nodos.paginacion.hidden = paginas <= 1;
  if (paginas <= 1) return;

  const irA = (n) => {
    actualizar({ pagina: n }, { historial: "push" });
    nodos.resumen.scrollIntoView({ block: "start" });
  };
  reemplazar(
    nodos.paginacion,
    el("button", {
      type: "button",
      clase: "boton boton--secundario",
      texto: "Anterior",
      disabled: pagina <= 1,
      onClick: () => irA(pagina - 1),
    }),
    el("span", { texto: `Página ${pagina} de ${paginas}` }),
    el("button", {
      type: "button",
      clase: "boton boton--secundario",
      texto: "Siguiente",
      disabled: pagina >= paginas,
      onClick: () => irA(pagina + 1),
    }),
  );
}

function pintarResultados() {
  if (!ultimaRespuesta) return;
  const { datos, total } = ultimaRespuesta;
  nodos.resumen.textContent = textoResumen(total);
  reemplazar(
    nodos.resultados,
    datos.length
      ? el("ul", { clase: "lista-vacantes" }, ...datos.map((v) => filaVacante(v, { delPerfil })))
      : pintarVacio(),
  );
  pintarPaginacion(ultimaRespuesta);
}

async function cargarVacantes() {
  const id = ++ultimaPeticion;
  nodos.resultados.setAttribute("aria-busy", "true");
  if (!ultimaRespuesta) reemplazar(nodos.resultados, esqueletoVacantes());
  try {
    const respuesta = await api(`/vacantes?${aQuery(filtros)}`);
    if (id !== ultimaPeticion) return; // llegó una búsqueda más nueva
    ultimaRespuesta = respuesta;
    pintarResultados();
  } catch (error) {
    if (id !== ultimaPeticion) return;
    nodos.resumen.textContent = "Vacantes";
    reemplazar(nodos.resultados, el("p", { clase: "alerta", role: "alert", texto: error.message }));
    nodos.paginacion.hidden = true;
  } finally {
    if (id === ultimaPeticion) nodos.resultados.removeAttribute("aria-busy");
  }
}

/** Cambia filtros, refleja la URL y vuelve a buscar. Cualquier filtro nuevo regresa a la página 1. */
function actualizar(cambios, { historial = "replace" } = {}) {
  filtros = { ...filtros, pagina: 1, ...cambios };
  const query = aQuery(filtros);
  const url = `${window.location.pathname}${query ? `?${query}` : ""}`;
  window.history[historial === "push" ? "pushState" : "replaceState"](null, "", url);
  pintarControles();
  cargarVacantes();
}

async function cargarParaTi() {
  const usuario = await obtenerSesion();
  if (usuario?.rol !== "estudiante") return;

  const [perfil, recomendadas] = await Promise.all([api("/perfil"), api("/vacantes/recomendadas")]);
  delPerfil = new Set(perfil.habilidades);
  pintarResultados();
  nodos.paraTi.hidden = false;

  if (!perfil.habilidades.length) {
    reemplazar(
      nodos.paraTiContenido,
      el(
        "div",
        { clase: "para-ti__vacio" },
        el("p", { texto: "Agrega tus habilidades y aquí verás las vacantes que encajan contigo." }),
        el("a", { href: "/perfil", clase: "boton", texto: "Completar mi perfil" }),
      ),
    );
  } else if (!recomendadas.length) {
    reemplazar(
      nodos.paraTiContenido,
      el("p", {
        clase: "para-ti__vacio",
        texto: "Por ahora ninguna vacante pide tus habilidades. Prueba agregar otras en tu perfil.",
      }),
    );
  } else {
    reemplazar(
      nodos.paraTiContenido,
      el(
        "ul",
        { clase: "lista-vacantes" },
        ...recomendadas.map((v) =>
          filaVacante(v, {
            delPerfil,
            extra: el("p", { clase: "vacante__nota", texto: `Coincide en ${v.coincidencias.join(", ")}` }),
          }),
        ),
      ),
    );
  }
}

// Eventos
const buscarTexto = debounce((q) => actualizar({ q: q.trim() }), 300);
nodos.q.addEventListener("input", () => buscarTexto(nodos.q.value));
nodos.buscador.addEventListener("submit", (e) => {
  e.preventDefault();
  actualizar({ q: nodos.q.value.trim() });
});
nodos.jornadas.addEventListener("change", (e) => actualizar({ jornada: e.target.value }));
nodos.fuente.addEventListener("change", () => actualizar({ fuente: nodos.fuente.value }));
nodos.quitarFiltros.addEventListener("click", () => actualizar(SIN_FILTROS));
window.addEventListener("popstate", () => {
  filtros = leerFiltros();
  pintarControles();
  cargarVacantes();
});

// Inicio
pintarCabecera();
pintarControles();
cargarVacantes();
cargarSugerencias().then((lista) => {
  masPedidas = lista;
  pintarSugerencias();
});
cargarParaTi().catch(() => {
  // Las recomendaciones son opcionales; la lista general sigue funcionando.
  nodos.paraTi.hidden = true;
});
