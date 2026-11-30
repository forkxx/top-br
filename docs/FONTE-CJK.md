# Fonte para chinês, japonês, coreano e cirílico nos nicks

Os cartões PNG (Satori) e a animação (canvas) usam a mesma regra de nick (`nickDoCartao`), então um nick aparece
igual nos dois. Letras que não existem em Barlow/Inter caem na família `CJK`, listada depois delas em `fontFamily`
(por exemplo `"Barlow, CJK"`).

## Arquivos (`assets/fonts/`)

- `cjk-subconjunto.woff`: subconjunto do WenQuanYi Zen Hei (licença GPLv2 com exceção de fonte), com GB2312,
  Big5 nível 1, JIS nível 1, hangul de KS X 1001, kana, bopomofo, símbolos CJK e cirílico (cerca de 1,8 MB).
- `cjk-cobertura.txt`: todos os caracteres do subconjunto, lidos em `COBERTURA_CJK` (`src/lib/fontes-cartao.ts`).
  `letraNaFonte` só mantém uma letra se ela estiver em Barlow/Inter ou nessa lista.

## Como regerar

1. Baixe o WenQuanYi Zen Hei (`wqy-zenhei.ttc`).
2. Liste os caracteres desejados num arquivo de texto (um bloco por conjunto: GB2312, Big5 nível 1, JIS nível 1,
   hangul de KS X 1001, kana, bopomofo, símbolos CJK, cirílico).
3. Gere o subconjunto: `pyftsubset wqy-zenhei.ttc --font-number=0 --text-file=caracteres.txt --flavor=woff --output-file=cjk-subconjunto.woff`
4. Salve a lista final em `cjk-cobertura.txt` (os caracteres que o subconjunto realmente contém).

## Limites

- Emojis e símbolos continuam fora dos nicks.
- O gerador da carta de jogador, que roda no navegador, ainda usa só Barlow e Inter.
