import { api } from "../api.js";
import { limpiarErrores, mientrasEnvia, mostrarErrores } from "../ui.js";

const parametros = new URLSearchParams(window.location.search);
const esRegistro = parametros.get("modo") === "registro";
const formulario = document.querySelector("[data-formulario]");
const $ = (selector) => document.querySelector(selector);

/** Solo rutas internas, para no redirigir a sitios ajenos. */
function destinoSeguro(rol) {
  const siguiente = parametros.get("siguiente") ?? "";
  if (siguiente.startsWith("/") && !siguiente.startsWith("//")) return siguiente;
  return rol === "empresa" ? "/empresa" : esRegistro ? "/perfil" : "/vacantes";
}

function configurarModo() {
  if (!esRegistro) return;

  document.title = "Crear cuenta · Bolsa SJR";
  $("[data-titulo]").textContent = "Crea tu cuenta";
  $("[data-subtitulo]").textContent = "Gratis para estudiantes y empresas de San Juan del Río.";
  $("[data-enviar]").textContent = "Crear cuenta";
  $("[data-cambio-texto]").textContent = "¿Ya tienes cuenta?";
  $("[data-cambio-enlace]").textContent = "Entrar";
  $("[data-cambio-enlace]").href = "/entrar";
  $("#password").autocomplete = "new-password";
  document.querySelectorAll("[data-solo-registro]").forEach((n) => (n.hidden = false));

  if (parametros.get("rol") === "empresa") {
    formulario.elements.namedItem("rol").value = "empresa";
  }
  actualizarEtiquetaNombre();
  formulario.addEventListener("change", (e) => {
    if (e.target.name === "rol") actualizarEtiquetaNombre();
  });
}

function actualizarEtiquetaNombre() {
  const esEmpresa = formulario.elements.namedItem("rol").value === "empresa";
  $("[data-etiqueta-nombre]").textContent = esEmpresa ? "Nombre de la empresa" : "Tu nombre";
  $("#nombre").autocomplete = esEmpresa ? "organization" : "name";
}

formulario.addEventListener("submit", async (e) => {
  e.preventDefault();
  limpiarErrores(formulario);
  const datos = Object.fromEntries(new FormData(formulario));

  try {
    const usuario = await mientrasEnvia(formulario, () =>
      esRegistro
        ? api("/auth/registro", { metodo: "POST", cuerpo: datos })
        : api("/auth/login", { metodo: "POST", cuerpo: { email: datos.email, password: datos.password } }),
    );
    window.location.assign(destinoSeguro(usuario.rol));
  } catch (error) {
    mostrarErrores(formulario, error);
  }
});

configurarModo();
