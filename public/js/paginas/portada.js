import { api } from "../api.js";
import { pintarCabecera } from "../sesion.js";
import { el, reemplazar, tiempoRelativo } from "../ui.js";

const TIRAS = 6;
const numero = (n) => n.toLocaleString("es-MX");

/** Las tiras del volante: cada una lleva a la búsqueda filtrada por esa habilidad. */
function pintarTiras(habilidades) {
  const lista = document.querySelector("[data-tiras]");
  const tiras = habilidades.slice(0, TIRAS);
  if (!tiras.length) {
    lista.hidden = true;
    return;
  }
  reemplazar(
    lista,
    ...tiras.map((h) =>
      el(
        "li",
        { clase: "tira" },
        el("a", { href: `/vacantes?habilidades=${encodeURIComponent(h)}`, texto: h }),
      ),
    ),
  );
}

function pintarCuenta({ total, porFuente, actualizadoEn }) {
  document.querySelectorAll("[data-total]").forEach((n) => (n.textContent = numero(total)));
  document.querySelectorAll("[data-fuente]").forEach((n) => {
    n.textContent = numero(porFuente[n.dataset.fuente] ?? 0);
  });
  document.querySelector("[data-actualizado]").textContent = actualizadoEn
    ? `Cifras en vivo. Última revisión de las fuentes: ${tiempoRelativo(actualizadoEn)}.`
    : "Todavía no se ha hecho la primera revisión de las fuentes.";
}

async function iniciar() {
  pintarCabecera();
  try {
    const estadisticas = await api("/estadisticas");
    pintarCuenta(estadisticas);
    pintarTiras(estadisticas.habilidadesTop);
  } catch {
    // Sin cifras la página sigue siendo útil: se ocultan los datos en vivo.
    document.querySelector("[data-volante-dato]").hidden = true;
    document.querySelector("[data-cuenta]").hidden = true;
    document.querySelector("[data-actualizado]").textContent =
      "No pudimos contar las vacantes en este momento.";
    pintarTiras(["ventas", "almacén", "atención al cliente", "excel", "inglés", "producción"]);
  }
}

iniciar();
