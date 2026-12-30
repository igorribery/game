# Prédios da vila — plano de construção

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Seis prédios que o jogador evolui do nível 1 ao 10, forja na hora, e ausência com 12 horas de masmorra, 24 de treino e até 7 dias com varinha.

**Architecture:** As regras ficam em `shared/` e são chamadas pelo servidor, que é o dono do estado; a tela só mostra. Um módulo novo, `shared/buildings.ts`, guarda níveis, custos e bônus, e os sistemas de hoje perguntam o bônus a ele. No mapa, o chão e os prédios passam a ser desenhos separados, saídos do mesmo `arte3d`.

**Tech Stack:** TypeScript, Express, better-sqlite3, esbuild, `node --test` com tsx, Go e Pillow para a arte.

**Spec:** `docs/superpowers/specs/2026-12-30-predios-da-vila-design.md`

## Global Constraints
- Trabalhar direto no projeto, sem cópia. **Sem commit**: só quando o Igor pedir. Cada tarefa acaba com os testes dela passando.
- Há muita mudança não gravada de outros trabalhos na mesma pasta: não desfazer nem reformatar nada fora da tarefa.
- `bônus = valor por nível × nível`, e o nível 1 já conta. Valores: Masmorras 0,01; Treinamento 0,02; Forja 0,01; Alquimia 0,02; Templo 0,01; Depósito 0,02.
- Custo dos níveis 2 a 10: ouro 1.000, 4.000, 12.000, 30.000, 80.000, 180.000, 500.000, 1.500.000, 5.000.000; material 50, 100, 200, 300, 400, 600, 1.000, 1.500, 2.500; essência 0, 0, 0, 100, 0, 0, 500, 0, 3.000. Herói exigido: `ITEM_LEVELS[nível - 2]`.
- Famílias: gate bone, training leather, forge metal, alchemy gem, temple cloth, depot wood.
- Desenho: fase 1 nos níveis 1–4, fase 2 nos 5–7, fase 3 nos 8–10.
- Nenhum bônus em ouro, chave, bosses, chefes ou monstro dourado.
- Telas: texto em português, sem frase miúda explicando regra, sem rolar a página a partir de 1100 px.
- Cada mudança do jogo gravado tem a própria versão (21, 22, 23): o servidor local pode gravar a conta do Igor entre uma tarefa e outra.
- Testes rápidos: `node --import tsx --test <arquivo>`. Os três `pace-*.test.ts` são lentos e só rodam na Tarefa 8.

## Review Focus
1. Clique duplo em Evoluir: o segundo pedido não pode pagar o nível seguinte sem o jogador querer (Tarefa 1).
2. Desmontar peças uma a uma ou todas juntas rende o mesmo, sem perder fração (Tarefa 2).
3. Conta com pedidos caros na fila da Forja, alguns pagos com receita antiga: tudo é entregue, uma vez só (Tarefa 3).
4. Navegador fechado no meio de uma luta com chefe, ou com arma de treino em uso: a luta termina e a arma é gasta como no treino normal (Tarefa 4).
5. Prédio pequeno no mapa: o rei anda onde o prédio grande ficaria, e nunca fica preso quando ele cresce (Tarefa 7).

---

### Tarefa 1: Níveis, custos e a ação de evoluir

**Files:**
- Create: `shared/buildings.ts`, `tests/shared/buildings.test.ts`
- Modify: `shared/state.ts` (`GameState`, `newGame`, `STATE_VERSION` 21), `shared/upgrade.ts` (`fromVersion20`), `server/src/routes/game.ts` (ação `build`)
- Test: também `tests/shared/upgrade.test.ts`, `tests/server/game.test.ts`

**Interfaces — Produces:**
```ts
export const BUILDING_IDS = ["gate", "temple", "forge", "training", "alchemy", "depot"] as const;
export type BuildingId = (typeof BUILDING_IDS)[number];
export type Buildings = Record<BuildingId, number>;            // GameState.buildings
export const MAX_BUILDING = 10;
export interface BuildCost { level: number; gold: number; family: Family; rank: Rank; material: number; essence: number } // level: herói exigido
export const newBuildings: () => Buildings;                     // tudo em 1
export const phaseOf: (level: number) => 0 | 1 | 2;
export const bonusAt: (id: BuildingId, level: number) => number; // 0.04 na Forja nível 4
export const bonusOf: (state: Pick<GameState, "buildings">, id: BuildingId) => number;
export const buildCost: (id: BuildingId, level: number) => BuildCost | null; // nulo no nível 10
export const stockFor: (materials: GameState["materials"], cost: BuildCost) => number; // da faixa pedida para cima
export const missingToBuild: (state: GameState, id: BuildingId) => string | null;
export function build(state: GameState, id: BuildingId, from: number): void; // from: nível que o jogador viu
```
`Buildings` pode morar em `state.ts` se o import circular atrapalhar.

