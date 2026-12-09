import { execSync } from "node:child_process";

/**
 * Crea o actualiza la base de datos de pruebas con el esquema actual.
 * No hace falta reiniciarla: cada prueba vacía las tablas antes de correr.
 */
export default function prepararBd() {
  execSync("npx prisma db push --skip-generate", {
    env: { ...process.env, DATABASE_URL: "file:./test.db" },
    stdio: "ignore",
  });
}
