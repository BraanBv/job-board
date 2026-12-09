# Job-board

## Objetivo

Plataforma web para que los estudiantes de San Juan del Rio para consigan empleo, filtrando los empleos por sus habilidades, tiempo, etc.

## Descripcion especifica

Los alumnos (usuarios) se registran con todos sus datos profecionales, la plataforma scrapea (LinkedIn, Facebook) para obtener los vacantes y los almacena en su base de datos (constantemente la plataforma debe actualizar su base de datos y eliminar las que ya se cubrieron). La plataforma muestra todos los vacantes al usuario y le permite filtrar vacantes con sus habilidades.

Empresas pueden registrarse y publicar vacantes de igual forma.

## Tecnologias

**Front-end:** HTML, CSS, JS
**Back-end:** Express, Typescript, Prisma

## Modulos

| Módulo                   | Qué hace                                                                                                          |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| Portada (`/`)            | Qué es el proyecto, para quién es y cómo funciona, con cifras en vivo de las fuentes.                             |
| Búsqueda (`/vacantes`)   | Lista de vacantes con búsqueda por texto y filtros de habilidades, jornada y origen. Los filtros viven en la URL. |
| Detalle (`/vacante?id=`) | Descripción completa y cómo postularse (enlace a la fuente o contacto de la empresa).                             |
| Cuentas (`/entrar`)      | Registro e inicio de sesión de estudiantes y empresas. Sesión en cookie httpOnly firmada (JWT).                   |
| Perfil (`/perfil`)       | El estudiante guarda escuela, carrera, disponibilidad y habilidades. Con eso se arma la sección "Para ti".        |
| Empresas (`/empresa`)    | La empresa publica, edita y elimina sus vacantes. Se detectan habilidades extra en la descripción.                |
| Scrapers                 | Traen vacantes de Computrabajo y Facebook cada 6 horas (ver abajo).                                               |

### Estructura

```
src/
  app.ts               arma Express (middlewares, rutas, archivos estáticos)
  server.ts            levanta el servidor y programa los scrapers
  dominio/             reglas sin dependencias: catálogos y formato de habilidades
  http/                autenticación, esquemas zod, manejo de errores y rutas
  servicios/           lógica de negocio (vacantes, recomendaciones, usuarios, perfiles)
  scrapers/            una carpeta/archivo por fuente
public/
  *.html               una página por módulo
  css/estilos.css      tokens de diseño y estilos por capas (@layer); ver docs/DISENO.md
  js/                  módulos ES sin build: api, sesión, utilidades de UI, componentes y páginas
tests/                 pruebas con vitest + supertest (usan prisma/test.db)
```

## Instalacion

Requisitos: Node.js 20 o superior.

```bash
npm install
cp .env.example .env              # y ajusta los valores
npm run db:push                   # crea la base de datos (SQLite en desarrollo)
npm run dev                       # http://localhost:3000
```

Otros comandos:

```bash
npm test                          # pruebas
npm run typecheck                 # revisión de tipos (TypeScript estricto)
npm run format                    # formatea con Prettier
npm run build && npm start        # compila a dist/ y corre como en producción
```

## Despliegue (Render)

El repo incluye un `Dockerfile` y un blueprint `render.yaml`:

