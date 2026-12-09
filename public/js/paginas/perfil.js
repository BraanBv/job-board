import { api } from "../api.js";
import { crearSelectorHabilidades } from "../componentes/selectorHabilidades.js";
import { exigirRol, pintarCabecera } from "../sesion.js";
import { avisar, limpiarErrores, mientrasEnvia, mostrarErrores } from "../ui.js";

const formulario = document.querySelector("[data-formulario]");
const campo = (nombre) => formulario.elements.namedItem(nombre);

function llenar(perfil) {
  campo("nombre").value = perfil.nombre;
  campo("escuela").value = perfil.escuela;
  campo("carrera").value = perfil.carrera;
  campo("semestre").value = perfil.semestre ?? "";
  campo("telefono").value = perfil.telefono ?? "";
  campo("resumen").value = perfil.resumen ?? "";
  campo("disponibilidad").value = perfil.disponibilidad ?? "";
}

function leer(selector) {
  const datos = Object.fromEntries(new FormData(formulario));
  return {
    nombre: datos.nombre,
    escuela: datos.escuela,
    carrera: datos.carrera,
    semestre: datos.semestre ? Number(datos.semestre) : null,
    telefono: datos.telefono,
    resumen: datos.resumen,
    disponibilidad: datos.disponibilidad || null,
    habilidades: selector.valor(),
  };
}

async function iniciar() {
  await exigirRol("estudiante");
  pintarCabecera();

  const perfil = await api("/perfil");
  llenar(perfil);
  const selector = crearSelectorHabilidades(document.querySelector("[data-selector-habilidades]"), {
    inicial: perfil.habilidades,
  });
  document.querySelector("[data-fecha]").textContent = new Date().toLocaleDateString("es-MX", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  formulario.hidden = false;

  formulario.addEventListener("submit", async (e) => {
    e.preventDefault();
    limpiarErrores(formulario);
    try {
      const guardado = await mientrasEnvia(formulario, () =>
        api("/perfil", { metodo: "PUT", cuerpo: leer(selector) }),
      );
      llenar(guardado);
      selector.fijar(guardado.habilidades);
      avisar("Solicitud guardada");
    } catch (error) {
      mostrarErrores(formulario, error);
    }
  });
}

iniciar();
