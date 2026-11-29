// Recursos dos cartões no build: ranking e séries dos snapshots, fotos conferidas por
// prepararFotos e ícones lidos do repositório. Importado por cartoes.tsx.

import { bandeiraCartao } from "./bandeiras-cartao";
import { fonteDoJogo } from "./dados";
import { fotoPronta } from "./fotos-cartao";
import { iconeFaccaoCartao } from "./icones-faccao-cartao";
import { iconeJogoCartao } from "./icones-jogo-cartao";
import { dataDaColeta, rankingDoJogo, serieDaConta } from "./ranking";
import { usarRecursos } from "./recursos-cartao";

usarRecursos({
  ranking: rankingDoJogo,
  serie: serieDaConta,
  dataColeta: dataDaColeta,
  fonte: fonteDoJogo,
  foto: fotoPronta,
  iconeFaccao: iconeFaccaoCartao,
  iconeJogo: iconeJogoCartao,
  bandeira: bandeiraCartao,
});
