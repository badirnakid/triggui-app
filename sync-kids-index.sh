#!/bin/bash
# 🌒 Script para mantener public/kids/index.html al día con public/index.html: scripts/gemelas.mjs
# Ejecutar antes de cada commit que modifique public/index.html
# (también puedes ponerlo en un git pre-commit hook)
set -e
cd "$(dirname "$0")"
node scripts/gemelas.mjs
