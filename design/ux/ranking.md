# UX Spec: Ranking

> **Status**: Revisado em 2027-01-02 (sem bloqueios; acessibilidade não avaliada, falta definir o nível do projeto) · **Author**: Igor + Claude · **Last Updated**: 2027-01-02
> **Journey Phase**: todo o jogo · **Platform Target**: navegador (mouse, teclado e toque)
> **Template**: UX Spec · **Origem**: pedido do Igor em 2027-01-02

## Decisões do Igor
- **Nome:** o herói não tem nome. A linha mostra o nome do rei ou da rainha em destaque e a vocação ao lado: "Falcalz · Arqueiro".
- **Lista de nível:** todos os heróis entram, como os personagens no Tibia. Um filtro mostra uma vocação só.
- **Rei:** as skills de Forja e Alquimia também têm ranking.

## Purpose & Player Need
Como os highscores do Tibia. O jogador quer saber em que lugar está entre todos, em cada maestria, e quem precisa passar para subir.

## Player Context on Arrival
Acabou de subir um nível ou uma maestria, ou está esperando o treino. Chega calmo e curioso, por vontade própria.

## Navigation Position
Menu do alto › Ranking, endereço `/ranking`. Sempre disponível. Não é um prédio da vila.

## Entry & Exit Points
| Entrada | Como | Leva |
|---|---|---|
| Menu | clique em Ranking | a última lista vista na sessão; na primeira vez, Nível |
| Endereço `/ranking` | F5 ou link | Nível |

| Saída | Como | Notas |
|---|---|---|
| Qualquer tela | menu | nada pendente |
| Vila | Esc | padrão do jogo |

## Layout Specification
### ASCII Wireframe
```
┌ RANKINGS ─────────────────────┐┌ [ícone] NÍVEL              [Você: 3º] ┐
│ [Nível]                       ││ [Todas][Guerreiro][Sacerdote][Mago]…   │
│ Guerreiro                     ││                                        │
│ [Ataque][Defesa][Def. Elem.]  ││  1º [foto] Morgana · Mago  ▓▓▓▓░░   87 │
│ Sacerdote                     ││  2º [foto] Arthur · Druida ▓▓░░░░   85 │
│ [Luz][Bênção]                 ││ ▌3º [foto] Falcalz · Arq.  ▓▓▓▓▓░   81 │ ← sua linha
│ Mago  [Fogo][Raio]            ││  …                                     │
│ …                             ││ 50º                                    │
│ Rei   [Forja][Alquimia]       ││ ─────                                  │
│                               ││ ▌212º [foto] Falcalz · …           44  │ ← só fora dos 50
└───────────────────────────────┘└────────────────────────────────────────┘
```
### Layout Zones
1. **Listas:** 18 rankings, separados por vocação. Resolve as duas maestrias chamadas "Luz" (Sacerdote e Arqueiro). Rola sozinha.
2. **Classificação:** título, sua posição, filtro (só em Nível) e as 50 primeiras linhas. Rola sozinha.

Abaixo de 1100 px: uma coluna; escolher uma lista leva a tela até a classificação.

### Component Inventory
| Peça | Padrão | Interativa |
|---|---|---|
| Botão de lista, com o ícone da maestria | `toggle` | sim |
| Filtro de vocação | `.rail` + `toggle` | sim |
| "Você: 3º" | `.tag` | não |
| Linha da classificação | **nova**: `.ranks li` | não |
| Progresso até o próximo nível | `bar` | não |
| Lista vazia e falha | `emptyState` + `button` | só o botão |

### Information Hierarchy
1. Quem está na frente e com que nível · 2. Onde eu estou · 3. Quanto falta para o próximo nível · 4. As outras listas.

## Regras da classificação
- Ordem: nível; empate, quem tem mais pontos rumo ao próximo nível; empate de novo, a conta mais antiga. Não há posição repetida.
- Vale o nível **treinado**. O bônus de maestria das peças não conta: trocar de roupa não muda o lugar.
- Com o filtro de vocação, a contagem começa do 1º dentro dela.
- "Você" é o seu herói mais bem colocado na lista aberta, já com o filtro.
- Conta sem rei escolhido não aparece.
- Um jogador ausente entra com o que tinha na última vez em que o jogo dele falou com o servidor.
- Só olhar: o ranking não dá prêmio e não mexe na economia.

