import { chromium } from "playwright";
import { config } from "../../config.js";

/** Abre el navegador con la sesión de Facebook guardada en .fb-sesion. */
export function abrirNavegador(headless: boolean) {
  const { navegador, carpetaSesion } = config.facebook;
  return chromium.launchPersistentContext(carpetaSesion, {
    // Por defecto usa Edge, que ya viene en Windows: no hay que descargar nada
    // y Smart App Control no lo bloquea.
    channel: navegador === "chromium" ? undefined : navegador,
    headless,
    locale: "es-MX",
    viewport: headless ? { width: 1280, height: 900 } : null,
  });
}
