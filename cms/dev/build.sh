#!/usr/bin/env bash
# Builds or deploys the dev image: cms/Dockerfile + dev/Dockerfile.append.
#   dev/build.sh generate       write dev/Dockerfile.generated
#   dev/build.sh build          build $GS_DEV_IMAGE with local docker
#   dev/build.sh deploy         build and deploy to globalstatus-cms-dev only (no extra options)
set -euo pipefail
cd "$(dirname "$0")/.."
APP=globalstatus-cms-dev
# Checked before anything else, and no pass-through options: a later --app or
# --config would override the dev target and could deploy to stage or production.
if [ "${1:-generate}" = deploy ] && [ "$#" -gt 1 ]; then
  shift
  echo "dev/build.sh deploy takes no extra options (got: $*); the target app and config are fixed to globalstatus-cms-dev." >&2
  exit 2
fi
SHA="${GS_DEV_COMMIT:-$(git rev-parse --short=12 HEAD)}"
bash dev/check.sh
{ cat Dockerfile; cat dev/Dockerfile.append; } > dev/Dockerfile.generated

case "${1:-generate}" in
  generate) ;;
  build)
    docker build -f dev/Dockerfile.generated --build-arg "GS_DEV_COMMIT=$SHA" -t "${GS_DEV_IMAGE:-gs-cms-dev:local}" . ;;
  deploy)
    shift
    FLY="$(command -v flyctl || command -v fly)"
    exec "$FLY" deploy . --app "$APP" --config fly.dev.toml --dockerfile "$PWD/dev/Dockerfile.generated" \
      --build-arg "GS_DEV_COMMIT=$SHA" --ha=false ;;
  *) echo "usage: dev/build.sh generate|build|deploy" >&2; exit 2 ;;
esac
