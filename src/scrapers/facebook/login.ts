// Abre un navegador para que inicies sesión en Facebook UNA vez.
// La sesión queda guardada en la carpeta .fb-sesion y el scraper la reutiliza.
// Usa una cuenta secundaria: Facebook puede bloquear cuentas que automatizan.
import { config } from "../../config.js";
import { esperar } from "../http.js";
import { abrirNavegador } from "./navegador.js";

const contexto = await abrirNavegador(false);
const pagina = contexto.pages()[0] ?? (await contexto.newPage());
await pagina.goto("https://www.facebook.com/login");

console.log("Inicia sesión en la ventana que se abrió (tienes 5 minutos)...");

const limite = Date.now() + 5 * 60_000;
let conectado = false;
while (Date.now() < limite) {
  const cookies = await contexto.cookies("https://www.facebook.com").catch(() => []);
  if (cookies.some((c) => c.name === "c_user")) {
    conectado = true;
    break;
  }
  await esperar(2000);
}

if (conectado) {
  await esperar(3000); // deja que Facebook termine de guardar cookies
  console.log(
    `Sesión guardada en ${config.facebook.carpetaSesion}. Ya puedes correr: npm run scrape -- facebook`,
  );
} else {
  console.error("No se detectó el inicio de sesión. Vuelve a intentarlo.");
  process.exitCode = 1;
}
await contexto.close();
