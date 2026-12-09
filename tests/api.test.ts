import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { crearApp } from "../src/app.js";
import { prisma } from "../src/db.js";

const app = crearApp();

async function limpiarBd() {
  await prisma.vacante.deleteMany();
  await prisma.usuario.deleteMany();
}

/** Registra una cuenta y devuelve un agente que conserva la cookie de sesión. */
async function cuenta(rol: "estudiante" | "empresa", email: string) {
  const agente = request.agent(app);
  await agente
    .post("/api/auth/registro")
    .send({ rol, nombre: rol === "empresa" ? "Taller Ramírez" : "Ana López", email, password: "secreta123" })
    .expect(201);
  return agente;
}

const vacanteValida = {
  titulo: "Auxiliar de almacén",
  descripcion: "Recepción y acomodo de mercancía. Manejo de Excel básico.",
  jornada: "medio-tiempo",
  habilidades: ["Montacargas"],
  contacto: "rh@taller.mx",
};

beforeAll(limpiarBd);
beforeEach(limpiarBd);
afterAll(() => prisma.$disconnect());

describe("autenticación", () => {
  it("registra, consulta la sesión y cierra sesión", async () => {
    const agente = await cuenta("estudiante", "ana@correo.mx");

    const yo = await agente.get("/api/auth/yo").expect(200);
    expect(yo.body).toMatchObject({ email: "ana@correo.mx", rol: "estudiante" });
    expect(yo.body).not.toHaveProperty("passwordHash");

    await agente.post("/api/auth/logout").expect(204);
    await agente.get("/api/auth/yo").expect(401);
  });

  it("no permite dos cuentas con el mismo correo", async () => {
    await cuenta("estudiante", "ana@correo.mx");
    const r = await request(app)
      .post("/api/auth/registro")
      .send({ rol: "estudiante", nombre: "Otra", email: "ANA@correo.mx", password: "secreta123" });
    expect(r.status).toBe(409);
  });

  it("rechaza datos inválidos con errores por campo", async () => {
    const r = await request(app)
      .post("/api/auth/registro")
      .send({ rol: "estudiante", nombre: "A", email: "no-es-correo", password: "123" });
    expect(r.status).toBe(400);
    expect(r.body.campos.map((c: { campo: string }) => c.campo).sort()).toEqual([
      "email",
      "nombre",
      "password",
    ]);
  });

  it("da el mismo error si el correo no existe o la contraseña es incorrecta", async () => {
    await cuenta("estudiante", "ana@correo.mx");
    const malaClave = await request(app)
      .post("/api/auth/login")
      .send({ email: "ana@correo.mx", password: "otra-clave" });
    const sinCuenta = await request(app)
      .post("/api/auth/login")
      .send({ email: "nadie@correo.mx", password: "x" });
    expect(malaClave.status).toBe(401);
    expect(sinCuenta.body).toEqual(malaClave.body);
  });
});

describe("vacantes de empresa", () => {
  it("publica una vacante que aparece en la búsqueda con habilidades detectadas", async () => {
    const empresa = await cuenta("empresa", "rh@taller.mx");
    const creada = await empresa.post("/api/empresa/vacantes").send(vacanteValida).expect(201);

    expect(creada.body).toMatchObject({
      fuente: "plataforma",
      empresa: "Taller Ramírez",
      url: `/vacante?id=${creada.body.id}`,
    });
    expect(creada.body.habilidades).toEqual(expect.arrayContaining(["montacargas", "excel", "almacén"]));

    const busqueda = await request(app).get("/api/vacantes?q=almacén").expect(200);
    expect(busqueda.body.total).toBe(1);
  });

  it("no deja que una empresa edite o borre vacantes de otra", async () => {
    const duena = await cuenta("empresa", "a@empresa.mx");
    const otra = await cuenta("empresa", "b@empresa.mx");
    const { body } = await duena.post("/api/empresa/vacantes").send(vacanteValida).expect(201);

    await otra.put(`/api/empresa/vacantes/${body.id}`).send(vacanteValida).expect(404);
    await otra.delete(`/api/empresa/vacantes/${body.id}`).expect(404);
    await duena.delete(`/api/empresa/vacantes/${body.id}`).expect(204);
  });

  it("no deja publicar a estudiantes ni a visitantes", async () => {
    const estudiante = await cuenta("estudiante", "ana@correo.mx");
    await estudiante.post("/api/empresa/vacantes").send(vacanteValida).expect(403);
    await request(app).post("/api/empresa/vacantes").send(vacanteValida).expect(401);
  });
});

describe("búsqueda y recomendaciones", () => {
  beforeEach(async () => {
    const base = { url: "https://ejemplo.mx", ubicacion: "San Juan del Río" };
    await prisma.vacante.createMany({
      data: [
        {
          ...base,
          fuente: "computrabajo",
          idExterno: "1",
          titulo: "Vendedor de piso",
          habilidades: "ventas,atención al cliente",
          descripcion: "Medio tiempo, turno vespertino",
        },
        {
          ...base,
          fuente: "computrabajo",
          idExterno: "2",
          titulo: "Auxiliar contable",
          habilidades: "excel,contabilidad",
        },
        { ...base, fuente: "facebook", idExterno: "3", titulo: "Soldador", habilidades: "soldadura" },
      ],
    });
  });

  it("filtra por habilidades, jornada y fuente", async () => {
    const porHabilidad = await request(app).get("/api/vacantes?habilidades=Excel").expect(200);
    expect(porHabilidad.body.datos.map((v: { titulo: string }) => v.titulo)).toEqual(["Auxiliar contable"]);

    const porJornada = await request(app).get("/api/vacantes?jornada=medio-tiempo").expect(200);
    expect(porJornada.body.datos.map((v: { titulo: string }) => v.titulo)).toEqual(["Vendedor de piso"]);

    const porFuente = await request(app).get("/api/vacantes?fuente=facebook").expect(200);
    expect(porFuente.body.total).toBe(1);
  });

  it("ignora filtros con valores inválidos en lugar de fallar", async () => {
    const r = await request(app).get("/api/vacantes?jornada=nunca&pagina=-3").expect(200);
    expect(r.body).toMatchObject({ total: 3, pagina: 1 });
  });

  it("recomienda según las habilidades del perfil", async () => {
    const estudiante = await cuenta("estudiante", "ana@correo.mx");
    await estudiante
      .put("/api/perfil")
      .send({
        nombre: "Ana López",
        carrera: "Contaduría",
        escuela: "UTSJR",
        habilidades: ["Excel", "Ventas"],
      })
      .expect(200);

    const r = await estudiante.get("/api/vacantes/recomendadas").expect(200);
    expect(r.body.map((v: { titulo: string }) => v.titulo).sort()).toEqual([
      "Auxiliar contable",
      "Vendedor de piso",
    ]);
    expect(r.body[0].coincidencias).toHaveLength(1);
  });

  it("resume cuántas vacantes hay por fuente y qué habilidades piden más", async () => {
    const r = await request(app).get("/api/estadisticas").expect(200);
    expect(r.body).toMatchObject({ total: 3, porFuente: { computrabajo: 2, facebook: 1 } });
    expect(r.body.actualizadoEn).toEqual(expect.any(String));
    expect(r.body.habilidadesTop).toEqual(expect.arrayContaining(["ventas", "excel", "soldadura"]));
  });

  it("responde 404 en JSON para una vacante inexistente", async () => {
    const r = await request(app).get("/api/vacantes/99999").expect(404);
    expect(r.body.error).toMatch(/no encontrad/);
  });
});
