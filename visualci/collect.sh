#!/usr/bin/env bash
# Copies every Playwright snapshot (rewritten by --update-snapshots=all, so
# each one is this commit's render) into visualci-out/, named by its test
# folder and snapshot name without the "<spec>-snapshots" part.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf visualci-out
find packages/e2e/tests -path '*-snapshots/*' -name '*.png' | while read -r f; do
  rel="${f#packages/e2e/tests/}"
  rel="$(printf '%s' "$rel" | sed -E 's#/[^/]+\.spec\.ts-snapshots/#/#')"
  mkdir -p "visualci-out/$(dirname "$rel")"
  cp "$f" "visualci-out/$rel"
done
find visualci-out -name '*.png' | wc -l
