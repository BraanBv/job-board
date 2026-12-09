import { api } from "../api.js";
import { filaVacante } from "../componentes/filaVacante.js";
import { crearSelectorHabilidades } from "../componentes/selectorHabilidades.js";
import { exigirRol, pintarCabecera } from "../sesion.js";
import { avisar, confirmar, el, limpiarErrores, mientrasEnvia, mostrarErrores, reemplazar } from "../ui.js";

const $ = (selector) => document.querySelector(selector);
const lista = $("[data-lista]");
const formulario = $("[data-formulario]");
const campo = (nombre) => formulario.elements.namedItem(nombre);
const selector = crearSelectorHabilidades($("[data-selector-habilidades]"));

/** Id de la vacante en edición, o null si se está publicando una nueva. */
let editando = null;

function modoPublicar() {
  editando = null;
  formulario.reset();
  selector.fijar([]);
  limpiarErrores(formulario);
  $("[data-titulo-formulario]").textContent = "Publicar vacante";
  $("[data-enviar]").textContent = "Publicar vacante";
  $("[data-cancelar]").hidden = true;
}

function modoEditar(v) {
  editando = v.id;
  limpiarErrores(formulario);
  campo("titulo").value = v.titulo;
  campo("jornada").value = v.jornada ?? "medio-tiempo";
  campo("salario").value = v.salario ?? "";
  campo("ubicacion").value = v.ubicacion ?? "";
  campo("descripcion").value = v.descripcion ?? "";
  campo("contacto").value = v.contacto ?? "";
  selector.fijar(v.habilidades);
  $("[data-titulo-formulario]").textContent = "Editar vacante";
  $("[data-enviar]").textContent = "Guardar cambios";
  $("[data-cancelar]").hidden = false;
  campo("titulo").focus();
}

async function eliminar(v) {
  const ok = await confirmar({
    titulo: "Eliminar vacante",
    mensaje: `"${v.titulo}" dejará de aparecer para los estudiantes. Esto no se puede deshacer.`,
    aceptar: "Eliminar",
    peligro: true,
  });
  if (!ok) return;
  try {
    await api(`/empresa/vacantes/${v.id}`, { metodo: "DELETE" });
    if (editando === v.id) modoPublicar();
    avisar("Vacante eliminada");
    await cargar();
  } catch (error) {
    avisar(error.message);
  }
}

function acciones(v) {
  return el(
    "div",
    { clase: "vacante__acciones" },
    el("button", {
      type: "button",
      clase: "boton boton--secundario",
      texto: "Editar",
      onClick: () => modoEditar(v),
    }),
    el("button", {
      type: "button",
      clase: "boton boton--peligro",
      texto: "Eliminar",
      onClick: () => eliminar(v),
    }),
  );
}

async function cargar() {
  try {
    const vacantes = await api("/empresa/vacantes");
    reemplazar(
      lista,
      vacantes.length
        ? el(
            "ul",
            { clase: "lista-vacantes" },
            ...vacantes.map((v) => filaVacante(v, { extra: acciones(v) })),
          )
        : el(
            "div",
            { clase: "vacio" },
            el("p", {
              texto: "Aún no publicas vacantes. Llena el formulario y aparecerá aquí y en la búsqueda.",
            }),
          ),
    );
  } catch (error) {
    reemplazar(lista, el("p", { clase: "alerta", role: "alert", texto: error.message }));
  }
}

function leer() {
  const datos = Object.fromEntries(new FormData(formulario));
  return { ...datos, habilidades: selector.valor() };
}

formulario.addEventListener("submit", async (e) => {
  e.preventDefault();
  limpiarErrores(formulario);
  const esEdicion = editando !== null;
  try {
    await mientrasEnvia(formulario, () =>
      esEdicion
        ? api(`/empresa/vacantes/${editando}`, { metodo: "PUT", cuerpo: leer() })
        : api("/empresa/vacantes", { metodo: "POST", cuerpo: leer() }),
    );
    avisar(esEdicion ? "Cambios guardados" : "Vacante publicada");
    modoPublicar();
    await cargar();
  } catch (error) {
    mostrarErrores(formulario, error);
  }
});

$("[data-cancelar]").addEventListener("click", modoPublicar);

async function iniciar() {
  await exigirRol("empresa");
  pintarCabecera();
  await cargar();
}

iniciar();
