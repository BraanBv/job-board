import * as cheerio from "cheerio";
import { config } from "../config.js";
import { obtenerHtml, pausa } from "./http.js";
import { detectarHabilidades } from "./habilidades.js";
import type { Scraper, VacanteScrapeada } from "./tipos.js";
import { mencionaSJR } from "./ubicacion.js";

const BASE = "https://mx.computrabajo.com";
const limpiar = (s: string) => s.replace(/\s+/g, " ").trim();

function parsearListado(html: string): VacanteScrapeada[] {
  const $ = cheerio.load(html);

  return (
    $("article.box_offer")
      .map((_, el): VacanteScrapeada | null => {
        const art = $(el);
        const enlace = art.find("h2 a.js-o-link");
        const href = enlace.attr("href");
        const id = art.attr("data-id");
        if (!href || !id) return null;

        // La empresa puede venir como enlace o como texto plano (oferta confidencial).
        const lineaEmpresa = art.find("p.dFlex").first();
        const empresa =
          limpiar(lineaEmpresa.find("a[offer-grid-article-company-url]").text()) ||
          limpiar(lineaEmpresa.text());

        return {
          fuente: "computrabajo",
          idExterno: id,
          titulo: limpiar(enlace.text()),
          url: BASE + href.split("#")[0],
          empresa: empresa || undefined,
          ubicacion:
            limpiar(art.find("p.fs16.fc_base.mt5:not(.dFlex) span.mr10").first().text()) || undefined,
          salario: limpiar(art.find(".i_salary").parent().text()) || undefined,
          publicada: limpiar(art.find("p.fc_aux").first().text()) || undefined,
        };
      })
      .get()
      .filter((v): v is VacanteScrapeada => v !== null)
      // El listado ya es de SJR, pero Computrabajo a veces mezcla ofertas "cercanas".
      .filter((v) => !v.ubicacion || mencionaSJR(v.ubicacion))
  );
}

function parsearDetalle(html: string) {
  const $ = cheerio.load(html);
  const bloque = $('div[div-link="oferta"]');

  const parrafo = bloque.find("> p.mbB").first();
  parrafo.find("br").replaceWith("\n"); // conservar los saltos de línea

  const descripcion = [
    ...parrafo.text().split("\n"),
    ...bloque
      .find("ul.disc li")
      .map((_, li) => "• " + $(li).text())
      .get(),
  ]
    .map(limpiar)
    .filter(Boolean)
    .join("\n");

  const habilidades = [
    ...new Set(
      bloque
        .find("[data-skill-id]")
        .map((_, s) => limpiar($(s).text()).toLowerCase())
        .get(),
    ),
  ];

  return { descripcion, habilidades };
}

export const computrabajo: Scraper = {
  fuente: "computrabajo",
  vigencia: { tipo: "desaparece" },

  async obtener() {
    const vistas = new Map<string, VacanteScrapeada>();

    for (let pagina = 1; pagina <= config.computrabajo.maxPaginas; pagina++) {
      const url = pagina === 1 ? config.computrabajo.url : `${config.computrabajo.url}?p=${pagina}`;
      const vacantes = parsearListado(await obtenerHtml(url));

      const nuevas = vacantes.filter((v) => !vistas.has(v.idExterno));
      // Página vacía o repetida = ya no hay más resultados.
      if (nuevas.length === 0) break;
      nuevas.forEach((v) => vistas.set(v.idExterno, v));

      await pausa();
    }

    return [...vistas.values()];
  },

  async completarDetalle(vacante) {
    await pausa();
    const { descripcion, habilidades } = parsearDetalle(await obtenerHtml(vacante.url));
    return {
      ...vacante,
      descripcion: descripcion || undefined,
      habilidades: habilidades.length
        ? habilidades
        : detectarHabilidades(`${vacante.titulo}\n${descripcion}`),
    };
  },
};
