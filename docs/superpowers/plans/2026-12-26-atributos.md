# Atributos e níveis dos itens: plano de construção

> **Para quem executa:** use superpowers:executing-plans, tarefa por tarefa. Os passos usam caixas (`- [ ]`).

**Objetivo:** 154 itens com atributos fixos e luta golpe a golpe, com vida por herói e ataque em área.

**Arquitetura:** cada item (peça × nível) é um `Kind` de 0 a 153, `slot * 7 + rank`. Assim `bag[kind][tier]`, a fila, a fusão e os relatórios mantêm o formato. A luta vira um simulador de eventos em `shared/combat.ts`, usado pelo servidor e pela tela.

**Tecnologia:** TypeScript, Express, better-sqlite3, esbuild, Go para a arte.

**Desenho:** `docs/superpowers/specs/2026-12-26-atributos-design.md`

## Regras gerais

- Nomes de código em inglês, textos em português, funções pequenas.
- Todo sorteio e todo tempo são do servidor. A tela usa o mesmo motor só para encenar.
- `public/` é servida ao vivo na porta 3777: testar na cópia (3791) e publicar tudo junto no fim.
- Sem commits até o Igor pedir.

## Pontos de atenção

- Save antigo com pedido na fila, baú fechado e peça vestida acima do nível do herói: nada some, e a peça segue vestida.
- Tirar uma peça acima do nível do herói: a tela avisa antes que não dá para vestir de novo.
- Trocar de time ou de masmorra no meio do andar: vida e recargas recomeçam.
- Herói da frente cai no chefe: o próximo assume e a luta continua.
- Forjar item acima do nível do herói mais forte, por pedido direto ao servidor: recusado sem gastar nada.

## Tarefas

### 1. Itens com nível e atributos
Arquivos: `shared/catalog.ts`, criar `shared/stats.ts`, `tests/shared/stats.test.ts`.
Produz: `ITEM_LEVELS`, `PIECES` (154), `slotOf(kind)`, `rankOf(kind)`, `kindOf(slot, rank)`, `powerOf(kind, tier)`, `statsOf(kind, tier): Stats`, `STAT_LIMITS`, `addStats`.
- [ ] Testes: 154 nomes únicos; Arco do Falcão Raro dá 2,32 de dano, 7,1% de velocidade e 3,3% de crítico; nenhum conjunto passa da coluna "só com itens" do desenho.
- [ ] Implementar e passar.

### 2. Luta golpe a golpe
Arquivos: criar `shared/combat.ts`; `shared/balance.ts`; `shared/dungeons.ts` (defesa por faixa, `area` no `Foe`); `tests/shared/combat.test.ts`, `balance.test.ts`.
Produz: `forceOf(team, foe, weakened): Force`, `fight(force, floor, stage, options): FightResult` com `vitals`, `clearFloor`, `maxFloorOf(team, wings)`.
- [ ] Testes: sem atributos, dano médio igual ao antigo com 3% de folga; lançar para os golpes; a área fere quem está atrás; a armadura segura só o físico; a frente cai e a luta segue; vaga vazia pesa; bônus somam.
- [ ] Implementar e passar.

### 3. Estado, economia e save
Arquivos: `shared/state.ts` (versão 5, `gear: {slot: {kind, tier}}`, `hunt.vitals`), `items.ts`, `work.ts`, `advance.ts`, `upgrade.ts` e seus testes.
- [ ] Testes: nível exigido para vestir e forjar; ouro × 1, 1,5, 2,5, 4, 6, 8, 12; cada faixa solta o seu nível; conversão mantém contagem e nunca enfraquece, salvo Divino e Celestial.
- [ ] Implementar e passar.

### 4. Telas
Arquivos: `client/src/novo/` (`battle`, `scene`, `bag`, `worn`, `forge`, `heroes`, `ui`, `live`, `hunts`, `painter`), `public/css/novo.css`.
- [ ] Vida e lançamento por herói, aviso da área, ficha de atributos, comparação verde e vermelha, escolha de nível na forja.
- [ ] Testes de `battle` e `dom` passam; conferir em 1600 e em 360 de largura.

### 5. Arte
Arquivos: `prototipo/tools/arte3d/items.go`, `itemkit.go`, `publicar.py`; saída em `public/assets/novo/pecas/<classe>.png`.
- [ ] Forma pelo nível, material e brilho pela raridade. 1.078 desenhos, nenhum igual a outro.

### 6. Ritmo e publicação
- [ ] `player-bot` forja e veste por nível. Metas do trio valem; o solo ganha metas próprias, mais lentas.
- [ ] Todos os testes, tipos, cópia do banco, publicação e conferência do save do Igor.
