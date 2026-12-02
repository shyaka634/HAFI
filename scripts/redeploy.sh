#!/bin/sh
set -eu

cd "$(dirname "$0")/.."

if [ ! -f .env ]; then
  echo "Missing .env. Refusing to replace the running app." >&2
  exit 1
fi

docker build -t hafi:local .
docker rm -f hafi
docker run -d \
  --name hafi \
  --restart unless-stopped \
  -p 3015:3000 \
  --env-file .env \
  hafi:local
docker ps --filter name=^hafi$ --format '{{.Names}} {{.Status}} {{.Ports}}'