- [ ] **Passo 1: testes que falham** em `buildings.test.ts`:
```ts
test("each level asks for its hero, gold, material and essence", () => {
  assert.deepEqual(buildCost("forge", 1), { level: 1, gold: 1000, family: "metal", rank: 0, material: 50, essence: 0 });
  assert.deepEqual(buildCost("depot", 4), { level: 40, gold: 30_000, family: "wood", rank: 3, material: 300, essence: 100 });
  assert.deepEqual(buildCost("temple", 9), { level: 250, gold: 5_000_000, family: "cloth", rank: 8, material: 2500, essence: 3000 });
  assert.equal(buildCost("gate", 10), null);
});
test("the drawing changes at levels 5 and 8", () => assert.deepEqual([1, 4, 5, 7, 8, 10].map(phaseOf), [0, 0, 1, 1, 2, 2]));
test("a higher band pays too, and the asked band goes first", () => {
  // rico em ouro, herói nível 1, metal0 = 30, metal2 = 40
  build(s, "forge", 1);
  assert.deepEqual([s.buildings.forge, s.materials.metal0, s.materials.metal2, s.gold], [2, 0, 20, before - 1000]);
});
test("a repeated click does not buy the next level", () => assert.throws(() => build(s, "forge", 1), RuleError)); // já está no 2
```
  Mais um teste em laço: sem herói, sem ouro, sem material, sem essência, prédio desconhecido (`"castle"`, `"__proto__"`) e nível 10 lançam `RuleError` e deixam o estado igual (`structuredClone` antes, `deepEqual` depois).
- [ ] **Passo 2:** rodar e ver falhar por módulo inexistente.
- [ ] **Passo 3:** escrever `buildings.ts` com as tabelas das Global Constraints.
- [ ] **Passo 4:** `newGame` com `buildings: newBuildings()`; `fromVersion19` passa a gravar `version: 20` fixo e `fromVersion20` grava 21 com `buildings: newBuildings()`. Teste em `upgrade.test.ts`: conta da versão 20 chega com tudo em 1, e ouro, essência, material e peças iguais.
- [ ] **Passo 5:** rota `build: (state, { id, from, confirm })`. Do nível 7 para cima (gasto de 500 mil ou mais) exige `confirm: true`, com o mesmo erro 409 `code: "confirm"` que `confirmed` usa. Testes no servidor: sem `confirm` dá 409 e nada muda; o mesmo `requestId` duas vezes sobe um nível só.
- [ ] **Passo 6:** rodar os três arquivos de teste e `npm run typecheck`. Esperado: tudo passa.

### Tarefa 2: Os bônus nas regras

**Files:**
- Modify: `shared/advance.ts`, `shared/potions.ts`, `shared/items.ts`, `shared/work.ts`, `shared/state.ts`
- Test: `tests/shared/buildings.test.ts`, e os valores que mudam em `advance`, `items`, `chefes`, `potions`, `wands` e `work`

**Interfaces — Consumes:** `bonusOf`. **Produces:**
```ts
export const xpBoost: (buffs: Buffs, building?: number) => number;                    // 1 + poção + prédio
export const materialChance: (hunt: HuntDef, building?: number) => number;
export const extractChance: (building?: number) => number;                            // substitui o uso direto de EXTRACT_CHANCE
export const captainPieceChance: (hunt: HuntDef, building?: number) => number;
export const meltEssence: (state: Pick<GameState, "buildings">, tier: Tier, count: number) => number;
export function fuseChance(state: Pick<GameState, "pity" | "work" | "buildings">, kind: Kind, tier: Tier, boost: number): number;
```

