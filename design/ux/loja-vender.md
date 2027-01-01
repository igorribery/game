# UX Spec: Loja, modo Vender, e o valor do loot na caçada

> **Status**: Revisado em 2027-01-01 (sem bloqueios; acessibilidade não avaliada, falta definir o nível do projeto) · **Author**: Igor + Claude · **Last Updated**: 2027-01-01
> **Journey Phase**: todo o jogo · **Platform Target**: navegador (mouse, teclado e toque)
> **Template**: UX Spec · **Origem**: issue 15

## Purpose & Player Need
Como no Tibia: tudo que cai vale ouro. O jogador quer esvaziar o depósito na Loja e saber, durante a caçada, quanto ela rende somando o que dá para vender.

## Player Context on Arrival
Volta da caçada com pilhas que não vai usar. Quer vender rápido, sem medo de vender a peça errada.

## Navigation Position
Vila › Loja › trilho **Comprar · Vender**. O valor do loot fica em Caçada › Analisador.

## Entry & Exit Points
Entrada pelo menu ou pelo prédio (abre no último modo usado na sessão). Saída pelo menu. Nada pendente.

## Layout Specification
### Wireframe
```
┌ [Comprar][Vender]  [Itens][Materiais]  [Todas][Vocação][Espaço] ┐┌ VENDER ───────────────┐
│ [ ][ ][ ][ ][ ][ ][ ][ ][ ][ ]                                  ││ [peça] Espada Curta   │
│ [ ][ ][ ][ ]                                                    ││ Comum · nível 10      │
│                                                                 ││  Cada     │ Tudo (N)  │
│                                                                 ││     2     │    48     │
│                                                                 ││ Quantidade [− 1 +][Tudo] 
│                                                                 ││ [ Vender por 2 ]      │
└─────────────────────────────────────────────────────────────────┘└───────────────────────┘

Analisador da caçada
┌ Tempo ┬ Abates/h ┬ Ouro/h ┬ Loot/h ┬ Total/h ┐
└───────┴──────────┴────────┴────────┴─────────┘
Itens que caíram:  [i] Elmo Aberto Comum   3   (moeda) 6
```
### Layout Zones
1. **Estoque**: grade do Inventário, com abas Itens e Materiais. Rola sozinha.
2. **Venda**: ficha curta, preço de cada uma e da pilha, quantidade, botão.

Abaixo de 1100 px: uma coluna; escolher leva a tela até a venda.

### Component Inventory
`toggle`/`.rail`, `picker`, `stackSlot`, `materialSlot`, `stepper`, `.supply-stats`, `button`, `tags`, `emptyState`, `.rates`. Nenhum padrão novo.

### Information Hierarchy
1. O que está escolhido · 2. Quanto vale · 3. Quantidade · 4. Resto do estoque.

## States & Variants
| Estado | O que muda |
|---|---|
| Nada escolhido | "Clique no que quer vender" |
| Lendária ou melhor, refinada, ou Coração Elemental | pede confirmação |
| Sem itens / sem materiais | quadro vazio |
| Carregando | o jogo inteiro só aparece depois da primeira resposta do servidor; depois disso, `data-saving` enquanto a ordem vai e volta |
| Sem resposta ou recusa | aviso vermelho com o motivo por 8 s; nada é gasto nem vendido |
| Pilha acabou | a escolha some; o foco volta à grade |
| Caçada sem loot | Loot/h e Total/h em 0 |
| Não se vende | varinhas, elixires, poções, chaves, baús e essência não aparecem |

## Interaction Map
| Alvo | Mouse e toque | Teclado | Resultado |
|---|---|---|---|
| Comprar · Vender | clique | Enter/Espaço | troca o modo |
| Espaço da grade | clique | Enter/Espaço | escolhe, quantidade 1 |
| − / + / Tudo / número | clique ou digitar | igual | muda a quantidade e o preço do botão |
| Vender por N | clique | Enter/Espaço | vende na hora ou confirma |

Nada é escolhido sozinho depois de uma venda: um clique repetido não vende outra pilha.

## Data Requirements
| Dado | Dono |
|---|---|
| preço de peça e de material | `shared/prices.ts` (novo, funções puras) |
| `bag`, `refined`, `materials`, `gold` | `shared/state.ts` |
| `tally` (sessão da caçada) | `shared/advance.ts` |

## Events Fired
`POST /sell` `{ kind, tier, plus, count, confirm? }` e `POST /sell-material` `{ id, count, confirm? }`. Resposta: o ouro recebido.

## Transitions & Animations
Só o aviso escrito padrão.

## Input Method Completeness Checklist
- [x] Teclado: modo › abas › filtros › grade › quantidade › vender
- [x] Toque, alvos de 44 px ou mais
- [x] Foco volta à pilha que sobrou ou à grade

## Accessibility
Preço escrito no botão. Cada espaço diz nome, quantidade e preço. O projeto não tem nível de acessibilidade definido.

## Localization Considerations
Só português. Números com ponto de milhar; o maior, 288.000 por peça, cabe no botão largo. Rótulos do analisador: até 8 letras.

## Acceptance Criteria
1. Toda peça e todo material que cai em masmorra tem preço maior que zero.
2. O ouro recebido é exatamente o escrito no botão.
3. Fazer uma peça só para vender dá sempre prejuízo.
4. Total/h = Ouro/h + Loot/h, com os mesmos preços da Loja.
5. Vender uma pilha leva no máximo 3 cliques: escolher, Tudo, Vender.
6. Venda valiosa sem confirmar é recusada pelo servidor.
7. Em 1366×768 e 1920×1080 o botão Vender aparece sem rolar; em 375 px nada sai da largura da tela.
8. A tela desenha em menos de 100 ms com 300 pilhas.

## Open Questions
- Vender várias pilhas de uma vez (ex.: todas as Comuns) não foi pedido e fica de fora.
- Não há mapa de jornada nem `design/accessibility-requirements.md`.
