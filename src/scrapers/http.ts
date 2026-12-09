import axios, { AxiosError } from "axios";

/** Cliente axios con cabeceras de navegador normal. */
export const http = axios.create({
  timeout: 20_000,
  headers: {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
    "Accept-Language": "es-MX,es;q=0.9",
    Accept: "text/html,application/xhtml+xml",
  },
});

export const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Pausa aleatoria entre peticiones para no saturar el sitio. */
export const pausa = (min = 800, max = 2000) => esperar(min + Math.random() * (max - min));

/** GET que devuelve HTML, con reintentos ante errores temporales. */
export async function obtenerHtml(url: string, intentos = 3): Promise<string> {
  for (let i = 1; ; i++) {
    try {
      const { data } = await http.get<string>(url, { responseType: "text" });
      return data;
    } catch (err) {
      const estado = (err as AxiosError).response?.status;
      const temporal = !estado || estado === 429 || estado >= 500;
      if (!temporal || i >= intentos) {
        throw new Error(`GET ${url} falló (${estado ?? (err as Error).message})`);
      }
      await esperar(2000 * i);
    }
  }
}