- [ ] **Passo 1: testes que falham**, com o prédio no nível 10 contra a mesma conta no nível 1:
```ts
assert.ok(Math.abs(xpBoost({ xp: potion }, 0.1) - 1.6) < 1e-9);          // soma, não multiplica
assert.ok(Math.abs(materialChance(huntById("rats"), 0.1) - 0.11) < 1e-9); // rats é do tipo sem materialBoost; se não for, usar uma que seja
assert.equal(fuseChance(forgeAt10, SWORD, 3, 0), 16.5);                   // base 15
assert.equal(meltEssence(depotAt10, 3, 10), 96);                          // 8 × 10 × 1,2
```
  E ainda: desmontar 10 peças uma a uma deixa a mesma essência que desmontar as 10 juntas; a mesma caçada com a mesma semente dá o **mesmo ouro e as mesmas chaves** por monstro com Masmorras 1 e 10; 100 abates que contam somam 110 com o Templo 10; uma hora de treino e uma de varinha rendem `1,2 ÷ 1,02` vezes o do nível 1, com as mesmas cargas gastas; vencer um chefe paga a mesma essência com o Depósito 1 e 10; em 5.000 lotes de elixir com a Alquimia 10, os extras ficam entre 18% e 22%, e os pontos de alquimia são os de 5.000 lotes.
- [ ] **Passo 2:** rodar e ver falhar.
- [ ] **Passo 3:** aplicar. O treino entra em `gain`, que serve ao treino comum e à varinha. O sorteio da Alquimia usa `nextRandom(state)` em `finishOne`. Abates e essência são guardados com duas casas (`Math.round(x * 100) / 100`), para a soma de frações não virar 10,99999.
- [ ] **Passo 4:** corrigir os testes antigos cujo valor mudou por causa do 1% ou 2% do nível 1 (por exemplo, `fuseChance` de 35 vira 35,35). Mudar só o número esperado, calculado pela fórmula, nunca a folga.
- [ ] **Passo 5:** rodar `tests/shared` menos os `pace-*`. Esperado: tudo passa.

### Tarefa 3: Forja na hora

**Files:**
- Modify: `shared/state.ts` (`Work`, `Order`, versão 22), `shared/work.ts`, `shared/upgrade.ts`, `shared/advance.ts`, `server/src/routes/game.ts`, `client/src/novo/{workshop,forge,alchemy,hud,main,village-screen,chest}.ts`, `tests/shared/player-bot.ts`
- Test: `tests/shared/work.test.ts`, `tests/shared/upgrade.test.ts`, `tests/server/game.test.ts`, `tests/client/{dom,supplies,village}.test.ts`

**Interfaces — Produces:**
```ts
export interface Work { queue: Order[]; elapsed: number; skills: Record<Workshop, Training>; clock: number } // fila só da Alquimia
export type Order = ({ grade: number } | { potion: PotionId }) & { count: number; paidGold?: number };
export interface PieceOrder { kind: Kind; tier: Tier; count: number }
export function forge(state: GameState, piece: PieceOrder): void;                       // paga, entrega e dá os pontos
export function cancelOrder(state: GameState, index: number, expected: Order): void;
```
Saem `goToWork`, a rota `/work`, `Work.place` e o botão "Trabalhar aqui agora".

- [ ] **Passo 1: testes que falham:**
```ts
forge(s, { kind: 0, tier: 0, count: 3 });
assert.deepEqual([s.bag[0][0], s.gold, s.work.skills.forge.points], [bag + 3, gold - 60, 12]);
```
  Também: as recusas de hoje (nível da forja, nível do herói, falta de material ou ouro, quantidade 0, 1000, 1,5, Celestial) não mudam nada; fazer 999 de uma vez sobe a forja vários níveis; a alquimia anda igual com o jogo aberto ou fechado.
- [ ] **Passo 2:** teste da versão 21 para a 22: fila da Forja com `{ kind, tier: 3, count: 2, paid: {...} }` e `{ kind, tier: 0, count: 5 }`, e uma peça pela metade. Depois de `upgrade`: 7 peças a mais na bolsa, os pontos das 7, ouro e material iguais, fila da Alquimia e o tempo dela intactos. Passar o resultado de novo por `upgrade` não muda nada.
- [ ] **Passo 3:** implementar. As receitas de peça perdem `seconds`; `Recipe.seconds` vira opcional ou sai do tipo da peça. Atualizar o teste antigo de `upgrade.test.ts` que cancelava um pedido da Forja.
- [ ] **Passo 4: tela.** A Forja mostra só `skillBar`; a receita perde "Leva X"; Criar responde "Pronto: 3 peças de Espada…". O quadro do rei mostra o que ele faz na Alquimia, ou "Livre". O jogador simulado chama `forge` até acabar o material da sessão (no máximo 200 por vez).
- [ ] **Passo 5:** rodar `tests/shared` menos `pace-*`, `tests/client`, `tests/server`, `npm run typecheck` e `npm run typecheck:client`. Esperado: tudo passa.

