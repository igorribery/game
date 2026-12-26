// O que existe dentro de cada prédio da vila.
import { huntById } from "../../../shared/catalog.js";
import type { GameView } from "../../../shared/view.js";
import { bagTab } from "./bag.js";
import { paint } from "./dom.js";
import { forgeTab } from "./forge.js";
import { heroesTab } from "./heroes.js";
import type { Tab } from "./ui.js";
import { PLACE_IDS, type PlaceId } from "./village.js";

interface PlaceDef {
  name: string;
  about: string;
  /** O portão não usa painel: mostra a luta e as hunts. */
  tab: Tab | null;
}

export const GATE: PlaceId = "gate";

const templeTab: Tab = {
  render(root) {
    paint(root, `<h3>Prédios da vila</h3>
      <ul class="plain">${PLACE_IDS.map((id) => `<li class="row apart"><b>${PLACES[id].name}</b><span>Nível 1</span></li>`).join("")}</ul>
      <p class="mut">As evoluções ainda não estão abertas. Falta decidir o benefício de cada nível.</p>`);
  },
  handle() {},
};

const alchemyTab: Tab = {
  render(root) {
    paint(root, "<p>O caldeirão ainda está frio. As poções chegam em uma próxima etapa.</p>");
  },
  handle() {},
};

export const PLACES: Readonly<Record<PlaceId, PlaceDef>> = {
  gate: { name: "Portão", about: "Escolha a hunt e veja a luta.", tab: null },
  temple: { name: "Templo central", about: "O coração da vila.", tab: templeTab },
  forge: { name: "Forja", about: "Junte peças iguais para subir a raridade.", tab: forgeTab },
  training: { name: "Centro de Treinamento", about: "Monte o grupo. Quem fica treina a skill.", tab: heroesTab },
  alchemy: { name: "Alquimia", about: "Lugar das poções.", tab: alchemyTab },
  depot: { name: "Depósito", about: "Equipe, venda ou desmonte o que caiu.", tab: bagTab },
};

export const huntStatus = ({ hunt, team }: Pick<GameView, "hunt" | "team">): string =>
  `${team.length > 1 ? `Seus <b>${team.length}</b> heróis estão caçando` : "Seu herói está caçando"} em <b>${huntById(hunt.id).name}</b>, andar <b>${hunt.floor}</b>.`;
