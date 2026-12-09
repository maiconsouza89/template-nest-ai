#!/usr/bin/env bash
# Cria um repositório git novo com a fixture das avaliações.
# Uso: setup.sh <pasta de destino, inexistente ou vazia>
set -eu
dest="$1"
mkdir -p "$dest"
cp -R "$(dirname "$0")/fixture/." "$dest"
mv "$dest/gitignore" "$dest/.gitignore"
cd "$dest"
git init -q -b main
git -c user.name="Eval" -c user.email="eval@example.com" add -A
git -c user.name="Eval" -c user.email="eval@example.com" commit -q -m "chore: initial task list"
echo "$dest"