### Tarefa 4: Ausência: 12 horas de masmorra, 24 de treino, 7 dias com varinha

**Files:**
- Modify: `shared/advance.ts`, `shared/state.ts` (`Report`, versão 23), `shared/upgrade.ts`, `client/src/novo/chest.ts`
- Test: `tests/shared/advance.test.ts`, `tests/server/game.test.ts`, `tests/client/dom.test.ts`

**Interfaces — Produces:** `export const AWAY = { dungeon: 12 h, training: 24 h, wand: 7 dias }` em ms, no lugar de `OFFLINE_CAP_MS`; `Report.rested: boolean` (o time saiu sozinho) no lugar de `capped`.

- [ ] **Passo 1: testes que falham:** 11 h fora: segue na masmorra. 20 h: 12 de masmorra e 8 de treino, `rested`. 60 h: 12 e 24, e as maestrias são as de quem voltou em 36 h. Quem já treinava, 60 h: 24. Com varinha para 3 dias, fora 10 dias: o herói dela treina 3 dias e os outros 24 h. Com varinha para 30 dias: 7 dias, e as cargas que sobram ficam. Abrir o jogo recomeça os prazos. Luta de chefe invocada antes do fechamento termina e paga. A fila da alquimia acaba depois dos prazos. `mergeReports` mantém `rested`.
- [ ] **Passo 2:** no servidor, 365 dias fora respondem em menos de 1 segundo e trazem o baú.
- [ ] **Passo 3:** implementar em `advance`.
- [ ] **Passo 4:** versão 23: o baú guardado troca `capped` por `rested: false`.
- [ ] **Passo 5:** baú com o botão **Voltar à masmorra**, só com `rested` e enquanto o time treina.
- [ ] **Passo 6:** rodar os três arquivos. Esperado: tudo passa.

### Tarefa 5: Tela Construções e números com bônus

**Files:**
- Create: `client/src/novo/buildings.ts`, `tests/client/buildings.test.ts`
- Modify: `client/src/novo/{places,menu,routes,training,hero-skills,shop,analyzer,creatures,bag-piece,bosses}.ts`, `public/css/novo.css`

**Interfaces — Produces:** `export const buildingsTab: Tab`. O endereço `/templo` continua abrindo a tela; o novo é `/construcoes`.

- [ ] **Passo 1: testes que falham:** seis quadros; a Forja no nível 4 mostra `+4%`, `+5%`, "Oficina" e "Muda no nível 5"; no nível 10 mostra "Máximo" e nenhum botão; sem ouro, o botão fica apagado e o custo de ouro tem a classe `short`; Evoluir manda `/build` com `{ id, from }`; do 7 para o 8 pede confirmação antes.
- [ ] **Passo 2:** montar a tela com `costTile`, `goldTile`, `screenTitle` e a folha `predios.jpg`, seguindo o quadro do desenho e a ficha padrão do projeto. O custo de material mostra a soma da faixa pedida para cima, e a janelinha do ícone diz de quais faixas.
- [ ] **Passo 3:** as telas que preveem ganho passam o bônus: Treino e Heróis (pontos por minuto), Loja (nível a que chegaria), analisador (XP), ficha dos monstros (chance de material, extrato e peça), desmonte (`meltEssence`) e Chefes (abates, para baixo). Um teste por tela, com o prédio no nível 10, compara o texto com a função de `shared`.
- [ ] **Passo 4:** `whole` já arredonda para baixo: abates e essência com fração passam sempre por ele. Teste: 99,98 abates aparecem como 99.
- [ ] **Passo 5:** rodar `tests/client` e `npm run typecheck:client`. Esperado: tudo passa.

### Tarefa 6: Arte do mapa por fase

