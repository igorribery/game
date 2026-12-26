# Novo Ashoria, etapa 1: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** entregar em `/novo` um RPG idle jogável, com 1 a 3 heróis, 7 hunts, andares, itens, fusão e baú da ausência, sem tocar no jogo antigo.

**Architecture:** um motor puro em `shared/` calcula tudo. O servidor é o único que o usa para mudar estado, e grava uma linha por conta em `games`. O navegador envia pedidos e anima a luta com as mesmas fórmulas, sem poder de decisão.

**Tech Stack:** TypeScript, Express 4, better-sqlite3, esbuild, Canvas, `node:test` com `tsx`.

**Spec:** `docs/superpowers/specs/2026-12-25-novo-ashoria-design.md`. As tabelas das seções 5 e 6 são a fonte dos números; leia as duas antes de qualquer tarefa.

## Global Constraints

- Node 22 ou mais novo; precisa abrir no Node 24 da máquina. Gerenciador: `npm`.
- Nenhuma dependência nova. Só `better-sqlite3` muda de versão.
- Código e nomes em inglês; textos da tela em português. Sem nomes nem arte do Tibia ou do Valor Idle.
- `shared/` não importa tela, banco, `Date.now()` nem `Math.random()`. Hora e semente chegam como dados.
- Imports relativos terminam em `.js`, como no servidor atual.
- Não alterar `client/src/main.ts`, `systems/`, `visual/`, `data/` nem as tabelas atuais.
- Testes usam banco temporário. Nunca abrir `server/data/ashoria.db` em teste.
- A tela funciona com 360 pixels de largura.
- O navegador nunca envia estado, ouro, XP, hora ou sorteio.

## Review Focus

1. **Resposta perdida depois de fundir ou vender:** o navegador repete o pedido, e ele vale uma vez só. (Tarefa 6)
2. **Duas abas abertas na mesma conta:** o tempo não conta em dobro, e a aba antiga recebe o estado atual. (Tarefa 6)
3. **Aba escondida por horas:** ao voltar, a tela sincroniza na hora e não tenta animar o tempo perdido. (Tarefa 8)
4. **Relógio do servidor volta atrás:** nada é ganho nem perdido, e o jogo segue. (Tarefa 4)
5. **Login vencido no meio do jogo:** aparece o login, e depois dele o jogo volta de onde estava. (Tarefa 7)

## Mapa de arquivos

| Arquivo | Responsabilidade |
|---|---|
| `shared/balance.ts` | Constantes e fórmulas de herói, monstro e onda |
| `shared/catalog.ts` | Classes, hunts, tipos e raridades |
| `shared/rng.ts` | Sorteio com semente |
| `shared/state.ts` | Tipo `GameState`, criação, liberação e grupo |
| `shared/items.ts` | Equipar, vender, desmontar e fundir |
| `shared/advance.ts` | Passagem do tempo |
| `server/src/app.ts` | Monta o Express, sem abrir porta |
| `server/src/services/gameService.ts` | Carrega, avança, aplica a ação e grava |
| `server/src/routes/game.ts` | Valida pedidos e responde |
| `client/src/novo/*.ts` | Tela nova: `main`, `store`, `login`, `heroes`, `bag`, `forge`, `chest`, `battle`, `scene` |
| `public/novo.html`, `public/css/novo.css`, `public/assets/novo/` | Página, estilo e arte |
| `tests/` | Testes, espelhando `shared/` e `server/` |

---

### Tarefa 1: Node 24, testes e servidor montável

**Files:**
- Create: `server/src/app.ts`, `tests/server/helpers.ts`, `tests/server/app.test.ts`
- Modify: `server/src/index.ts`, `server/src/db/database.ts`, `server/tsconfig.json`, `package.json`, `.claude/launch.json`