1. En [render.com](https://render.com), **New → Blueprint** y elige este repositorio.
2. Render crea el servicio `bolsa-sjr` con un disco de 1 GB en `/var/data` para la base SQLite
   y genera `JWT_SECRET` automáticamente. El disco requiere el plan _Starter_.
3. Al arrancar se crean las tablas (`prisma db push`) y, si la base está vacía, se hace la primera
   lectura de Computrabajo. Después el cron actualiza cada 6 horas.

En producción solo corre Computrabajo (`SCRAPER_FUENTES=computrabajo`): el scraper de Facebook
necesita una sesión iniciada y un navegador, y se queda para uso local.

Para probar la imagen en tu máquina:

```bash
docker build -t bolsa-sjr .
docker run --rm -p 3000:3000 -e JWT_SECRET=algo-largo -v bolsa-datos:/var/data bolsa-sjr
```

## API

| Método      | Ruta                                                                             | Acceso        |
| ----------- | -------------------------------------------------------------------------------- | ------------- |
| GET         | `/api/vacantes?q=&habilidades=excel,inglés&jornada=medio-tiempo&fuente=&pagina=` | Público       |
| GET         | `/api/vacantes/:id`                                                              | Público       |
| GET         | `/api/vacantes/recomendadas`                                                     | Estudiante    |
| GET         | `/api/habilidades`                                                               | Público       |
| GET         | `/api/estadisticas`                                                              | Público       |
| POST        | `/api/auth/registro`, `/api/auth/login`, `/api/auth/logout`                      | Público       |
| GET         | `/api/auth/yo`                                                                   | Con sesión    |
| GET, PUT    | `/api/perfil`                                                                    | Estudiante    |
| GET, POST   | `/api/empresa/vacantes`                                                          | Empresa       |
| PUT, DELETE | `/api/empresa/vacantes/:id`                                                      | Empresa dueña |

Los errores siempre responden `{ "error": "mensaje" }` y, si son de validación, `campos: [{ campo, mensaje }]`.

## Scrapers

Cada fuente vive en `src/scrapers/` e implementa la interfaz `Scraper` de `src/scrapers/tipos.ts`. `src/servicios/sincronizar.ts` guarda los resultados con Prisma:

- **Vacantes nuevas**: se crean, y solo para ellas se abre la página de detalle (descripción y habilidades).
- **Vacantes existentes**: se actualizan (salario, fecha) sin duplicarse.
- **Vacantes cubiertas**: se borran.
  - Computrabajo: las que ya no aparecen en el listado.
  - Facebook: las que tienen más de `FB_DIAS_VIGENCIA` días.
  - Si una fuente falla o regresa vacío, no se borra nada.

| Fuente       | Herramienta     | Notas                                                                                        |
| ------------ | --------------- | -------------------------------------------------------------------------------------------- |
| Computrabajo | axios + cheerio | Listado de San Juan del Río. Las habilidades salen del campo "Conocimientos" de cada oferta. |
| Facebook     | Playwright      | Grupos de empleo. Requiere una sesión iniciada (ver abajo).                                  |

**Solo San Juan del Río.** `src/scrapers/ubicacion.ts` filtra las vacantes por ubicación. En Computrabajo se descarta cualquier oferta cuya ubicación no sea SJR. En Facebook se descartan los posts que mencionan otra ciudad (Querétaro capital, Tequisquiapan, El Marqués, etc.) sin mencionar SJR. Los posts que no mencionan ninguna ciudad se aceptan, porque solo se leen grupos de SJR. Si aparecen ciudades nuevas, agrégalas a `OTRAS_CIUDADES`.

OCC e Indeed bloquean peticiones automatizadas (responden 403), por eso no están incluidos.

### Comandos

```bash
npm run scrape                   # corre todas las fuentes una vez
npm run scrape -- computrabajo   # solo una fuente
npm run dev                      # API + actualización automática (CRON_SCRAPER, cada 6 h por defecto)
```

### Facebook

Facebook no deja leer grupos sin iniciar sesión, así que el scraper usa un navegador real con una sesión guardada. Por defecto usa **Microsoft Edge**, que ya viene en Windows, así que no hay que descargar otro navegador. Se cambia con `FB_NAVEGADOR` en `.env`: `chrome` para Google Chrome, o `chromium` después de correr `npx playwright install chromium`. En Windows con Smart App Control activado, el Chromium de Playwright puede ser bloqueado; por eso el valor por defecto es Edge.

1. **Usa una cuenta secundaria**, no tu cuenta personal. Automatizar Facebook va contra sus términos y la cuenta puede ser bloqueada.
2. Con esa cuenta, únete a los grupos de empleo de San Juan del Río y copia sus URLs en `FB_GRUPOS` del `.env`.
3. Ejecuta `npm run fb:login`: se abre un navegador, inicias sesión a mano y la sesión queda en `.fb-sesion/` (ignorada por git; **no la subas**, contiene tus cookies).
4. Ejecuta `npm run scrape -- facebook`. Con `FB_HEADLESS=false` puedes ver lo que hace.

Solo se guardan las publicaciones que parecen ofertas (filtro por palabras como "vacante", "solicitamos", "sueldo"); se descartan las de personas buscando trabajo. Facebook cambia su HTML seguido: si deja de encontrar publicaciones, ajusta los selectores en `EXTRAER_POSTS` de `src/scrapers/facebook/index.ts`. Si la sesión expira, vuelve a correr `npm run fb:login`.
