import { api } from "../api.js";
import { el, reemplazar } from "../ui.js";

/** @type {Promise<string[]> | undefined} */
let sugerencias;
/** Habilidades conocidas, de la más pedida a la menos. Se piden una sola vez por página. */
export const cargarSugerencias = () => (sugerencias ??= api("/habilidades").catch(() => []));

const normalizar = (texto) => texto.replace(/,/g, " ").replace(/\s+/g, " ").trim().toLowerCase();

/**
 * Campo para elegir habilidades como chips, con sugerencias (datalist nativo).
 * Se agrega una habilidad con Enter, coma o al elegir una sugerencia.
 *
 * @param {HTMLElement} contenedor Debe contener un <input> con `data-entrada-habilidad`.
 * @param {{ inicial?: string[], alCambiar?: (habilidades: string[]) => void }} [opciones]
 */
export function crearSelectorHabilidades(contenedor, { inicial = [], alCambiar } = {}) {
  const entrada = contenedor.querySelector("[data-entrada-habilidad]");
  const idLista = `${entrada.id}-sugerencias`;
  const datalist = el("datalist", { id: idLista });
  const chips = el("ul", { clase: "habilidades", "aria-live": "polite" });
  entrada.setAttribute("list", idLista);
  entrada.setAttribute("autocomplete", "off");
  contenedor.append(datalist, chips);

  let seleccionadas = [...inicial];

  cargarSugerencias().then((lista) => {
    reemplazar(datalist, ...lista.map((h) => el("option", { value: h })));
  });

  function pintar() {
    reemplazar(
      chips,
      ...seleccionadas.map((h) =>
        el(
          "li",
          { clase: "habilidad habilidad--coincide" },
          h,
          el("button", {
            type: "button",
            "aria-label": `Quitar ${h}`,
            texto: "×",
            onClick: () => quitar(h),
          }),
        ),
      ),
    );
  }

  function cambiar(nuevas) {
    seleccionadas = nuevas;
    pintar();
    alCambiar?.(seleccionadas);
  }

  function agregar(texto) {
    const habilidad = normalizar(texto);
    entrada.value = "";
    if (!habilidad || seleccionadas.includes(habilidad)) return;
    cambiar([...seleccionadas, habilidad]);
  }

  function quitar(habilidad) {
    cambiar(seleccionadas.filter((h) => h !== habilidad));
    entrada.focus();
  }

  entrada.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      agregar(entrada.value);
    } else if (e.key === "Backspace" && !entrada.value && seleccionadas.length) {
      cambiar(seleccionadas.slice(0, -1));
    }
  });

  // Elegir una opción del datalist dispara "input" con el valor completo.
  entrada.addEventListener("input", (e) => {
    if (e.inputType === "insertReplacementText" || e.inputType === undefined) {
      agregar(entrada.value);
    }
  });

  entrada.addEventListener("blur", () => {
    if (entrada.value.trim()) agregar(entrada.value);
  });

  pintar();

  return {
    valor: () => [...seleccionadas],
    fijar: (lista) => {
      seleccionadas = [...lista];
      pintar();
    },
  };
}
