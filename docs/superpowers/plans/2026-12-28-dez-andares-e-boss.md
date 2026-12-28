# Dez andares, chave e boss — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** cada masmorra passa a ter 10 andares com força própria, chave e um boss no final.

**Architecture:** a força de um andar vira uma curva por masmorra (`início + passo × (andar − 1)`), levada dentro do `Foe` até a luta. O estado guarda andares vencidos, chaves e bosses por masmorra. O boss é uma luta única, pedida pelo jogador, resolvida pelo mesmo motor.

**Tech Stack:** TypeScript, `shared/` (regras), Express + SQLite (servidor), esbuild (tela em `client/src/novo`), `node --test` com tsx.

**Spec:** `docs/superpowers/specs/2026-12-28-dez-andares-e-boss-design.md`

## Global Constraints

- Força: `vida e ataque = base × 1,065^(força − 1)`; início/passo por nível: 1→1/1,7 · 8→13/2,2 · 20→32/2,2 · 35→48/2,2 · 50→59/2,2 · 65→67/2,2 · 80→74/2,6.
- Alas: andares 1 a 3, 4 a 6 e 7 a 10. Ondas calmas só na faixa 1, andares 1 a 8.
- Chave: `1 em 2.500 × valor do monstro`, queda `1,06^(força do andar − força do último andar aberto)`, gasta ao entrar.
- Boss: força do andar 10, `18×` vida e `5,5×` ataque do monstro comum; essência `20, 30, 45, 60, 80, 100, 120`; nada além de essência.
- Nomes na tela: "capitão" (fim de cada andar) e "boss" (fim da masmorra).
- Itens do boss: **pendentes**. Não criar nem citar na tela.
- O servidor decide; a tela não.
- Sem commit nem push: só quando o Igor pedir.

## Review Focus

1. Clique duplo em "Enfrentar o boss" gasta uma chave só (a segunda ordem é recusada).
2. Fechar o jogo no meio do boss: a luta termina uma vez, com o mesmo resultado de quem ficou olhando.
3. Conta da versão 11 no andar 40 em masmorra baixa: ninguém passa do andar 10 nem perde o que venceu.
4. Ordem sem andar aberto, sem o andar 10 vencido ou sem chave: erro, e o estado não muda.
5. Trocar time, sair ou trocar de masmorra no meio do boss: a luta é cancelada, sem devolver a chave e sem ficar presa.

---

### Task 1: Força, andares e recorde por masmorra

**Files:** Modify `shared/balance.ts`, `shared/dungeons.ts`, `shared/waves.ts`, `shared/combat.ts`, `shared/state.ts`, `shared/advance.ts`; Test `tests/shared/dungeons.test.ts`, `advance.test.ts`, `state.test.ts`, `waves.test.ts`, `combat.test.ts`, `balance.test.ts`.

**Interfaces (Produces):**
- `balance.ts`: `interface Curve { start: number; step: number }`, `PLAIN`, `strengthAt(curve, floor): number`, `Foe.curve?`, `Force.curve`.
- `dungeons.ts`: `FLOORS = 10`, `curveOf(hunt): Curve`, `powerOn(hunt, floor): number`, `wingAt(floor)`, `WING_STARTS = [1, 4, 7]`.
- `waves.ts`: `wavesOf(floor, pattern, casters, calm)`, `Role` com `"captain"` (o antigo `"boss"`) e `"boss"`, `isChief(role)`.
- `combat.ts`: `reachOf(team, hunt): number` (0 a 10).
- `state.ts`: `GameState.cleared: Partial<Record<HuntId, number>>`, `openFloor(state, id): number`.

- [ ] Testes: `powerOn` dos 7 níveis bate com a tabela da spec (andar 10: 16,3 · 32,8 · 51,8 · 67,8 · 78,8 · 86,8 · 97,4); `[1,3,4,6,7,10].map(wingAt)` = `[0,0,1,1,2,2]`; vencer o capitão do andar 10 mantém o andar 10 e grava `cleared = 10`; `setHunt` recusa andar acima de `openFloor`; masmorra nova abre só o andar 1.
- [ ] Rodar e ver falhar.
- [ ] Implementar.
- [ ] Ajustar os testes antigos que dependiam de andar sem fim e rodar `tests/shared` (menos `pace-*`).

### Task 2: Chave, boss, essência e contas antigas

**Files:** Modify `shared/state.ts`, `shared/advance.ts`, `shared/balance.ts`, `shared/combat.ts`, `shared/upgrade.ts`, `server/src/routes/game.ts`; Test `tests/shared/boss.test.ts` (novo), `upgrade.test.ts`, `tests/server/game.test.ts`.

**Interfaces:**
- Produces: `GameState.keys`, `GameState.slain` (por `HuntId`), `Hunt.challenge: boolean`, `challengeBoss(state, id, now)`, `LORD_STAGE` em `waves.ts`, `BOSS_ESSENCE` em `dungeons.ts`, `KEY_CHANCE` em `advance.ts`, `Report.keys` (por `HuntId`), `Report.slain: number`, `Report.essence: number`, rota `POST /api/game/boss { id }`, `STATE_VERSION = 12`.

- [ ] Testes em `boss.test.ts`: os cinco casos do Review Focus (1, 2, 4, 5 aqui; 3 em `upgrade.test.ts`); boss derrotado soma a essência da faixa e não paga XP, ouro nem material; chave cai e é contada no relatório.
- [ ] Rodar e ver falhar.
- [ ] Implementar. Conversão da versão 11: `n` = andares da masmorra com força ≤ recorde; `cleared = n ≥ 10 ? 10 : máx(0, n − 1)`, só nas masmorras que o nível abre; andar atual = o de força mais próxima, até o aberto, na onda 1.
- [ ] Rodar `tests/shared` e `tests/server`.

### Task 3: Telas

**Files:** Create `client/src/novo/trail.ts`; Modify `hunts.ts`, `gate.ts`, `dungeon-sheet.ts`, `hunting.ts`, `live.ts`, `battle.ts`, `scene.ts`, `menu.ts`, `feed.ts`, `chest.ts`, `alchemy.ts`, `abilities.ts`, `public/` (CSS do `novo`); Test `tests/client/*`.

**Interfaces (Consumes):** tudo das tarefas 1 e 2.
**Produces:** `floorTrail(view, hunt, chosen): string` com botões `data-do="floor" data-floor="n"` e `data-do="boss" data-id`.

- [ ] Trilha de 10 andares e boss na ficha e na Caçada; alas "1 a 3", "4 a 6", "7 a 10"; ficha do boss com vida, ataque, elemento, essência e o aviso da chave.
- [ ] Luta encenada com o boss (desenho maior, até 4 alturas de herói), textos "capitão" e "boss", recorde do perfil vira "Bosses vencidos: X de 28", chave nos acontecimentos e no baú, elixir pela força.
- [ ] `npm run typecheck:client`, `npm run build:client`, `tests/client`.

### Task 4: Ritmo e conferência

- [ ] Atualizar `tests/shared/player-bot.ts` para as ordens novas e rodar os três testes de ritmo (um de cada vez não: juntos, em paralelo).
- [ ] Medir chaves por hora (meta: perto de 1 a cada 3 horas) e essência por dia; ajustar `KEY_CHANCE` se preciso e anotar na spec.
- [ ] Suíte inteira e os dois `typecheck`.
- [ ] Abrir o jogo no navegador e conferir Masmorras, Caçada e uma luta de boss.
