#!/usr/bin/env bash
set -euo pipefail

# Prettier 3.10.3 может отметить файл проверенным даже при ошибке парсинга.
# Публикуем кеш только после успешной проверки всего набора.
mkdir -p .turbo
cache=.turbo/prettier-cache
work=$(mktemp -d .turbo/prettier.XXXXXXXX)
trap 'rm -rf "$work"' EXIT

if [[ -f "$cache" ]]; then
  cp "$cache" "$work/cache"
fi
prettier --check "$@" --cache --cache-strategy content --cache-location "$work/cache"
mv -f "$work/cache" "$cache"