**Interfaces:**
- Produces: `createApp(): express.Express`; `startTestServer(): Promise<{ url: string; close(): Promise<void> }>`, que cria banco temporário; `registerUser(url: string): Promise<{ token: string; userId: number }>`.

- [ ] **Passo 1:** copiar `server/data/ashoria.db`, com os arquivos `-wal` e `-shm` se existirem, para `server/data/backup-2026-12-25/`. A pasta já é ignorada pelo git.
- [ ] **Passo 2:** escrever `tests/server/app.test.ts`:

```ts
test("health answers and old page still loads", async () => {
  const s = await startTestServer();
  assert.equal((await fetch(`${s.url}/api/health`)).status, 200);
  assert.match(await (await fetch(`${s.url}/`)).text(), /<html/i);
  await s.close();
});
```

- [ ] **Passo 3:** adicionar `"test": "node --import tsx --test \"tests/**/*.test.ts\""` e rodar `npm test`. Esperado: falha, porque `createApp` não existe.
- [ ] **Passo 4:** rodar `npm install better-sqlite3@13.2.0` e mudar `engines.node` para `>=22`.
- [ ] **Passo 5:** mover a montagem do Express de `index.ts` para `createApp()`. `index.ts` fica só com `initDatabase()`, `createApp()` e `listen`. O auxiliar define `DATABASE_PATH` e `JWT_SECRET` antes de importar o servidor com `import()`, e escuta na porta 0.
- [ ] **Passo 6:** ler `schema.sql` a partir de `config.rootDir` e trocar `build:server` por `npm run typecheck && esbuild server/src/index.ts --bundle --platform=node --packages=external --format=esm --outfile=server/dist/index.js`, porque o `tsc` atual não aceita `shared/` fora de `src`. Em `server/tsconfig.json`: `rootDir: ".."` e incluir `../shared/**/*`.
- [ ] **Passo 7:** em `.claude/launch.json`, fazer `jogo-atual` usar `node` do sistema.
- [ ] **Passo 8:** rodar `npm test`, `npm run typecheck` e `npm run build:server`. Esperado: tudo passa. Abrir o jogo antigo e entrar em uma conta de teste.
- [ ] **Passo 9:** commit `chore: run on Node 24 and add test harness`.

### Tarefa 2: Fórmulas

**Files:**
- Create: `shared/catalog.ts`, `shared/balance.ts`, `tests/shared/balance.test.ts`

**Interfaces:**
- Produces, em `catalog.ts`:
  - `ClassId = "warrior" | "paladin" | "mage" | "druid"`, `Kind = 0..5` (espada, arco, cajado, escudo, elmo, armadura), `Tier = 0..6`.
  - `CLASSES`, `FRONT_ORDER`, `KINDS`, `HUNTS`, `TIERS`, com os valores da seção 5. Cada classe tem `weapon: Kind` e `armor: Kind[]`. Cada hunt tem `id`, `name`, `monster`, `record`, `xp`, `gold`, `favorite: Kind | null`, `goldenRate`. Os `id` são `rats, bugs, rotworms, trolls, orcs, minotaurs, dragons`.
- Produces, em `balance.ts`:
  - `Fighter = { cls: ClassId; level: number; skill: number; weapon: number; armor: number }`, com arma e armadura já em multiplicador.
  - `damage(f)`, `life(f)`, `front(team)`, `mob(floor): { hp; atk; xp; gold }`, `xpShare(n)`, `xpToNext(level)`, `skillCost(skill)`, `earlyXp(level)`.
  - `wave(team, floor, luck = 1): { win: boolean; seconds: number }`. `luck` multiplica o dano. `seconds` inclui os 3 de descanso; na derrota é o tempo até a queda mais 3.
  - `maxFloor(team): number`.

- [ ] **Passo 1:** escrever os testes, com heróis de mesmo nível e equipamento:

```ts
const f = (cls, level = 50, skill = 60, gear = 2) => ({ cls, level, skill, weapon: gear, armor: gear });
test("spec numbers", () => {
  near(damage(f("warrior")), 571.2); near(life(f("mage")), 1692);
  near(mob(1).hp, 143); near(mob(2).gold, 1.04);
  assert.equal(xpToNext(1), 100); near(skillCost(10), 50);
  assert.equal(earlyXp(1), 5); assert.equal(earlyXp(10), 1); assert.equal(earlyXp(80), 1);
  near(xpShare(1), 1); near(xpShare(2), 0.6); near(xpShare(3), 1.4 / 3);
});
test("every class wins floor 1 at level 1", …);     // skill 10, tudo comum
test("losing takes time", …);                       // wave(team, maxFloor + 20): win false, seconds > 3
```

- [ ] **Passo 2:** portar as regras de `prototipo/tools/balance-sim.js` como teste, nos níveis 10, 50, 120 e 300, com os mesmos limites do arquivo.
- [ ] **Passo 3:** rodar `npm test`. Esperado: falha por módulo ausente.
- [ ] **Passo 4:** implementar a partir de `prototipo/balance.js`, trocando as constantes de monstro por 143, 4,8, 0,83 e 1, e calculando o tempo até a queda.
- [ ] **Passo 5:** rodar `npm test`. Esperado: passa. Commit `feat: add squad balance formulas`.

### Tarefa 3: Estado, itens e fusão

**Files:**
- Create: `shared/rng.ts`, `shared/state.ts`, `shared/items.ts`, `tests/shared/state.test.ts`, `tests/shared/items.test.ts`

**Interfaces:**
- Consumes: `catalog.ts`, `balance.ts`.
- Produces:

```ts
type Hero = { cls: ClassId; level: number; xp: number; skill: number; skillPoints: number; gear: Partial<Record<Kind, Tier>> };
type GameState = {
  version: 1; seed: number; heroes: Hero[]; team: ClassId[];
  hunt: { id: HuntId; floor: number; locked: boolean; wins: number; need: number };
  record: number; kills: number; gold: number; essence: number;
  bag: number[][];            // [kind][tier]
  pity: number[];             // por raridade de origem, em pontos
  clock: number;              // fim da última onda completa, em ms
  seenAt: number;             // último acerto, em ms
  chest: Report | null; requests: string[];
};
class RuleError extends Error { code: string }   // mensagem em português
nextRandom(state: GameState): number             // mulberry32; avança state.seed
newGame(cls: ClassId, now: number, seed: number): GameState
nextUnlock(state): number | null                 // 8, 20, 35 ou null
unlockHero(state, cls): void
setTeam(state, team: ClassId[], now): void
setHunt(state, id, floor, locked, now): void
fighters(state): Fighter[]
equip(state, cls, kind, tier): void;  equipBest(state): void
sell(state, kind, tier, count): number;  melt(state, kind, tier, count): number
fuseChance(state, tier, boost): number           // boost 0..4, cada um +5 pontos
fuse(state, kind, tier, boost, all: boolean): { made: number; failed: number; spent: number }
```

As funções alteram o estado recebido e lançam `RuleError` **antes** de qualquer mudança.

- [ ] **Passo 1:** escrever os testes de estado:
  - Jogo novo: 1 herói nível 1, skill 10, tudo comum equipado, Porão andar 1, recorde 1, `need` 5, bolsa vazia.
  - `unlockHero` recusa no nível 7 e aceita no 8. O novo entra no nível 8, com a menor skill do grupo.
  - `setTeam` recusa lista vazia, repetida, com 4 ou com herói não liberado.
  - `setHunt` recusa andar 0, quebrado ou acima do recorde, e hunt acima do recorde.
  - Mudar grupo ou hunt reinicia a onda: `clock = now`, `wins = 0`, `need = 5`.
