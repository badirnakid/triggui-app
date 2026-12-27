#!/bin/bash
# 🌒 Script para mantener las gemelas de public/index.html al día (Kids, inglés y Kids en inglés): scripts/gemelas.mjs
# Ejecutar antes de cada commit que modifique public/index.html
# (también puedes ponerlo en un git pre-commit hook)
set -e
cd "$(dirname "$0")"
node scripts/gemelas.mjs
