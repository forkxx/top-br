// Links para o perfil do jogador nos sites de referência de cada jogo.
// A URL é montada a partir do id que a coleta já guarda; quando o id não serve
// para o site, o link não aparece (nada de link quebrado).
// Formatos conferidos em 29/11/2026 abrindo perfis reais:
// - W3Champions: /player/<BattleTag codificada>      (PaTo#12362)
// - AoE II Companion: /players/<profile_id>          (199170)
// - AoE2 Insights: /user/<profile_id>/               (mesmo profile_id da Relic)
// - aoe4world: /players/<profile_id>                 (26264739)
// - aomstats: /profile/<profile_id>                  (1073744706)
// - SC2Pulse: /sc2/?type=character&id=<personagem>&m=1 (formato descrito pelo autor do site)
// - CBSC2: a ladder não tem página por jogador (o nick na tabela aponta para "#") e o id de usuário
//   dela não é o dos perfis em /cbsc2/player/<id>; o link vai para a ladder, onde o jogador aparece.

import type { Conta, JogoId } from "./tipos";

export interface LinkExterno {
  site: string;
  url: string;
}

const numerico = (id: string | null | undefined): id is string => !!id && /^\d+$/.test(id);

export function linksExternos(jogoId: JogoId, idExterno: string, idPerfil?: string | null): LinkExterno[] {
  switch (jogoId) {
    case "wc3":
      return /^[^#\s]+#\d+$/.test(idExterno)
        ? [{ site: "W3Champions", url: `https://w3champions.com/player/${encodeURIComponent(idExterno)}` }]
        : [];
    case "aoe2":
      return numerico(idExterno)
        ? [
            { site: "AoE II Companion", url: `https://www.aoe2companion.com/players/${idExterno}` },
            { site: "AoE2 Insights", url: `https://www.aoe2insights.com/user/${idExterno}/` },
          ]
        : [];
    case "aoe4":
      return numerico(idExterno) ? [{ site: "aoe4world", url: `https://aoe4world.com/players/${idExterno}` }] : [];
    case "aom":
      return numerico(idExterno) ? [{ site: "aomstats", url: `https://aomstats.io/profile/${idExterno}` }] : [];
    case "sc2": {
      if (idExterno.startsWith("cbsc2-")) return [{ site: "Ladder da CBSC2", url: "https://www.cecesports.com/cbsc2/ladder" }];
      // Conta da lista curada já é o id do personagem; profissional ("pro-<id>") usa o personagem guardado pela coleta.
      const personagem = numerico(idExterno) ? idExterno : idPerfil;
      return numerico(personagem)
        ? [{ site: "SC2Pulse", url: `https://sc2pulse.nephest.com/sc2/?type=character&id=${personagem}&m=1` }]
        : [];
    }
    default:
      return [];
  }
}

export const linksDaConta = (c: Conta) => linksExternos(c.jogoId, c.idExterno, c.idPerfil);
