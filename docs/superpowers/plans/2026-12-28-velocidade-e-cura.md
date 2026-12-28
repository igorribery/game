# Velocidade por herói e cura do tank: plano de construção

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** cada herói anda no próprio passo (o lento chega atrasado e rende menos XP) e a Sacerdote ganha uma cura de um herói que reage na hora.

**Architecture:** tudo é decidido em `shared/combat.ts`: cada ator ganha `busyUntil` (chegada na onda e caminhada do Guerreiro até quem atira). A tela só mostra os tempos que as regras mandam.

**Tech Stack:** TypeScript, node:test, esbuild, Python/Pillow (ícones).

**Spec:** `docs/superpowers/specs/2026-12-28-velocidade-e-cura-design.md`

## Global Constraints

- Passo: Arqueiro 1,15; Guerreiro 1,00; Besteiro, Druida, Mago das Trevas 0,95; Mago, Sacerdote 0,90.
- `caminhada = 3 s × (1 − Velocidade) ÷ passo`; `atraso = máximo(0, caminhada − caminhada do da frente)`.
- Guerreiro até quem ataca de longe: `1 s` no primeiro da onda, `0,3 s` nos seguintes, vezes `(1 − Velocidade) ÷ passo`.
- Velocidade nas botas de Guerreiro, Sacerdote, Mago e Mago das Trevas: 30 pontos no melhor item. Teto 50%.
- Toque de Luz: 6% da vida máxima × força da maestria `healing` × (1 + Cura); sem lançamento; recarga 5 s.
- Luz Curativa: lançamento 0; gatilho continua 70%.
- Nomes no código em inglês, texto do jogador em português. Arte do ícone original.
- **Sem commit** (o Igor só commita quando pede). Não rodar `npm run promote` nem `supabase db push`.
- Limites dos testes de ritmo não mudam sem o Igor aprovar.

## Review Focus

1. O tank cai antes de os lentos chegarem: os monstros não batem em quem não chegou e a luta não trava (Tarefa 2).
2. Guerreiro sozinho contra onda com atirador: paga a caminhada, sem erro (Tarefa 3).
3. Ninguém ferido, ou Sacerdote caído ou a caminho: o Toque de Luz não gasta recarga (Tarefa 4).
4. Aba fechada (caçada offline): usa a mesma conta, e a tela volta sem herói preso fora dela (Tarefas 2 e 6).
5. Save antigo: herói com duas habilidades escolhidas continua com elas (Tarefa 4).

---

### Task 1: Medir o ritmo de hoje

**Files:** Create: `docs/superpowers/plans/2026-12-28-ritmo-antes.txt`

- [ ] Rodar `node --import tsx --test tests/shared/pace-trio.test.ts` (e `pace-solo`, `pace-wands`, um por vez, em paralelo) e guardar a saída no arquivo, com os números de nível e andar por dia. Esperado: trio e solo passam; wands falha em andar do dia 25 = 90 (mínimo 91).

### Task 2: Passo, caminhada por herói e atraso

**Files:** Modify: `shared/catalog.ts`, `shared/balance.ts`, `shared/combat.ts`, `shared/stats.ts`, `client/src/novo/battle.ts`; Test: `tests/shared/combat.test.ts`

**Interfaces — Produces:**
- `ClassDef.pace: number`
- `Striker.stride: number` = `(1 − Velocidade) ÷ pace`; `Striker.walk: number` = `REST_SECONDS * stride`
- `Force.rest` deixa de existir; `FightResult.rest: number` = `walk` do primeiro de pé no fim
- `CombatEvent` `{ type: "late"; hero: number; seconds: number }`, em `at: 0`, um por herói atrasado
- `Actor.busyUntil: number` (interno)

- [ ] Testes (substituem o da média em `combat.test.ts:70`):
  - `each hero walks at his own pace`: sem peças, `walk` do Arqueiro = `3/1.15`, do Mago = `3/0.9`; com `speed: 0.3` no Guerreiro, `2.1`.
  - `a slow hero joins late and loses his blows`: Guerreiro + Mago; há evento `late` do Mago com `3/0.9 − 3` s e nenhum `hit`/`cast`/`spell` dele antes disso.
  - `a fast hero never passes the front one`: Guerreiro + Arqueiro não gera `late`.
  - `monsters ignore who has not arrived`: tank com `life: 0`, atrasados de pé: nenhum `mobs`/`shots` antes do primeiro `late` acabar, e a luta termina.
- [ ] Rodar: `node --import tsx --test tests/shared/combat.test.ts`. Esperado: FAIL.
- [ ] Implementar. `busyUntil` inicial = `walk(i) − walk(primeiro de pé)`, no mínimo 0. `nextAct` nunca devolve antes dele; `nextHit` parte dele; magia `far` começa em `busyUntil + ready`. `mobsAttack`, `shoot`, `healWounded` e auras só consideram quem chegou. `readyNext` e `seconds` usam o `rest` novo. `battle.ts` usa `result.rest`. Descrição de `speed`: "O herói anda mais rápido e chega antes na luta."
- [ ] Rodar de novo. Esperado: PASS.

