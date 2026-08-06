#!/bin/sh
# Point d'entrée partagé par toutes les instances applicatives ET par la
# passerelle (T028) — même image, comportement au démarrage choisi via le
# premier argument ("app" ou "gateway", voir docker-compose.yml / `command:`
# de chaque service).
set -e

case "$1" in
  gateway)
    echo "[gateway] Démarrage de la passerelle (load balancer + contrôle de santé)..."
    exec npx tsx gateway/server.ts
    ;;
  app|*)
    echo "[app] Application des migrations Prisma (schéma à jour avant next start)..."
    npx prisma migrate deploy
    echo "[app] Démarrage de l'instance applicative Next.js..."
    exec npx next start -p 3000
    ;;
esac