- [ ] **Passo 2:** escrever os testes de itens:
  - `sell` e `melt` recusam quantidade 0, negativa, quebrada, `NaN` ou maior que a bolsa. Um raro vende por 1.500 e desmonta em 18.
  - Equipar tira da bolsa e devolve a peça antiga. Mago não equipa espada.
  - `equipBest` nunca piora uma peça e segue a ordem do grupo.
  - Fundir 3 comuns: sempre 1 incomum, custa 100 de ouro (25% de 400).
  - Falha: perde 1 peça, `pity` sobe 10, ouro é gasto. Sucesso zera `pity`.
  - `fuseChance` nunca passa de 100. Boost 2 em raro custa 2 × 9 = 18 de essência.
  - `fuse` recusa celestial, menos de 3 peças, ouro ou essência insuficientes, sem mudar o estado.
  - `all` para quando faltam peças ou ouro, e só aceita boost 0.
  - 20.000 fusões de incomum com semente fixa e `pity` zerado a cada uma: sucesso entre 89% e 91%.
- [ ] **Passo 3:** rodar `npm test`. Esperado: falha.
- [ ] **Passo 4:** implementar os três arquivos. Ouro e XP guardam fração; a tela arredonda para baixo.
- [ ] **Passo 5:** rodar `npm test`. Esperado: passa. Commit `feat: add game state, items and fusion`.

### Tarefa 4: Passagem do tempo

**Files:**
- Create: `shared/advance.ts`, `tests/shared/advance.test.ts`

**Interfaces:**
- Consumes: Tarefas 2 e 3.
- Produces:

```ts
type Report = { seconds: number; kills: number; gold: number; losses: number; floorFrom: number; floorTo: number;
  levels: Partial<Record<ClassId, number>>; items: number[][]; golden: number; capped: boolean };
const OFFLINE_CAP_MS = 12 * 3600_000; const CHEST_AFTER_MS = 5 * 60_000;
advance(state: GameState, now: number): Report
mergeReports(a: Report | null, b: Report): Report
```

Regras que o desenho deixa abertas, já decididas aqui:
- Só onda completa rende. XP, skill, treino, ouro e item entram no fim dela, com `clock += seconds`.
- Se `now - seenAt` passa de 12 horas, joga até `seenAt + 12h`, marca `capped` e põe `clock = now`.
- Se `now` é menor que `seenAt`, nada acontece e `clock` e `seenAt` recebem `now`.
- `record` é o maior andar vencido. Travado, o grupo não sobe; se perder, desce um andar e continua travado.
- A chance de queda não passa de 0,6% quando o andar está acima do recorde.
- Ausência acima de 5 minutos soma o relatório em `state.chest`.

- [ ] **Passo 1:** escrever os testes:
  - **Mesma conta aberto ou fechado:** `advance` direto por 1 hora dá estado igual a 240 passos de 15 segundos, fora `seenAt` e `chest`.
  - 5 vitórias sobem um andar; uma derrota desce um e pede 10; no andar 1 repete.
  - Trio nível 50 recebe 1,4 ÷ 3 da XP por herói; quem está fora recebe 0.
  - Em 60 minutos de ondas completas: 24 pontos de skill por minuto caçando e 30 no treino.
  - 13 horas rendem o mesmo que 12, com `capped: true`.
  - Relógio para trás não muda ouro, XP nem bolsa; depois o tempo volta a contar.
  - O décimo abate sempre dá item. Nunca cai celestial em 2 milhões de abates.
  - Toca dá Arco em dobro: entre 26% e 31% de 20.000 itens.
  - Farmar 50 andares abaixo do recorde dá menos de 6% dos itens por abate.
  - 12 horas de trio rodam em menos de 300 ms.
- [ ] **Passo 2:** rodar `npm test`. Esperado: falha.
- [ ] **Passo 3:** implementar, com uma função por assunto: `playWave`, `grantXp`, `trainSkills`, `rollDrops`, `moveFloor`.
- [ ] **Passo 4:** rodar `npm test`. Esperado: passa. Commit `feat: simulate hunting over time`.

