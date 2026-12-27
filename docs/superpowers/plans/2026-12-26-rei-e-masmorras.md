# Rei e masmorras Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O jogador vira rei ou rainha, o time escolhe entre masmorra e treino, e cada andar tem 5 ondas e um chefe com a vida contínua.

**Architecture:** As regras ficam em `shared/` e o servidor joga luta por luta, guardando onda e vida no estado. A tela encena com as mesmas funções e se realinha ao servidor. Um único canvas de luta muda de lugar entre a tela da Caçada e o quadro da vila.

**Tech Stack:** TypeScript, Express, better-sqlite3, esbuild, node:test via tsx.

**Spec:** `docs/superpowers/specs/2026-12-26-rei-e-masmorras-design.md`

## Global Constraints

- Código em inglês, textos em português, funções pequenas, sem dependência nova.
- 5 ondas de 3 monstros e o chefe; 3 s entre lutas; ataque do monstro `0,72 × 1,06^(andar−1)`; chefe com vida ×6, ataque ×4, recompensa ×6.
- Treino 35 pontos por minuto só fora da masmorra; time na masmorra não treina.
- 3 quedas seguidas descem um andar; depois são precisos 3 chefes para subir.
- Salvos da versão 2 mantêm heróis, itens e recorde.
- Sem commit: o Igor ainda não pediu. `public/dist` só é gerado quando o servidor novo puder subir junto, com cópia do banco antes.

## Review Focus

- Nome do rei com HTML, espaços ou tamanho errado: o servidor recusa (Tarefa 2).
- Jogo salvo na versão 2 com baú pendente: abre sem erro e soma ausências novas (Tarefa 2).
- Trocar de equipamento no meio do andar: a vida é guardada como fração, então nunca passa de cheia nem fica negativa (Tarefa 1).
- Aba dormindo ou luta escondida por muito tempo: a encenação volta na onda do servidor (Tarefa 4).
- Sair da masmorra e voltar em sequência: nenhum ganho em dobro e o andar recomeça (Tarefa 2).

---

### Task 1: Andar, chefe e vida contínua

**Files:** Modify `shared/balance.ts`; Test `tests/shared/balance.test.ts`

**Interfaces — Produces:**
- `WAVES = 5`, `BOSS = { hp: 6, atk: 4, reward: 6 }`, `isBoss(stage: number): boolean`
- `foesAt(floor, stage, defense?): { count: number; hp: number; atk: number }`
- `killTimes(force, foes, luck?): number[]`
- `lifeAfter(force, foes, times, startLife, time): number` (vida em pontos em um instante)
- `fight(force, floor, luck?, stage?, life?): { win; seconds; life }`, com `life` de 0 a 1
- `clearFloor(force, floor, luck?): { win; seconds; life }`; `maxFloor` passa a usá-la

- [ ] Testes: `mob(1).atk` = 0,72; o chefe tem 6× a vida e 4× o ataque; sem cura a vida só cai de uma onda para a outra; toda vocação vence o andar 1 no nível 1; os testes de equilíbrio usam `clearFloor`.
- [ ] Rodar e ver falhar; implementar; rodar `node --import tsx --test tests/shared/balance.test.ts` e ver passar.
- [ ] Baixar `LIMITS.healing` até o Sacerdote sozinho ficar abaixo de qualquer trio nas quatro fases.

### Task 2: Estado, tempo e servidor

**Files:** Modify `shared/state.ts`, `shared/advance.ts`, `shared/upgrade.ts`, `server/src/routes/game.ts`, `server/src/services/gameService.ts`; Test `tests/shared/{state,advance,upgrade}.test.ts`, `tests/server/game.test.ts`

**Interfaces — Produces:**
- `Ruler = { look: "king" | "queen"; name: string }`; `GameState.ruler: Ruler | null`; `GameState.activity: "dungeon" | "training"`
- `Hunt = { id; floor; home; locked; wave; life; wins; need; falls }`
- `nextHunt(hunt: Hunt, win: boolean, life: number): Hunt` (pura; usada pelo servidor e pela encenação)
- `crown(state, look, name)`, `startTraining(state, now)`; `setHunt` leva o time à masmorra
- `Report` ganha `bosses`, `trainingSeconds` e `skills`
- `POST /start { cls, look, name }`, `POST /ruler { look, name }`, `POST /train`

- [ ] Testes de `nextHunt`: onda 0→5, chefe sobe o andar, trava repete, 3 quedas descem com `need` 3, andar 1 nunca desce.
- [ ] Testes de `advance`: ausência igual a presença nos dois modos; XP e skill nunca no mesmo período; 35 pontos por minuto; o chefe paga 6×; o recorde só muda com o chefe.
- [ ] Testes de conversão (versões 1 e 2, com baú) e das rotas, incluindo nomes recusados.
- [ ] Implementar e ver passar.

### Task 3: Ritmo

**Files:** Modify `tests/shared/player-bot.ts` e, se preciso, `shared/balance.ts`

- [ ] O jogador simulado passa 14 horas na masmorra e 10 no treino por dia.
- [ ] Os testes de ritmo passam dentro dos limites da seção 6 do desenho original. Se não passarem, ajustar XP, itens ou pontos de treino e registrar no desenho.

### Task 4: Encenação

**Files:** Modify `client/src/novo/battle.ts`, `scene.ts`, `painter.ts`; Test `tests/client/battle.test.ts`

**Interfaces — Produces:** `SceneMob.boss: boolean`; `Hud` ganha `stage` e `boss: SceneMob | null`; `Battle.setView` realinha quando a encenação difere do servidor em mais de uma luta.

- [ ] Testes: seis lutas por andar; a vida continua de uma para a outra; o chefe entra sozinho; volta de aba escondida na onda do servidor.
- [ ] Companheiros visuais por masmorra; chefe 1,7× maior com barra no alto e aviso.

### Task 5: Rei, vila, telinha e modo energia

**Files:** Create `client/src/novo/crown.ts`, `live.ts`, `energy.ts`, `prototipo/tools/ruler_art.py`; Modify `main.ts`, `village-screen.ts`, `village-data.ts`, `menu.ts`, `hud.ts`, `hunts.ts`, `heroes.ts`, `chest.ts`, `choose.ts`, `feed.ts`, `public/novo.html`, `public/css/novo.css`

**Interfaces — Consumes:** Tarefa 2 (`GameView`), Tarefa 4 (`Battle`).
**Produces:** `renderLive(root, view)`; `isSaving(): boolean`, `toggleSaving()`; bonecos `vila/heroi-king.png` e `heroi-queen.png`, retratos `king.jpg` e `queen.jpg`.

- [ ] Criação: rei ou rainha e nome; conta nova recruta em seguida; conta antiga vai direto à vila.
- [ ] Vila: o rei anda; quem treina aparece no Centro de Treinamento; quadro ao vivo no canto, com recolher.
- [ ] Caçada: ondas, chefe, **Sair da masmorra**; em treino mostra as skills e o botão de entrar.
- [ ] Modo energia: nenhum quadro de animação, só números; guardado no navegador.

### Task 6: Verificação

- [ ] Todos os testes e a checagem de tipos.
- [ ] Conta nova e conta convertida no servidor de teste, em 1600×900, 1366×768 e 360×800, com e sem modo energia.
- [ ] Copiar o banco, reiniciar o jogo do Igor e atualizar a situação do desenho.
