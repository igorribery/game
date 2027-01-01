# UX Spec: Forja, aba Refinar

> **Status**: Revisado em 2027-01-01 (sem bloqueios; acessibilidade não avaliada, falta definir o nível do projeto) · **Author**: Igor + Claude · **Last Updated**: 2027-01-01
> **Journey Phase**: meio e fim de jogo · **Platform Target**: navegador (mouse, teclado e toque)
> **Template**: UX Spec · **Origem**: issue 14

## Purpose & Player Need
Deixar qualquer peça mais forte, **em uso ou guardada**, sem ter de equipá-la antes. Hoje só a peça em uso aparece, então quem guarda uma arma de nível maior não consegue prepará-la.

## Player Context on Arrival
- Pelo menu Forja → Refinar: quer gastar ouro e essência no que o time usa.
- Pelo Inventário ou Heróis → botão **Refinar**: já escolheu a peça e espera vê-la escolhida.
- Estado emocional: aposta. A chance, o que se perde e o custo têm de estar à vista antes do clique.

## Navigation Position
Vila › Forja › Refinar (terceira opção do trilho Criar · Fusão · Refinar).

## Entry & Exit Points
| Entrada | Chega com |
|---|---|
| Trilho da Forja | primeiro herói do time, arma em uso |
| Peça guardada › Refinar | essa pilha, no herói da vocação dela |
| Peça em uso › Refinar | esse herói e espaço |

Saída: menu, trilho da Forja. Nada fica pendente ao sair.

## Layout Specification
### Wireframe
```
┌ PEÇA   [Criar][Fusão][Refinar] ┐┌ REFINO ──────────────────┐┌ FICHA ───────────────┐
│ Herói  (o)(o)(o)(o)(o)(o)(o)   ││  [peça +5]  ›  [peça +6] ││ Espada Curta +5      │
│ Em uso                         ││ +1 +2 +3 +4| +5 +6 +7    ││ Raro · nível 10      │
│ [ ][ ][ ][ ][ ][ ][ ][ ]       ││ 100 100 90 80 60 45 30%  ││ ▲ o que o +6 soma    │
│ Guardadas              12      ││  45%   de chegar ao +6   ││ Ataque  +40  ▲ 0,4   │
│ [ ][ ][ ][ ][ ][ ][ ]          ││ Se falhar: +5 → +4       ││ Vida    ...          │
│ [ ][ ][ ][ ]   (rola aqui)     ││ Custo [ouro][essência]   ││ Atributos ...        │
│                                ││ [ Refinar ] Falta ouro   ││ [Exige nível 25]     │
└────────────────────────────────┘└──────────────────────────┘└──────────────────────┘
```
### Layout Zones
1. **Escolha** (esquerda): herói, 8 espaços em uso, grade das guardadas da vocação. Só a grade rola.
2. **Decisão** (centro): de › para, passos com a chance de cada um, chance atual, risco, custo, botão.
3. **Ficha** (direita, 340 px): padrão de ficha do jogo com o ganho do próximo nível. Ocupa o lugar do quadro da skill do rei, que não muda nada no refino.

Abaixo de 1100 px: uma coluna, na ordem 1, 2, 3; escolher uma peça leva a tela até a decisão.

### Component Inventory
`toggle`/`.rail`, `.classes`, `wornSlot`, `stackSlot`, `.plus-steps` (ganha a chance), `.cost`, `button`, `tags`, `emptyState`, `pieceHead` + `compared`. Nenhum padrão novo.

### Information Hierarchy
1. Peça escolhida e chance · 2. O que acontece se falhar · 3. Custo e o que falta · 4. Ganho · 5. Outras peças.

## States & Variants
| Estado | O que muda |
|---|---|
| Peça em uso | etiqueta "Em uso: Guerreiro" |
| Guardada | etiqueta "Guardadas: N"; refina **uma** da pilha |
| Nível acima do herói | etiqueta "Exige nível X"; refina normalmente |
| Guardada no +0 e que ainda funde | etiqueta "Refinada não entra na fusão" |
| Chance 100% | sem aviso de risco |
| Falta ouro ou essência | quadro do custo em vermelho, botão desligado, motivo ao lado |
| +7 | sem custo nem botão; "Esta peça chegou ao refino máximo" |
| Espaço vazio | "Guerreiro não usa nada aqui" |
| Sem guardadas | "Nenhuma peça guardada desta vocação" |
| Carregando | o jogo inteiro só aparece depois da primeira resposta do servidor; depois disso, `data-saving` enquanto a ordem vai e volta |
| Sem resposta ou recusa | aviso vermelho com o motivo por 8 s; nada é gasto nem vendido |

## Interaction Map
| Alvo | Mouse e toque | Teclado | Resultado |
|---|---|---|---|
| Herói | clique | Tab + Enter/Espaço | troca a vocação e escolhe a arma em uso |
| Peça em uso ou guardada | clique | Tab + Enter/Espaço | escolhe |
| Refinar | clique | Enter/Espaço | tenta uma vez; a escolha acompanha a peça no novo refino |
| Peça (parar o mouse) | janelinha | a ficha mostra o mesmo | compara |

Lendária ou melhor não pede confirmação: a peça nunca se perde, e o custo está à vista.
Clique duplo não tenta duas vezes enquanto a resposta não chega.

## Data Requirements
| Dado | Dono | Leitura/escrita |
|---|---|---|
| `heroes[].gear`, `bag`, `refined` | `shared/state.ts` | leitura; escrita só pelo servidor |
| `gold`, `essence` | `shared/state.ts` | leitura |
| chance, custo, risco | `shared/refine.ts` | funções puras |

## Events Fired
`POST /refine` com `{ cls, slot }` (em uso) ou `{ kind, tier, plus }` (guardada). Resposta: `{ success, plus }`.

## Transitions & Animations
Acerto: o "de › para" pulsa. Falha: treme 0,3 s. Com `prefers-reduced-motion`, nenhuma; o aviso escrito diz o resultado.

## Input Method Completeness Checklist
- [x] Tudo por teclado, na ordem herói › em uso › guardadas › refinar
- [x] Tudo por toque, alvos de 44 px ou mais
- [x] Foco visível e mantido no botão Refinar depois da tentativa
- [x] Nada depende só do mouse parado

## Accessibility
Chance, risco e falta escritos, nunca só por cor. Resultado anunciado no aviso da tela (`aria-live`). Grade com nome e rolagem por teclado. O projeto não tem nível de acessibilidade definido.

## Localization Considerations
Só português. Nome de peça até 30 letras quebra em duas linhas na ficha; botões não têm largura fixa.

## Acceptance Criteria
1. Peça guardada de nível maior que o do herói pode ser refinada sem equipar.
2. Refinar uma de uma pilha de 3 deixa 2 na pilha e cria 1 com +1, que fica escolhida.
3. Recusa por falta de ouro não muda a pilha nem o saldo.
4. Inventário › Refinar abre a aba com a peça escolhida, em no máximo 2 cliques a partir da grade.
5. A falha mostra antes do clique em que nível a peça fica.
6. Em 1366×768 e 1920×1080 o botão Refinar aparece sem rolar; em 375 px nada sai da largura da tela.
7. A tela desenha em menos de 100 ms com 300 pilhas guardadas.

## Open Questions
- Não há mapa de jornada (`design/player-journey.md`); o contexto de chegada veio da issue.
- Não há `design/accessibility-requirements.md`.
