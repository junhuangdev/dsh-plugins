#!/bin/bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
OUT="${TMPDIR:-/tmp}/dsh-desk-widget-layout-tests-$$"
trap 'rm -f "$OUT"' EXIT

swiftc -O -swift-version 5 -parse-as-library \
  "$ROOT/WidgetGeometry.swift" \
  "$ROOT/../test/widget-geometry.test.swift" \
  -o "$OUT"
"$OUT"
