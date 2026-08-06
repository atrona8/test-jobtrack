# syntax=docker/dockerfile:1
#
# Image unique (T028) utilisée pour TOUTES les instances applicatives
# Next.js identiques (N >= 2, docker-compose.yml) ET pour le processus de
# passerelle (`gateway/`) — même dépôt/code source, même image finale ;
# seule la commande de démarrage diffère (`docker-entrypoint.sh`, premier
# argument "app" ou "gateway", voir docker-compose.yml).
#
# Démarrer toute la simulation (Postgres + passerelle + N instances) :
#   docker compose up --build
# Simuler la panne d'une instance (quickstart.md, Scénario 4) :
#   docker compose stop app-2
# La relancer :
#   docker compose start app-2

FROM node:20-alpine AS deps
# Prisma a besoin de ces libs sur Alpine pour son moteur de requête natif.
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app
COPY package.json package-lock.json ./
# `prisma/` DOIT être copié avant `npm ci` : le `postinstall` de
# package.json exécute `prisma generate`, qui échoue si le schéma n'est pas
# encore présent dans l'image à ce moment-là (npm exécute le hook
# automatiquement pendant `npm ci`, pas seulement lors d'un futur appel
# explicite ci-dessous).
COPY prisma ./prisma
RUN npm ci
# Redondant avec le `postinstall` ci-dessus dans le cas nominal, gardé
# explicite : rend cette étape indépendante d'un hook implicite si
# `package.json` change un jour, sans coût (no-op si déjà généré).
RUN npx prisma generate
# `tsx` exécute directement `gateway/server.ts` (TypeScript, alias `@/*`
# résolus via tsconfig.json — voir le commentaire en tête de
# `gateway/server.ts`) sans étape de compilation séparée. Installé ici, dans
# l'image seulement, sans toucher package.json/package-lock.json du dépôt
# (hors du périmètre `owned_files` de ce WP) : c'est un outil d'exécution,
# pas une dépendance ajoutée à la logique de la passerelle elle-même — celle
# -ci reste strictement limitée à `node:http`/`node:crypto` (research.md,
# Décisions 5/6/8).
RUN npm install --no-save tsx@4.23.9

FROM deps AS builder
WORKDIR /app
COPY . .
# `next build` ne se connecte pas réellement à Postgres (Prisma Client se
# connecte paresseusement à la première requête), mais `schema.prisma`
# exige une valeur syntaxiquement valide pour `env("DATABASE_URL")` — une
# valeur factice suffit, jamais utilisée pour une vraie connexion.
ENV DATABASE_URL="postgresql://build:build@localhost:5432/build"
RUN npm run build

FROM node:20-alpine AS runtime
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/gateway ./gateway
COPY --from=builder /app/src ./src
# `/documentation` (src/lib/docs-explorer.ts) lit ces deux dossiers
# directement sur le disque à chaque requête (pas de contenu bundlé par
# `next build`) — sans cette copie, la page se rend sans erreur mais
# entièrement vide dans le conteneur (bug constaté manuellement le
# 2026-08-06 : `getDocumentGroups()` renvoie silencieusement `[]` quand le
# dossier est absent, voir `docs-explorer.ts`).
COPY --from=builder /app/docs ./docs
COPY --from=builder /app/kitty-specs ./kitty-specs
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/next.config.ts ./next.config.ts
COPY --from=builder /app/tsconfig.json ./tsconfig.json
COPY docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x ./docker-entrypoint.sh

# Port applicatif interne (instances Next.js) et port de la passerelle.
# EXPOSE est purement documentaire ici : aucune instance applicative ne
# publie de port vers l'hôte dans docker-compose.yml (seule la passerelle
# le fait) — voir contracts/gateway-behavior.md, "Routage", point 1.
EXPOSE 3000
EXPOSE 8080

ENTRYPOINT ["./docker-entrypoint.sh"]
CMD ["app"]
