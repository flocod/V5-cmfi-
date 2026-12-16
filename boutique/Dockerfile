FROM node:22-bookworm-slim AS build
WORKDIR /app

COPY package*.json ./
RUN npm install --no-audit --no-fund

COPY . .

ARG MEDUSA_BACKEND_URL=https://boutique.cmfidouala.com
ENV NODE_ENV=production \
    DATABASE_URL=postgres://build:build@127.0.0.1:5432/build \
    REDIS_URL=redis://127.0.0.1:6379 \
    JWT_SECRET=build-placeholder \
    COOKIE_SECRET=build-placeholder \
    STORE_CORS=http://localhost:3000 \
    ADMIN_CORS=http://localhost:9000 \
    AUTH_CORS=http://localhost:3000 \
    MEDUSA_BACKEND_URL=${MEDUSA_BACKEND_URL} \
    DIKALO_API_KEY=build-placeholder \
    DIKALO_BUSINESS_ID=build-placeholder \
    NODE_OPTIONS=--max-old-space-size=1536

RUN npm run build && cd .medusa/server && npm install --omit=dev --no-audit --no-fund

FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production \
    PORT=9000
COPY --from=build /app/.medusa/server ./
EXPOSE 9000
CMD ["sh", "-c", "npx medusa db:migrate && npx medusa start"]