### Task 3: Guerreiro anda até quem ataca de longe

**Files:** Modify: `shared/combat.ts`; Test: `tests/shared/combat.test.ts`

**Interfaces — Consumes:** `Striker.stride`, `Actor.busyUntil`. **Produces:** `CombatEvent` `{ type: "approach"; hero: number; mob: number; seconds: number }`; constantes `APPROACH = { first: 1, next: 0.3 }`.

- [ ] Testes: `the warrior walks to a ranged monster before hitting it` (em uma onda com atirador, há `approach` de `1 × stride` quando o alvo vira o atirador, e o primeiro `hit` dele nesse alvo vem depois); `the second ranged one is closer` (`0.3 × stride`); `ranged heroes do not walk` (time de Mago e Arqueiro não gera `approach`); `a lone warrior clears a wave with a shooter`.
- [ ] Rodar: FAIL. Implementar em `buryDead` (e no começo da luta): se o novo alvo é `shooter` ou `caster` e o Guerreiro está de pé, `busyUntil = max(agora, busyUntil) + tempo`. Rodar: PASS.

### Task 4: Toque de Luz, Luz Curativa e Velocidade nas botas

**Files:** Modify: `shared/abilities.ts`, `shared/combat.ts`, `shared/stats.ts`, `client/src/novo/abilities.ts`; Test: `tests/shared/combat.test.ts`, `tests/shared/stats.test.ts`, `tests/client/dom.test.ts`

**Interfaces — Produces:** `AbilityId` `"lightTouch"`; `AbilityDef.healOne?: number`; `AbilityDef.instant?: boolean`; `Trigger` `"scratched"`.

`lightTouch: { name: "Toque de Luz", about: "Cura na hora quem apanhou, primeiro o da frente.", cls: "priest", skill: "healing", cooldown: 5, cast: 0, trigger: "scratched", instant: true, healOne: 0.06 }`, **no fim** de `ABILITIES`, para as iniciais não mudarem.

- [ ] Testes: `the light touch heals the front hero the instant he is hit` (mesmo `at` do evento `mobs`); `with the front hero full it heals the most wounded`; `it works while the priest is casting and does not stop the cast`; `it is not spent when nobody is hurt`; `a priest on the way does not heal yet`; `luz curativa has no cast`; `boots of warrior, priest, mage and warlock give 30 speed at the top`.
- [ ] Ajustar os testes que contam escolhas: a Sacerdote tem 5 habilidades e 6 escolhas; as outras, 4 e 5. `starting abilities` não muda.
- [ ] Rodar: FAIL. Implementar: habilidade `instant` fica fora de `nextAct`/`act`; o laço principal a considera mesmo lançando e ela não mexe em `casting` nem `nextHit`. Fato na tela: "Cura um herói em X%". Rodar: PASS, inclusive `no pair is a trap`; se falhar, ajustar o 8% e avisar.

### Task 5: Ícone do Toque de Luz

**Files:** Modify: `prototipo/tools/ability_icons.py`, `public/css/novo.css:33`; Generate: `public/assets/novo/habilidades.png`

- [ ] Desenho original (mão de luz sobre um coração) na posição de `lightTouch`: depois de `stunBolt`, antes das passivas. CSS: `calc(var(--i)*100%/35) 0/3600%`.
- [ ] Rodar `python prototipo/tools/ability_icons.py`; conferir 36 ícones e abrir a imagem.

### Task 6: A tela mostra o atraso e a cura

**Files:** Modify: `client/src/novo/battle.ts`, `client/src/novo/scene.ts`, `client/src/novo/magic.ts`; Test: `tests/client/battle.test.ts`, `tests/client/scene.test.ts`

**Interfaces — Consumes:** eventos `late`, `approach`, `heal`. **Produces:** `BattleScene.wave(hunt, mobs, fresh, march, late: Partial<Record<ClassId, number>>)`.

- [ ] Testes: a cena recebe o atraso de cada herói; na cena sem navegador, o atrasado chega depois do da frente, ninguém sai pela esquerda da tela e o teste de "nunca volta" continua passando.
- [ ] Implementar: o passo de cada herói na marcha é `250 ÷ (marcha + atraso)`; a posição é limitada à borda esquerda da câmera. `lightTouch` usa o efeito de cura atual.

### Task 7: Ritmo

**Files:** Modify: `shared/balance.ts` (`REST_SECONDS`), `docs/superpowers/specs/...-design.md`

- [ ] Ajustar `REST_SECONDS` até um time sem Velocidade terminar os mesmos dias com o nível e o andar da Tarefa 1 (margem de 2%). Testar também time todo no teto de Velocidade e time com as duas curas. Registrar a tabela antes e depois no desenho.

### Task 8: Conferência final

- [ ] `npm test` (em partes paralelas; o teste de velocidade de 600 ms rodar sozinho), `npm run typecheck`, `npm run typecheck:client`, `npm run build:client`.
- [ ] Abrir o jogo de teste (porta 3790), ver uma onda e a lista de habilidades da Sacerdote. Pedir para o Igor reiniciar o servidor.
