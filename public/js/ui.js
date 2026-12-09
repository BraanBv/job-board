/**
 * Utilidades de interfaz. Todo el contenido dinámico se inserta como texto
 * (textContent), nunca como HTML: las vacantes vienen de sitios externos.
 */

/**
 * Crea un elemento.
 * @param {string} etiqueta
 * @param {Record<string, unknown> | null} [atributos] `clase`, `texto`, `on*` (eventos) o atributos normales.
 * @param {...(Node | string | null | undefined | false)} hijos
 */
export function el(etiqueta, atributos, ...hijos) {
  const nodo = document.createElement(etiqueta);

  for (const [clave, valor] of Object.entries(atributos ?? {})) {
    if (valor === undefined || valor === null || valor === false) continue;
    if (clave === "clase") nodo.className = String(valor);
    else if (clave === "texto") nodo.textContent = String(valor);
    else if (clave.startsWith("on") && typeof valor === "function") {
      nodo.addEventListener(clave.slice(2).toLowerCase(), valor);
    } else nodo.setAttribute(clave, valor === true ? "" : String(valor));
  }

  for (const hijo of hijos) {
    if (hijo === null || hijo === undefined || hijo === false) continue;
    nodo.append(hijo);
  }
  return nodo;
}

/** Reemplaza el contenido de un nodo. */
export function reemplazar(nodo, ...hijos) {
  nodo.replaceChildren(...hijos.filter((h) => h !== null && h !== undefined && h !== false));
}

let temporizadorAviso;

/** Muestra un aviso breve (región aria-live en cada página). */
export function avisar(texto) {
  const aviso = document.querySelector("[data-aviso]");
  if (!aviso) return;
  clearTimeout(temporizadorAviso);
  aviso.textContent = texto;
  temporizadorAviso = setTimeout(() => (aviso.textContent = ""), 3200);
}

/**
 * Pide confirmación con un <dialog> nativo.
 * @returns {Promise<boolean>}
 */
export function confirmar({ titulo, mensaje, aceptar = "Aceptar", peligro = false }) {
  return new Promise((resolver) => {
    const dialogo = el(
      "dialog",
      { clase: "dialogo", "aria-labelledby": "dialogo-titulo" },
      el("h2", { id: "dialogo-titulo", texto: titulo }),
      el("p", { clase: "dialogo__mensaje", texto: mensaje }),
      el(
        "form",
        { method: "dialog", clase: "dialogo__acciones" },
        el("button", { clase: "boton boton--secundario", value: "no", texto: "Cancelar" }),
        el("button", { clase: peligro ? "boton boton--peligro" : "boton", value: "si", texto: aceptar }),
      ),
    );
    dialogo.addEventListener("close", () => {
      resolver(dialogo.returnValue === "si");
      dialogo.remove();
    });
    document.body.append(dialogo);
    dialogo.showModal();
  });
}

const formatoRelativo = new Intl.RelativeTimeFormat("es-MX", { numeric: "auto" });

/** "hace 3 horas", "ayer"… */
export function tiempoRelativo(fechaIso) {
  const segundos = (new Date(fechaIso).getTime() - Date.now()) / 1000;
  const unidades = [
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  for (const [unidad, tamano] of unidades) {
    if (Math.abs(segundos) >= tamano) {
      return formatoRelativo.format(Math.round(segundos / tamano), unidad);
    }
  }
  return "hace un momento";
}

/** Retrasa una función hasta que se deje de llamar durante `ms`. */
export function debounce(fn, ms = 300) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

/** Muestra los errores de la API junto a cada campo del formulario y en un resumen. */
export function mostrarErrores(formulario, error) {
  limpiarErrores(formulario);

  const resumen = formulario.querySelector("[data-errores]");
  if (resumen) {
    resumen.textContent = error.message;
    resumen.hidden = false;
  }

  for (const { campo, mensaje } of error.campos ?? []) {
    const control = formulario.elements.namedItem(campo);
    if (!(control instanceof HTMLElement)) continue;
    control.setAttribute("aria-invalid", "true");
    const nota = el("p", { clase: "campo__error", id: `error-${campo}`, texto: mensaje });
    control.setAttribute("aria-describedby", nota.id);
    control.closest(".campo")?.append(nota);
  }
  formulario.querySelector('[aria-invalid="true"]')?.focus();
}

export function limpiarErrores(formulario) {
  formulario.querySelectorAll(".campo__error").forEach((n) => n.remove());
  formulario.querySelectorAll("[aria-invalid]").forEach((n) => {
    n.removeAttribute("aria-invalid");
    n.removeAttribute("aria-describedby");
  });
  const resumen = formulario.querySelector("[data-errores]");
  if (resumen) resumen.hidden = true;
}

/** Desactiva el botón de envío mientras corre una promesa. */
export async function mientrasEnvia(formulario, tarea) {
  const boton = formulario.querySelector('[type="submit"]');
  boton?.setAttribute("disabled", "");
  try {
    return await tarea();
  } finally {
    boton?.removeAttribute("disabled");
  }
}
