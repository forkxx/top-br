#!/usr/bin/env bash
# Grava a coleta na main sem depender de rebase. Duas coletas podem rodar perto uma da outra
# (agendada e manual) e as duas mexem em dados/estado.json; um rebase comum para no conflito.
# Aqui os arquivos novos desta coleta são guardados, o repositório volta para a main mais
# recente, os arquivos são copiados de volta e o estado.json é juntado jogo a jogo, ficando
# com a tentativa mais recente de cada jogo.
set -euo pipefail

git add dados
if git diff --cached --quiet; then
  echo "Nada mudou."
  echo "mudou=false" >> "${GITHUB_OUTPUT:-/dev/null}"
  exit 0
fi

guarda=$(mktemp -d)
git diff --cached --name-only --diff-filter=AM -z | while IFS= read -r -d '' f; do
  mkdir -p "$guarda/$(dirname "$f")"
  cp "$f" "$guarda/$f"
done
git diff --cached --name-only --diff-filter=D > "$guarda/.removidos"

for i in 1 2 3 4; do
  git fetch -q origin main
  git reset -q --hard origin/main
  base=$(mktemp)
  cp dados/estado.json "$base" 2>/dev/null || echo "{}" > "$base"
  (cd "$guarda" && find . -type f ! -name .removidos -print0) | while IFS= read -r -d '' f; do
    mkdir -p "$(dirname "$f")"
    cp "$guarda/$f" "$f"
  done
  while IFS= read -r f; do [ -n "$f" ] && rm -f "$f"; done < "$guarda/.removidos"
  if [ -f "$guarda/dados/estado.json" ]; then
    node -e '
      const fs = require("fs");
      const [base, nosso, destino] = process.argv.slice(1);
      const a = JSON.parse(fs.readFileSync(base, "utf8"));
      const b = JSON.parse(fs.readFileSync(nosso, "utf8"));
      for (const [jogo, e] of Object.entries(b)) {
        if (!a[jogo] || (e.ultimaTentativa ?? "") >= (a[jogo].ultimaTentativa ?? "")) a[jogo] = e;
      }
      fs.writeFileSync(destino, JSON.stringify(a, null, 2) + "\n");
    ' "$base" "$guarda/dados/estado.json" dados/estado.json
  fi
  git add -A dados
  if git diff --cached --quiet; then
    echo "Nada mudou depois de juntar com a main."
    echo "mudou=false" >> "${GITHUB_OUTPUT:-/dev/null}"
    exit 0
  fi
  git commit -q -m "Coleta de rankings $(date -u +%Y-%m-%dT%H:%MZ)"
  if git push -q origin HEAD:main; then
    echo "mudou=true" >> "${GITHUB_OUTPUT:-/dev/null}"
    # Só dados/cache/ mudou (por exemplo a leitura completa do AoE2 numa chamada vazia): nada muda no
    # site, então ele não é publicado de novo.
    if git diff --name-only HEAD~1 HEAD | grep -qv '^dados/cache/'; then
      echo "publicar=true" >> "${GITHUB_OUTPUT:-/dev/null}"
    else
      echo "Só dados/cache/ mudou: o site não precisa ser publicado."
    fi
    exit 0
  fi
  sleep $((i * 5))
done

echo "Não foi possível enviar a coleta para a main." >&2
exit 1
