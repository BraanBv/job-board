// Uso: npm run scrape                 -> todas las fuentes
//      npm run scrape -- computrabajo -> solo una
import { prisma } from "../db.js";
import { actualizarTodo } from "../servicios/actualizarTodo.js";

const resultados = await actualizarTodo(process.argv.slice(2));
await prisma.$disconnect();
process.exitCode = resultados.some((r) => r.error) ? 1 : 0;
