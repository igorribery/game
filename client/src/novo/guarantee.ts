// Quadro da garantia da fusão: cada erro enche um trecho da barra, e com ela cheia o próximo acerto é certo.
import { TIERS, type Tier } from "../../../shared/catalog.js";
import { PITY_POINTS } from "../../../shared/items.js";

/** `of`: a raridade que vai sair. */
export function guarantee(pity: number, chance: number, of: Tier, level: number): string {
  const total = TIERS[(of - 1) as Tier].guarantee;
  const done = Math.min(total, pity / PITY_POINTS);
  const left = chance >= 100 ? 0 : total - done;
  const name = `<b style="color:${TIERS[of].color}">${TIERS[of].name.toUpperCase()}</b>`;
  const bar = Array.from({ length: total }, (_, i) => `<i class="${i < done ? "on" : ""}"></i>`).join("");
  return `<div class="pity" title="Cada erro soma ${PITY_POINTS}% na próxima tentativa. Acertou, a barra zera.">
    <header><h3><i aria-hidden="true">★</i>Garantia</h3><small>nível ${level}</small><output>${done}/${total}</output></header>
    <div class="pity-bar" aria-hidden="true">${bar}</div>
    <p>${left ? `Mais ${left} ${left > 1 ? "erros" : "erro"} e vem ${name} garantido` : `A próxima vem ${name} garantido`}</p></div>`;
}