## States & Variants
| Estado | Quando | O que muda |
|---|---|---|
| Carregando | primeira vez em cada lista | "Carregando…" no lugar das linhas; o resto já funciona |
| Atualizando | a lista aberta passou de 60 s: o jogo pede de novo na sincronização seguinte (a cada 15 s) | as linhas antigas ficam até as novas chegarem |
| Falha | sem resposta ou recusa | "O ranking não respondeu" e o botão "Tentar de novo"; se já havia linhas, elas ficam e o jogo tenta sozinho 60 s depois |
| Vazia | ninguém na lista | "Ninguém aqui ainda" |
| Fora dos 50 | sua melhor posição passa de 50 | sua linha aparece no fim, separada |
| Resposta atrasada | trocou de lista antes da resposta | a resposta antiga não aparece na lista nova |

## Interaction Map
| Alvo | Mouse e toque | Teclado | Resultado |
|---|---|---|---|
| Lista | clique | Enter/Espaço | mostra a classificação dela, do alto |
| Vocação | clique | Enter/Espaço | filtra o Nível |
| Tentar de novo | clique | Enter/Espaço | pede de novo |
| Classificação | roda ou arrasto | Tab até ela e setas | rola |

## Events Fired
Nenhum muda o jogo. Escolher uma lista pede `GET /api/ranking?board=…&cls=…`. Não há análise de uso no projeto.

## Transitions & Animations
Entrada padrão das telas. Sem animação nas linhas. Com menos movimento pedido pelo sistema, nada se mexe.

## Data Requirements
| Dado | Dono | Atualiza | Sem dado |
|---|---|---|---|
| nível, maestrias, skills do rei | `shared/state.ts` (salvo por conta) | o servidor refaz as listas no máximo a cada 15 min | a conta não entra |
| ordem e posição | `shared/ranking.ts` (novo) | junto com as listas | lista vazia |
| nome e rei/rainha | `state.ruler` | igual | a conta não entra |

Só leitura. A resposta não leva e-mail, usuário nem número da conta.

## Input Method Completeness Checklist
- [x] Teclado: listas › filtro › classificação, com foco visível
- [x] Mouse
- [x] Toque: listas com 42 px e filtro no tamanho padrão do trilho (38 px)

## Accessibility
A classificação é uma lista ordenada; cada linha é lida como "3º, Falcalz, Arqueiro, nível 81". Sua linha tem a marca "Você" escrita, não só a cor. Os três primeiros têm cor de medalha e também o número. O projeto não tem nível de acessibilidade definido.

## Localization Considerations
Só português. O nome do rei tem até 16 letras e a maior vocação é "Mago das Trevas": o nome corta com reticências e a vocação desce para a linha de baixo. Botão de lista: até 16 letras ("Defesa Elemental").

## Acceptance Criteria
- [ ] As 18 listas abrem: Nível, 15 maestrias, Forja e Alquimia.
- [ ] Em Nível, os 7 heróis da conta aparecem, cada um na sua linha; filtrar por Arqueiro deixa só Arqueiros, contados do 1º.
- [ ] Vestir uma peça que dá maestria não muda a posição.
- [ ] Com mais de 50 na frente, a sua linha aparece no fim com a posição certa.
- [ ] Sem servidor, aparece "O ranking não respondeu" com o botão "Tentar de novo".
- [ ] A resposta não contém e-mail, usuário nem número da conta.
- [ ] A tela desenha 50 linhas em menos de 100 ms.
- [ ] Em 1366×768 e 1920×1080 a página não rola; em 375 px nada passa da largura da tela.
- [ ] Só com o teclado dá para chegar a todas as listas e ao filtro.

## Open Questions
- Não há mapa de jornada nem `design/accessibility-requirements.md`.
- A linha `.ranks li` é nova e foi registrada em `interaction-patterns.md`.
