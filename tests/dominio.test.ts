import { describe, expect, it } from "vitest";
import { habilidadesATexto, normalizarHabilidades, textoAHabilidades } from "../src/dominio/habilidades.js";
import { puntuar } from "../src/servicios/vacantes.js";

describe("habilidades", () => {
  it("normaliza mayúsculas, espacios, comas y duplicados", () => {
    expect(normalizarHabilidades(["  Excel ", "excel", "Atención   al cliente", "a,b", ""])).toEqual([
      "excel",
      "atención al cliente",
      "a b",
    ]);
  });

  it("convierte entre lista y texto", () => {
    expect(habilidadesATexto(["Inglés", "Excel"])).toBe("inglés,excel");
    expect(textoAHabilidades("inglés,excel")).toEqual(["inglés", "excel"]);
    expect(textoAHabilidades("")).toEqual([]);
    expect(textoAHabilidades(null)).toEqual([]);
  });
});

describe("puntuar", () => {
  const perfil = { habilidades: ["excel", "inglés", "ventas"], disponibilidad: "medio-tiempo" };

  it("cuenta las habilidades en común", () => {
    const r = puntuar({ habilidades: ["excel", "ventas", "autocad"], jornada: null }, perfil);
    expect(r).toEqual({ puntaje: 2, coincidencias: ["excel", "ventas"] });
  });

  it("suma uno si la jornada coincide con la disponibilidad", () => {
    expect(puntuar({ habilidades: ["excel"], jornada: "medio-tiempo" }, perfil).puntaje).toBe(2);
    expect(puntuar({ habilidades: ["excel"], jornada: "tiempo-completo" }, perfil).puntaje).toBe(1);
  });

  it("no suma por jornada si el estudiante no indicó disponibilidad", () => {
    const r = puntuar({ habilidades: [], jornada: "medio-tiempo" }, { ...perfil, disponibilidad: null });
    expect(r.puntaje).toBe(0);
  });
});
