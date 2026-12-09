import "dotenv/config";

const lista = (valor: string | undefined) =>
  (valor ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s && !s.includes("ID_DEL_GRUPO"));

const produccion = process.env.NODE_ENV === "production";

function secretoJwt(): string {
  const secreto = process.env.JWT_SECRET;
  if (secreto) return secreto;
  if (produccion) throw new Error("Falta JWT_SECRET en el entorno de producción");
  return "solo-para-desarrollo-cambia-esto";
}

export const config = {
  produccion,
  puerto: Number(process.env.PORT ?? 3000),
  cronScraper: process.env.CRON_SCRAPER ?? "0 */6 * * *",
  // Fuentes que corre el cron, separadas por coma. Vacío = todas.
  fuentesProgramadas: lista(process.env.SCRAPER_FUENTES),

  sesion: {
    secreto: secretoJwt(),
    nombreCookie: "sesion",
    duracionDias: 7,
  },

  computrabajo: {
    url:
      process.env.COMPUTRABAJO_URL ?? "https://mx.computrabajo.com/empleos-en-queretaro-en-san-juan-del-rio",
    maxPaginas: Number(process.env.COMPUTRABAJO_MAX_PAGINAS ?? 10),
  },

  facebook: {
    grupos: lista(process.env.FB_GRUPOS),
    scrolls: Number(process.env.FB_SCROLLS ?? 8),
    headless: process.env.FB_HEADLESS !== "false",
    // "msedge" (viene con Windows), "chrome" (Google Chrome instalado) o
    // "chromium" (el que descarga `npx playwright install chromium`).
    navegador: process.env.FB_NAVEGADOR ?? "msedge",
    diasVigencia: Number(process.env.FB_DIAS_VIGENCIA ?? 15),
    carpetaSesion: ".fb-sesion",
  },
};
