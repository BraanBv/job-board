import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import type { Page } from "playwright";
import { config } from "../../config.js";
import { detectarHabilidades } from "../habilidades.js";
import { pausa } from "../http.js";
import type { Scraper, VacanteScrapeada } from "../tipos.js";
import { esVacanteDeSJR, UBICACION_SJR } from "../ubicacion.js";
import { abrirNavegador } from "./navegador.js";

interface PostCrudo {
  texto: string;
  enlace: string | null;
  autor: string | null;
}

// Se ejecuta DENTRO del navegador. Va como texto para que el compilador no le
// inyecte helpers (tsx/esbuild agregan `__name`, que no existe en la página).
// Los selectores de Facebook cambian seguido: si deja de encontrar posts, revisa aquí.
const EXTRAER_POSTS = `(() => {
  const feed = document.querySelector('div[role="feed"]');
  if (!feed) return [];
  const posts = [];
  for (const post of feed.children) {
    const mensaje = post.querySelector(
      '[data-ad-rendering-role="story_message"], [data-ad-preview="message"], [data-ad-comet-preview="message"]'
    );
    const texto = mensaje ? mensaje.innerText.trim() : "";
    if (!texto) continue;

    let enlace = null;
    for (const a of post.querySelectorAll("a[href]")) {
      if (/\\/(posts|permalink)\\/\\d+|story_fbid=|multi_permalinks=/.test(a.href)) {
        enlace = a.href;
        break;
      }
    }
    const autor = post.querySelector("h2 a, h3 a, h2 strong, h3 strong");
    posts.push({ texto, enlace, autor: autor ? autor.innerText.trim() : null });
  }
  return posts;
})()`;

// Heurística para quedarnos solo con ofertas de empleo.
const ES_OFERTA =
  /vacante|solicita(mos)?\b|contrata(mos|ndo)|se busca|buscamos|ofrecemos|sueldo|salario|requisitos|prestaciones|interesados/i;
// Personas buscando trabajo (no son ofertas).
const ES_BUSQUEDA = /\b(busco|estoy buscando|ando buscando)\s+(trabajo|empleo|chamba)/i;
const SALARIO =
  /\$\s?\d[\d,.]*(\s?(a|-)\s?\$?\s?\d[\d,.]*)?(\s?(mensual(es)?|semanal(es)?|quincenal(es)?|por semana|al mes|a la semana))?/i;

function aVacante(post: PostCrudo, grupo: string): VacanteScrapeada {
  const id =
    post.enlace
      ?.match(/(?:posts|permalink)\/(\d+)|story_fbid=(\d+)|multi_permalinks=(\d+)/)
      ?.slice(1)
      .find(Boolean) ?? createHash("sha1").update(post.texto).digest("hex").slice(0, 16);

  const primeraLinea = post.texto.split("\n").find((l) => l.trim()) ?? "Vacante";
  const titulo = primeraLinea.length > 100 ? primeraLinea.slice(0, 97) + "..." : primeraLinea;

  return {
    fuente: "facebook",
    idExterno: id,
    titulo: titulo.trim(),
    // Si Facebook no expone el enlace del post, apuntamos al grupo.
    url: post.enlace?.split("?")[0] ?? `${grupo}#${id}`,
    empresa: post.autor ?? undefined,
    ubicacion: UBICACION_SJR,
    salario: post.texto.match(SALARIO)?.[0],
    descripcion: post.texto,
    habilidades: detectarHabilidades(post.texto),
  };
}

async function expandirVerMas(pagina: Page) {
  const botones = pagina.locator('div[role="feed"]').getByRole("button", { name: /^(Ver más|See more)$/ });
  for (const boton of await botones.all()) {
    await boton.click({ timeout: 1500 }).catch(() => {});
  }
}

async function scrapearGrupo(pagina: Page, grupo: string): Promise<PostCrudo[]> {
  const url = grupo.includes("/groups/")
    ? `${grupo.replace(/\/$/, "")}/?sorting_setting=CHRONOLOGICAL`
    : grupo;
  await pagina.goto(url, { waitUntil: "domcontentloaded" });

  if (/\/login|checkpoint/.test(pagina.url())) {
    throw new Error("La sesión de Facebook expiró o pide verificación. Corre: npm run fb:login");
  }

  await pagina.waitForSelector('div[role="feed"]', { timeout: 20_000 });

  for (let i = 0; i < config.facebook.scrolls; i++) {
    await expandirVerMas(pagina);
    await pagina.mouse.wheel(0, 2500);
    await pausa(1500, 3500);
  }
  await expandirVerMas(pagina);

  return (await pagina.evaluate(EXTRAER_POSTS)) as PostCrudo[];
}

export const facebook: Scraper = {
  fuente: "facebook",
  vigencia: { tipo: "caduca", dias: config.facebook.diasVigencia },

  async obtener() {
    const { grupos, carpetaSesion, headless } = config.facebook;
    if (grupos.length === 0) {
      throw new Error("No hay grupos configurados en FB_GRUPOS (.env)");
    }
    if (!existsSync(carpetaSesion)) {
      throw new Error("No hay sesión de Facebook guardada. Corre primero: npm run fb:login");
    }

    const contexto = await abrirNavegador(headless);

    try {
      const cookies = await contexto.cookies("https://www.facebook.com");
      if (!cookies.some((c) => c.name === "c_user")) {
        throw new Error("La sesión de Facebook no es válida. Corre: npm run fb:login");
      }

      const pagina = contexto.pages()[0] ?? (await contexto.newPage());
      const vacantes = new Map<string, VacanteScrapeada>();

      for (const grupo of grupos) {
        try {
          const posts = await scrapearGrupo(pagina, grupo);
          const ofertas = posts.filter(
            (p) => ES_OFERTA.test(p.texto) && !ES_BUSQUEDA.test(p.texto) && esVacanteDeSJR(p.texto),
          );
          console.log(`[facebook] ${grupo}: ${posts.length} posts, ${ofertas.length} ofertas de SJR`);
          for (const post of ofertas) {
            const v = aVacante(post, grupo);
            vacantes.set(v.idExterno, v);
          }
        } catch (err) {
          // Un problema de sesión afecta a todos los grupos: no tiene caso seguir.
          if ((err as Error).message.includes("fb:login")) throw err;
          console.warn(`[facebook] ${grupo}: ${(err as Error).message}`);
        }
        await pausa(3000, 6000);
      }

      return [...vacantes.values()];
    } finally {
      await contexto.close();
    }
  },
};
