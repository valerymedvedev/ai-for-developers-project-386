#!/usr/bin/env bash
set -euo pipefail
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
DATABASE_PATH="$dir/calendar.sqlite" npx playwright test
