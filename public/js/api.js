/** Error de la API con el mensaje del servidor y, si aplica, errores por campo. */
export class ErrorApi extends Error {
  /**
   * @param {number} estado
   * @param {string} mensaje
   * @param {{ campo: string, mensaje: string }[]} [campos]
   */
  constructor(estado, mensaje, campos = []) {
    super(mensaje);
    this.name = "ErrorApi";
    this.estado = estado;
    this.campos = campos;
  }
}

/**
 * Llama a la API JSON del servidor.
 * @param {string} ruta Ruta relativa a /api, p. ej. "/vacantes?q=ventas".
 * @param {{ metodo?: string, cuerpo?: unknown }} [opciones]
 */
export async function api(ruta, { metodo = "GET", cuerpo } = {}) {
  let respuesta;
  try {
    respuesta = await fetch(`/api${ruta}`, {
      method: metodo,
      credentials: "same-origin",
      headers: cuerpo === undefined ? undefined : { "Content-Type": "application/json" },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
  } catch {
    throw new ErrorApi(0, "No hay conexión con el servidor. Revisa tu internet y vuelve a intentarlo.");
  }

  if (respuesta.status === 204) return null;

  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    throw new ErrorApi(respuesta.status, datos.error ?? "Algo falló en el servidor", datos.campos);
  }
  return datos;
}
