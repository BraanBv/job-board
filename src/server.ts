import cron from "node-cron";
import { crearApp } from "./app.js";
import { config } from "./config.js";
import { prisma } from "./db.js";
import { actualizarTodo } from "./servicios/actualizarTodo.js";

const fuentes = config.fuentesProgramadas;

function actualizar() {
  actualizarTodo(fuentes).catch((err) => console.error("Error al actualizar vacantes:", err));
}

crearApp().listen(config.puerto, () => {
  console.log(`Servidor en http://localhost:${config.puerto}`);
});

// Actualiza las vacantes periódicamente.
cron.schedule(config.cronScraper, actualizar);
console.log(`Scraper programado: "${config.cronScraper}" (${fuentes.length ? fuentes.join(", ") : "todas"})`);

// Con la base vacía (primer despliegue), no hay que esperar al cron.
if ((await prisma.vacante.count()) === 0) {
  console.log("Base de datos vacía: primera actualización de vacantes");
  actualizar();
}