**Files:**
- Modify: `prototipo/tools/arte3d/village.go`, `prototipo/tools/arte3d/publicar.py`, `prototipo/tools/arte3d/README.md`
- Gera: `public/assets/novo/vila/mapa.jpg`, `frente.png`, `predio-<id>-<fase>.webp` (18), `client/src/novo/village-layout.ts`

**Interfaces — Produces**, em `village-layout.ts`:
```ts
export const SPOTS: Record<PlaceId, { door: readonly [number, number]; phases: readonly { area: Box; at: readonly [x: number, y: number]; solids: readonly Box[]; lights: readonly Light[]; nightLights: readonly Light[]; smoke: readonly (readonly [number, number])[] }[] }>;
export const SOLIDS, COVERS, LIGHTS, NIGHT_LIGHTS, SMOKE; // só do que não é prédio
```

- [ ] **Passo 1:** guardar em uma pasta temporária os quatro arquivos atuais, para comparar.
- [ ] **Passo 2:** o mapa sai sem os seis prédios. Para cada prédio e fase, a mesma cena é gravada só no recorte dele (`Shot` com `Ox`, `Oy`, `W` e `H` inteiros) e comparada com o chão: o que mudou, prédio e sombra, vira o desenho com transparência. O giro, o ponto e a porta não mudam.
- [ ] **Passo 3:** conferir por programa: chão + as fases que o mapa tem hoje (Masmorras, Templo e Alquimia na 3; Forja, Treinamento e Depósito na 2) é igual ao mapa atual, com diferença média abaixo de 2 em 255 em cada recorte.
- [ ] **Passo 4:** olhar as três vilas inteiras (tudo na fase 1, na 2 e na 3): sem recorte aparente, sombra cortada ou árvore por cima do telhado. Atualizar o README.

### Tarefa 7: Mapa com os prédios de cada conta

**Files:**
- Modify: `client/src/novo/{village-data,village,village-screen,main}.ts`
- Test: `tests/client/village.test.ts`

**Interfaces — Consumes:** `phaseOf`, `SPOTS`. **Produces:** `createVillage(start: PlaceId | null, phases: Phases)` e `village.setPhases(phases: Phases)`, com `type Phases = Record<PlaceId, 0 | 1 | 2>`.

- [ ] **Passo 1: testes que falham:** em cada uma das três fases, toda porta é livre e o rei chega dela a todas as outras; um ponto dentro da Fortaleza e fora da Cerca é livre na fase 1 e ocupado na 3; se o rei está nesse ponto e o prédio cresce, `setPhases` o leva à porta do prédio.
- [ ] **Passo 2:** desenhar chão, prédios da fase de cada um, rei e frente. O modo de energia, que hoje usa o mapa como fundo, ganha os mesmos prédios. Luz, fumaça e área de toque são da fase.
- [ ] **Passo 3:** a placa mostra o nome e o nível. O Templo abre Construções.
- [ ] **Passo 4:** rodar o teste e `npm run typecheck:client`. Esperado: tudo passa.

### Tarefa 8: Ritmo, regras do projeto e entrega

**Files:**
- Modify: `tests/shared/player-bot.ts`, `tests/shared/pace-*.test.ts` se a meta mudar, `CLAUDE.md`, o desenho (medições)

- [ ] **Passo 1:** o jogador simulado evolui o prédio mais barato que puder pagar, com a mesma reserva de ouro da forja, e guarda o material do próximo nível já liberado.
- [ ] **Passo 2:** rodar os três `pace-*.test.ts` ao mesmo tempo. Se uma meta sair da faixa, **parar e mostrar ao Igor** o número antes e depois: não alargar a faixa por conta própria. Anotar no desenho o que os bônus da Alquimia fizeram.
- [ ] **Passo 3:** em `CLAUDE.md`, trocar "Trabalha em um lugar do reino por vez, e a skill daquele lugar só sobe fazendo itens" por "A forja é na hora e a alquimia leva minutos; a skill de cada lugar só sobe fazendo itens".
- [ ] **Passo 4:** `npm test`, `npm run build`, reiniciar o servidor de `localhost:3777` e conferir que a conta do Igor abre na versão 23 com os prédios em 1. Antes de reiniciar, guardar uma cópia do arquivo do banco.
- [ ] **Passo 5:** conferir no navegador, em 1882×907, 1100×800 e 375×812: Vila, Construções, Forja, Alquimia e o baú; evoluir um prédio em uma conta de teste e ver o desenho mudar no nível 5.
