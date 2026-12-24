#!/bin/sh
set -eu

cd "$(dirname "$0")"

case "${1:-}" in
  --down)
    docker compose down
    ;;
  --reset)
    docker compose down -v
    docker compose up -d --build
    ;;
  *)
    docker compose up -d --build
    echo "CoGraph WordPress запускается..."
    echo "Сайт:      http://localhost:${WP_PORT:-8081}/"
    echo "WP Admin:  http://localhost:${WP_PORT:-8081}/wp-admin/"
    echo "REST API:  http://localhost:${WP_PORT:-8081}/wp-json/cograph-graph/v1/health"
    ;;
esac
