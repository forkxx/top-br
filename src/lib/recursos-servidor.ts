// Recursos dos cartões no build: ranking e séries dos snapshots, fotos conferidas por
// prepararFotos e ícones lidos do repositório. Importado por cartoes.tsx.

import { bandeiraCartao } from "./bandeiras-cartao";
import { fonteDoJogo } from "./dados";
import { usarCoberturaExtra } from "./cartoes-desenho";
import { COBERTURA_CJK } from "./fontes-cartao";
import { fotoPronta } from "./fotos-cartao";
import { iconeFaccaoCartao } from "./icones-faccao-cartao";
import { iconeJogoCartao } from "./icones-jogo-cartao";
import { dataDaColeta, janelaDoPeriodo, rankingDoJogo, serieDaConta } from "./ranking";
import { usarRecursos } from "./recursos-cartao";

// No build, os PNGs têm a fonte de reserva para chinês, coreano, japonês e cirílico: esses nicks ficam como são.
usarCoberturaExtra((c) => COBERTURA_CJK.has(c));

usarRecursos({
  ranking: rankingDoJogo,
  serie: serieDaConta,
  janela: janelaDoPeriodo,
  dataColeta: dataDaColeta,
  fonte: fonteDoJogo,
  foto: fotoPronta,
  iconeFaccao: iconeFaccaoCartao,
  iconeJogo: iconeJogoCartao,
  bandeira: bandeiraCartao,
});