### Tarefa 5: Ritmo com o motor real

**Files:**
- Create: `tests/shared/pace.test.ts`, `tests/shared/player-bot.ts`
- Modify, se preciso: `shared/balance.ts`, `shared/catalog.ts`

**Interfaces:**
- Produces: `runBot(opts: { seed: number; solo?: ClassId; days: number }): Milestones`. O robô caça 14 horas por dia com `advance`. No trio, começa com Guerreiro, libera Mago no 8 e Arqueiro no 20, e não leva o quarto. A cada 30 minutos libera herói, equipa os melhores e funde do comum para cima, sem fundir o que melhora um herói. Fica em Porão, Caverna ou Covil, a mais alta liberada. Não vende nada que caiba em fusão, exceto para pagar a taxa.

- [ ] **Passo 1:** escrever o teste com a mediana de 5 sementes: níveis 8, 20, 50 e 100, primeiro lendário e primeiro divino ficam a até 25% da tabela da seção 6, para trio e só Mago.
- [ ] **Passo 2:** rodar `npm test`. Se falhar, ajustar **somente** XP do monstro, chance de queda e pontos de skill. Registrar os valores finais na seção 5 do desenho.
- [ ] **Passo 3:** se três rodadas de ajuste não bastarem, parar e mostrar a tabela obtida ao Igor.
- [ ] **Passo 4:** medir o primeiro celestial com 90 dias e anotar o resultado no desenho. Não vira teste, por ser lento e depender demais da sorte.
- [ ] **Passo 5:** commit `test: lock progression pace`.

### Tarefa 6: Servidor do jogo

**Files:**
- Create: `server/src/services/gameService.ts`, `server/src/routes/game.ts`, `tests/server/game.test.ts`
- Modify: `server/src/db/schema.sql`, `server/src/app.ts`

**Interfaces:**
- Consumes: Tarefas 1, 3 e 4.
- Produces: os pedidos da seção 7 do desenho.
  - Resposta: `{ ok: true, now: number, game: GameView | null, result?: unknown }`.
  - `GameView` é o `GameState` sem `seed` e `requests`, mais `nextUnlock`.
  - Todo `POST` leva `requestId` (texto de 8 a 64 caracteres).
  - Corpos: `start {cls}`, `unlock {cls}`, `team {team}`, `hunt {id, floor, locked}`, `equip {cls, kind, tier}` ou `{best: true}`, `sell` e `melt {kind, tier, count, confirm?}`, `fuse {kind, tier, boost, all, confirm?}`, `chest {}`.
  - Erros: 400 para regra ou formato, 409 com `code: "confirm"` quando a peça usada é lendária ou melhor e falta `confirm: true`.
- Tabela: `games(user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, version, state_json, record, seen_at, created_at, updated_at)`.

- [ ] **Passo 1:** escrever os testes pela rede, com `startTestServer` e hora controlada por `setClock(fn: () => number)`, exportada por `gameService.ts`:
  - Sem login: 401. Conta sem jogo: `game: null`. `start` duas vezes: a segunda recusa.
  - Depois de 1 hora, `GET` mostra ouro e XP; um segundo `GET` na mesma hora não muda nada.
  - **Pedido repetido:** dois `fuse` com o mesmo `requestId` consomem uma vez e devolvem 200.
  - **Duas abas:** dois clientes sincronizando por 10 minutos somam o mesmo que um.
  - Trapaça: `count` -1, 1.5, `"1e9"` e `null`; `kind` 9; `tier` "ouro"; `team` com 4; campos extras como `gold: 999`. Todos recusam ou ignoram, e o estado salvo fica igual.
  - Uma conta nunca lê nem altera o jogo de outra.
  - Se a gravação falhar, a ação inteira é desfeita.
  - Voltar após 12 horas responde em menos de 1 segundo e traz `chest`; `POST /chest` limpa.
