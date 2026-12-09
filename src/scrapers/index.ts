import { computrabajo } from "./computrabajo.js";
import { facebook } from "./facebook/index.js";
import type { Scraper } from "./tipos.js";

/** Todas las fuentes. Para agregar una nueva, impleméntala y añádela aquí. */
export const scrapers: Scraper[] = [computrabajo, facebook];
