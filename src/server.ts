import cron from "node-cron";
import { crearApp } from "./app.js";
import { config } from "./config.js";
import { actualizarTodo } from "./servicios/actualizarTodo.js";

crearApp().listen(config.puerto, () => {
  console.log(`Servidor en http://localhost:${config.puerto}`);
});

// Actualiza las vacantes periódicamente.
cron.schedule(config.cronScraper, () => {
  actualizarTodo().catch((err) => console.error("Error al actualizar vacantes:", err));
});
console.log(`Scraper programado: "${config.cronScraper}"`);