- [ ] **Passo 2:** rodar `npm test`. Esperado: falha.
- [ ] **Passo 3:** implementar `withGame<T>(userId: number, requestId: string | null, action: (s: GameState) => T): { game: GameView; result?: T }`: em uma transação, lê, chama `advance`, aplica a ação e grava. Guarda os últimos 50 `requestId`; se repetir, pula a ação. A semente vem de `crypto.randomInt`.
- [ ] **Passo 4:** rodar `npm test` e `npm run typecheck`. Esperado: passa. Commit `feat: add server-authoritative game API`.

### Tarefa 7: Página, login e sincronização

**Files:**
- Create: `public/novo.html`, `public/css/novo.css`, `client/src/novo/main.ts`, `client/src/novo/login.ts`, `client/src/novo/store.ts`, `tests/client/store.test.ts`
- Modify: `server/src/app.ts` (rota `/novo`), `package.json` (`build:client` e `dev:client` com a segunda entrada, saída `public/dist/novo.js`)

**Interfaces:**
- Consumes: `client/src/api/client.ts`, para token, entrar e criar conta; pedidos da Tarefa 6.
- Produces:

```ts
createStore(api: GameApi, clock: { now(): number; setTimeout; clearTimeout }): Store
interface Store {
  view: GameView | null; status: "loading" | "ready" | "offline" | "signedOut";
  subscribe(fn: () => void): () => void;
  sync(): Promise<void>;                                   // a cada 15 s e ao voltar para a aba
  act(path: string, body: object): Promise<unknown>;       // cria requestId e o mantém nas repetições
}
```

- [ ] **Passo 1:** escrever os testes do `store` com API falsa:
  - Sincroniza a cada 15 segundos, sem dois pedidos ao mesmo tempo.
  - Falha de rede vira `offline`, tenta em 2, 4, 8 e até 30 segundos, e volta a `ready`.
  - `act` repetido após falha de rede usa o mesmo `requestId`. Erro 400 não repete.
  - Em `offline`, um `act` novo é recusado com "Sem conexão".
  - 401 vira `signedOut`; depois do login, `sync` traz o jogo.
- [ ] **Passo 2:** rodar `npm test`. Esperado: falha. Implementar o `store` e repetir até passar.
- [ ] **Passo 3:** montar a página com as cores, a moldura e as fontes de `prototipo/index.html`: login, criação de conta e escolha entre as quatro classes, com retrato, papel e "As outras três chegam nos níveis 8, 20 e 35".
- [ ] **Passo 4:** conferir no navegador, com banco de teste: criar conta, escolher Mago, recarregar e continuar no jogo. O jogo antigo abre em `/`. Commit `feat: add new game page and sync`.

### Tarefa 8: Luta animada

**Files:**
- Create: `client/src/novo/scene.ts`, `client/src/novo/battle.ts`, `tests/client/battle.test.ts`, `public/assets/novo/`
- Copy: `prototipo/img/cena/`, `prototipo/img/itens.png` e os retratos `av-*.jpg` para `public/assets/novo/`

**Interfaces:**
- Consumes: `GameView`, `shared/balance.ts`, `shared/state.ts`.
- Produces:
  - `scene.ts`: porte tipado de `prototipo/scene.js`, com as mesmas funções: `init, wave, attack, hit, mobAttack, heal, kill, levelUp, banner, draw`.
  - `battle.ts`: `createBattle(scene: Scene, random: () => number): { setView(v: GameView): void; tick(dtSeconds: number): void }`. Toca a onda no ritmo de `wave()` e troca de andar, hunt ou grupo quando o servidor manda.

- [ ] **Passo 1:** escrever os testes de `battle.ts` com cena falsa:
  - Uma onda vencida dura `wave().seconds`, com até 0,5 segundo de diferença.
  - Troca de grupo ou hunt começa uma onda nova na hora; troca só de andar espera a onda atual.
  - `tick(3600)` conta como no máximo 0,05 segundo e não gera golpes acumulados.
  - `battle` nunca altera a `GameView` recebida.
