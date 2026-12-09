# Imagen de producción de Bolsa SJR.
# SQLite vive en un disco persistente montado en /var/data (ver render.yaml).

# ── Compilación ──
FROM node:24-slim AS compilacion
WORKDIR /app
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
# El scraper de Facebook no corre en el servidor: no hace falta descargar navegadores.
ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1

COPY package.json package-lock.json ./
COPY prisma/schema.prisma ./prisma/schema.prisma
RUN npm ci

COPY tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN npx prisma generate && npm run build && npm prune --omit=dev

# ── Ejecución ──
FROM node:24-slim
WORKDIR /app
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production \
    PORT=3000 \
    DATABASE_URL="file:/var/data/bolsa.db" \
    SCRAPER_FUENTES="computrabajo"

COPY --from=compilacion /app/node_modules ./node_modules
COPY --from=compilacion /app/dist ./dist
COPY package.json ./
COPY prisma/schema.prisma ./prisma/schema.prisma
COPY public ./public

EXPOSE 3000
# Crea o actualiza las tablas (sin borrar datos) y levanta el servidor.
CMD ["sh", "-c", "mkdir -p /var/data && npx prisma db push --skip-generate && node dist/server.js"]
