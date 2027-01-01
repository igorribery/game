# UX Spec: Analisador da luta (boss e chefe)

> **Status**: Construído em 2027-01-01 · **Author**: Igor + Claude · **Last Updated**: 2027-01-01
> **Journey Phase**: meio e fim de jogo · **Platform Target**: navegador (mouse, teclado e toque)
> **Template**: UX Spec · **Origem**: issue 16

## Purpose & Player Need
"Estou ganhando? Quanto falta? Quem está carregando o time?" Na luta com um boss o analisador da caçada só mostrava zeros, porque conta lutas acabadas e ali há uma só.

## Player Context on Arrival
Acabou de enfrentar o boss ou invocar o chefe. Chega querendo saber se vence, e depois o que melhorar.

## Navigation Position
Caçada › coluna da direita, no lugar do analisador da caçada.

## Entry & Exit Points
Entra sozinho quando a luta aparece na cena. Sai sozinho quando a cena volta às ondas; a contagem da caçada na masmorra segue de onde estava.

## Layout Specification
### Wireframe
```
┌ Analisador da luta          Brakkar · Fácil ┐
│ [Tempo 0:15][Dano/s 870][Cai em 0:23][Fúria em 4:44]
│ Vida do boss        20.275 de 33.450 · 60,6%│
│ ▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░                        │
│ Herói        Dano  %  Dano/s Recebido Curou │
│ Prêmio da vitória: essência, baú, ouro...   │
└─────────────────────────────────────────────┘
```
### Layout Zones
Mesmas do analisador da caçada: cabeçalho, números, heróis, lista.
### Component Inventory
`.rates`, `.bar`, `.hero-rates`, `.tally-loot`, `.tag`. Nenhum padrão novo. Sem **Zerar**: a luta zera sozinha.
### Information Hierarchy
Previsão e vida do boss, dano por herói, prêmio.

## States & Variants
| Estado | O que muda |
|---|---|
| Caminhada | tempo 0:00, previsões "—" |
| Primeiros 10 s | "Cai em" mostra "—": a média ainda oscila |
| Luta | números ao vivo |
| Fúria (5 min) | "Fúria: Ativa", em vermelho |
| Fim da luta | os números param até a cena voltar às ondas |
| Página recarregada | a cena refaz a luta até o instante atual, e a conta vem junto |
| Modo energia | sem números: etiqueta "ligue a animação"; o prêmio continua |
| Erro do servidor | o aviso do jogo; a cena e o quadro seguem com a última resposta |

## Interaction Map
Só informa. A lista do prêmio recebe foco e rola, como a de itens.

## Data Requirements
| Dado | Dono | Atualiza | Sem dado |
|---|---|---|---|
| Tempo, vida, dano, recebido, cura | luta encenada (`battle.ts`, regras de `shared/combat.ts`) | a cada 250 ms | "—" |
| Fúria | `FURY` em `shared/boss-skills.ts` | a cada 250 ms | — |
| Prêmio | `prizeOf`, `bossEssence`, `BOSS_WORTH` | quando a caçada muda | — |

Dano conta só a vida tirada: o que passa da morte fica fora. **Cai em** = vida que falta × tempo ÷ vida já tirada do boss.

## Events Fired
Nenhum: o quadro não dá ordens.

## Transitions & Animations
Sem entrada nem saída animada. Números com largura fixa, para não tremer.

## Input Method Completeness Checklist
- [x] Teclado · [x] Toque · [x] Nada essencial só no mouse parado (as dicas só repetem o rótulo por extenso)

## Accessibility Requirements
Fúria muda de palavra além da cor. A barra tem o número ao lado. Tabela com cabeçalhos de linha e coluna.

## Localization Considerations
Só português. Rótulos até 8 letras; nome do chefe e dificuldade até 22.

## Acceptance Criteria
1. Em até 1 s depois do primeiro golpe, tempo e dano deixam de ser zero.
2. A soma do dano dos heróis é igual à vida tirada dos monstros da luta.
3. Recarregar a página no meio da luta mantém tempo e dano, com até 1 s de diferença.
4. Nunca aparece NaN, Infinity nem previsão antes de 10 s.
5. Ao voltar às ondas, o analisador da caçada reaparece.
6. Nada corta nem rola de lado em 375, 1024, 1366 e 1920 px de largura.
7. O quadro atualiza em menos de 16 ms.

## Open Questions
- Guardar o resumo da última luta para consultar depois? Seria novidade; não foi feito.
- Não há `design/accessibility-requirements.md` nem mapa de jornada.