- [ ] **Passo 2:** rodar `npm test`. Esperado: falha. Implementar até passar.
- [ ] **Passo 3:** portar a cena, sem mudar o visual aprovado na prévia. Drops na luta só aparecem quando o servidor informa item novo.
- [ ] **Passo 4:** ligar `visibilitychange` a `store.sync()`.
- [ ] **Passo 5:** comparar lado a lado com a prévia, nas 7 hunts, em 1280 e 360 pixels. Medir pelo menos 55 quadros por segundo. Commit `feat: add side-view battle scene`.

### Tarefa 9: Heróis, Mochila, Forja e baú

**Files:**
- Create: `client/src/novo/heroes.ts`, `client/src/novo/bag.ts`, `client/src/novo/forge.ts`, `client/src/novo/chest.ts`, `client/src/novo/format.ts`, `tests/client/format.test.ts`
- Modify: `client/src/novo/main.ts`, `public/css/novo.css`

**Interfaces:**
- Consumes: `Store`, `fuseChance`, `damage`, `life`, `maxFloor`.
- Produces: cada aba exporta `render(root: HTMLElement, store: Store): void`; `format.ts` exporta `short(n: number): string` e `duration(seconds: number): string`.

- [ ] **Passo 1:** testar `format.ts`: `short(999)` = "999", `short(1900)` = "1,9 mil", `short(2_200_000)` = "2,2 mi", `short(1e15)` = "1.000 tri"; `duration(43200)` = "12 h", `duration(5400)` = "1 h 30 min". Rodar, ver falhar, implementar e ver passar.
- [ ] **Passo 2:** **Heróis:** nível, XP, skill, dano, vida e equipamento; levar ou deixar treinando; andar máximo do grupo; liberar o próximo herói, com o nível que falta.
- [ ] **Passo 3:** **Hunts:** os 7 botões, com vantagem e recorde exigido; escolha de andar até o recorde e botão "Travar neste andar".
- [ ] **Passo 4:** **Mochila:** pilhas por tipo e raridade; equipar, vender e desmontar com quantidade; "Equipar os melhores".
- [ ] **Passo 5:** **Forja:** chance, custo em ouro, essência de 0 a 4 níveis, bônus acumulado, "Fundir 3" e "Fundir tudo que der". Lendário ou melhor abre confirmação na página, sem `confirm()` do navegador.
- [ ] **Passo 6:** **Baú:** ao voltar depois de 5 minutos, mostra tempo, andares, níveis, ouro e itens, dos mais raros aos comuns. Se `capped`, avisa que o limite é 12 horas. Fechar chama `/chest`.
- [ ] **Passo 7:** conferir no navegador, com teclado e em 360 pixels, cada ação e cada erro. Um clique duplo não faz a ação duas vezes. Commit `feat: add heroes, bag, forge and chest`.

### Tarefa 10: Conferência final

**Files:**
- Modify: `CLAUDE.md`, `README.md`, desenho (situação e valores finais)

- [ ] **Passo 1:** rodar `npm test`, `npm run typecheck` e `npm run build`. Esperado: tudo passa.
- [ ] **Passo 2:** percorrer os 8 itens de "A etapa 1 está pronta quando" com uma conta nova em banco de teste, e anotar a prova de cada um.
- [ ] **Passo 3:** abrir o jogo real em `/novo` e em `/`. Confirmar que as 3 contas e os 5 bonecos continuam no banco.
- [ ] **Passo 4:** mostrar ao Igor a mudança proposta no `CLAUDE.md` e no `README.md` antes de gravar.
- [ ] **Passo 5:** commit `docs: describe the new game`. **Não** trocar `/` pelo jogo novo: isso só acontece depois que o Igor testar e aprovar.
