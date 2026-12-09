import { scrapers } from "../scrapers/index.js";
import { sincronizar, type Resultado } from "./sincronizar.js";

let enCurso = false;

/** Corre las fuentes indicadas (o todas) una tras otra. */
export async function actualizarTodo(fuentes?: string[]): Promise<Resultado[]> {
  if (enCurso) throw new Error("Ya hay una actualización en curso");
  enCurso = true;
  try {
    const elegidos = fuentes?.length ? scrapers.filter((s) => fuentes.includes(s.fuente)) : scrapers;

    const resultados: Resultado[] = [];
    for (const scraper of elegidos) {
      console.log(`[${scraper.fuente}] actualizando...`);
      const r = await sincronizar(scraper);
      console.log(`[${scraper.fuente}]`, r);
      resultados.push(r);
    }
    return resultados;
  } finally {
    enCurso = false;
  }
}
