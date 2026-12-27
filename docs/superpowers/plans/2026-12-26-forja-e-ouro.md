# Forja, ouro escasso e 28 masmorras: plano de construção

**Desenho:** `docs/superpowers/specs/2026-12-26-forja-e-ouro-design.md`

**Arquitetura:** as regras ficam em `shared/` e o servidor decide tudo. `Kind` passa a ser o número da peça (0 a 21), então `bag[peça][raridade]` e `gear[peça]` continuam com o mesmo formato.

| Passo | Arquivos | Pronto quando |
|---|---|---|
| 1. Masmorras | `shared/dungeons.ts` (28 masmorras, alas, tipos), `shared/catalog.ts` (elementos, protetores), `shared/balance.ts` (`forceOf` com protetor e ar pesado) | Cada faixa tem 1 de ouro, 1 de XP, 2 de itens e os 7 elementos. Nenhum trio é o melhor em mais de 3 elementos |
| 2. Peças e materiais | `shared/catalog.ts`, `shared/items.ts`, `shared/advance.ts` | Monstro solta material, só chefe e dourado soltam peça, tirar peça funciona |
| 3. Trabalho do rei | `shared/work.ts` (receitas, fila, skills, elixir) | Uma hora fechado rende o mesmo que uma hora aberto. Cancelar devolve tudo que falta |
| 4. Save e servidor | `shared/upgrade.ts` (versão 4), `server/src/routes/game.ts` | Nenhuma peça, ouro ou essência some na conversão |
| 5. Ritmo | `tests/shared/player-bot.ts`, `tests/shared/pace*.ts` | Metas da seção 12 do desenho |
| 6. Arte | `prototipo/tools/variants_art.py` | Cada par de monstro e elemento tem desenho |
| 7. Telas | `client/src/novo/*` | Seção 11 do desenho, em 1600, 1366 e 360 de largura |
| 8. Publicar | backup do banco, `public/dist`, porta 3777 | Conta antiga e conta nova jogam sem erro |

**Cuidados:** material e ouro nunca negativos; pedidos repetidos não duplicam; dose de elixir gasta uma vez por andar; tempo parado além de 12 horas não rende.
