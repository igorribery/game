# UX Spec: Mercado

> **Status**: Construído e revisado em 2027-01-02 (acessibilidade não avaliada, falta definir o nível do projeto) · **Author**: Igor + Claude · **Last Updated**: 2027-01-02
> **Journey Phase**: do nível 20 em diante · **Platform Target**: navegador (mouse, teclado e toque)
> **Template**: UX Spec · **Origem**: pedido do Igor em 2027-01-02

## Decisões do Igor
- **Modelo:** ofertas de venda e de compra, "igual o do Tibia mesmo".
- **Taxa:** 1%, paga na hora por quem cria a oferta. Quem aceita não paga. Cancelar ou vencer não devolve a taxa.
- **O que se negocia:** peças (também refinadas), materiais (também o Coração Elemental), elixires e poções. Varinha fica só na Loja.
- **Quem pode:** contas com um herói no nível 20 ou mais. Abaixo disso o mercado abre só para olhar.
- **Tela:** a do Tibia. Item à esquerda; vendas, compras e criação de oferta à direita.

## Purpose & Player Need
O jogador quer transformar em ouro o que sobra, conseguir o que falta sem depender da sorte, e saber quanto cada coisa vale.

## Player Context on Arrival
Voltou da caçada com a bolsa cheia, ou parou numa receita por falta de um material. Chega querendo uma coisa só: vender isto, ou achar aquilo. Pode ter muito ouro em jogo, então um erro de preço custa caro.

## Navigation Position
Menu do alto › Mercado, endereço `/mercado`. Sempre disponível. Não é um prédio da vila.

## Entry & Exit Points
| Entrada | Como | Leva |
|---|---|---|
| Menu | clique em Mercado | Mercado, com o último item visto na sessão |
| Endereço `/mercado` | F5 ou link | Mercado, sem item escolhido |

| Saída | Como | Notas |
|---|---|---|
| Qualquer tela | menu | o preço digitado e não enviado se perde |
| Vila | Esc | padrão do jogo |

## Regras
| Regra | Valor |
|---|---|
| Taxa | `teto(preço × quantidade × 1%)`, mínimo 1 de ouro. Vale para a oferta inteira, mesmo que feche na hora |
| Garantia | a venda guarda os itens, a compra guarda o ouro, desde a criação |
| Encontro na hora | uma oferta nova fecha com as do outro lado que tenham preço igual ou melhor, da melhor para a pior; empate, a mais antiga |
| Preço do encontro | o de quem chegou primeiro. O comprador que aceitava pagar mais recebe a diferença |
| Aceitar | qualquer oferta, inteira ou em parte, mesmo que não seja a melhor |
| Duração | 30 dias. Vencida, o que sobrou volta para o dono, sem a taxa |
| Limites | 100 ofertas abertas por conta · preço até 1 bilhão por unidade · 100.000 unidades por oferta |
| Nome | o do rei ou da rainha, ou "Anônimo" se o dono pediu |
| Própria oferta | ninguém aceita a sua; e uma oferta que fecharia com outra da mesma conta é recusada |
| Média | das trocas dos últimos 30 dias, pesada pela quantidade |
| Entrega | na hora para quem está jogando a ação; para o outro, na próxima conversa do jogo dele com o servidor (até 15 s, ou ao voltar) |

**Na economia:** não cria nada. Tira 1% do valor de cada oferta, para sempre. Essência, chaves e baús não entram.

## Layout Specification
### ASCII Wireframe
```
[ Mercado ][ Minhas ofertas 3 ][ Histórico ]
┌ ITENS ───────────────────┐┌ [▣] AÇO ORC                                  ┐
│ [Itens|Materiais|Poções] ││ Você tem 320 · Média 12 · Última 11 · Loja 3 │
│ [buscar…]                ││ [Comum|Incomum|Raro|…]  [Refino ▾]  ← peças  │
│ [Todos|Com ofertas|Tenho]││ VENDAS     qtd    preço    total             │
│ [Vocação ▾] [Espaço ▾]   ││ Morgana    500      12     6.000   [Comprar] │
│ ▣ Aço Orc       2 ofertas││ Você       200      13     2.600   Sua       │
│ ▣ Couro de Orc           ││ COMPRAS                                      │
│ ▣ Presa de Orc  1 oferta ││ Lia        900      10     9.000   [Vender]  │
│ …                        │├──────────────────────────────────────────────┤
│                          ││ CRIAR OFERTA [Vender|Comprar]   [☐ Anônimo]  │
│                          ││ Preço [   12]  Quantidade [−][100][+] [Tudo] │
│                          ││ Total 1.200 · Taxa 12        [Criar oferta]  │
└──────────────────────────┘└──────────────────────────────────────────────┘
```
Aceitar uma oferta troca o quadro de baixo, no mesmo lugar:
```
│ COMPRAR DE MORGANA                            [Voltar]  │
│ Quantidade [−][500][+] [Tudo]  Total 6.000   [Comprar]  │
```
Minhas ofertas e Histórico ocupam a tela inteira:
```
┌ MINHAS OFERTAS 3 de 100 ──────────── Ouro guardado em compras: 9.000 ┐
│ ▣ Aço Orc   Venda    200 de 500    12     2.400    29 dias [Cancelar]│
└──────────────────────────────────────────────────────────────────────┘
```

### Layout Zones
1. **Abas:** Mercado, Minhas ofertas (com a contagem) e Histórico.
2. **Itens:** tipo, busca, filtros e a lista. Só a lista rola.
3. **Livro do item:** cabeçalho, números, raridade e refino (só em peças, cada opção com a contagem de ofertas dela), vendas e compras. Cada lista rola sozinha.
4. **Negócio:** criar oferta, ou aceitar a oferta escolhida. Sempre à vista no computador.

Abaixo de 1100 px: uma coluna. Escolher um item leva a tela até o livro dele.

### Component Inventory
| Peça | Padrão | Interativa |
|---|---|---|
| Abas, tipo, filtro, raridade, vender/comprar | `.rail` + `toggle` | sim |
| Vocação, espaço e refino | `picker` | sim |
| Busca e preço | campo de texto e de número | sim |
| Linha de item, com desenho, nome e contagem | **nova**: `.goods li` | sim |
| Números do item | `.supply-stats` | não |
| Linha de oferta | **nova**: `.offers-table` | só o botão |
| Quantidade | `stepper` + "Tudo" | sim |
| Criar, comprar, vender | `button` principal | sim |
| Confirmação | `confirmed` | sim |
| Lista vazia e falha | `emptyState` + `button` | só o botão |

### Information Hierarchy
1. Melhor preço de venda e de compra · 2. Total que vou pagar ou receber, com a taxa · 3. Quanto tenho · 4. Média · 5. Quem oferece.

## States & Variants
| Estado | Quando | O que muda |
|---|---|---|
| Sem item | chegou pelo endereço | "Escolha um item" no lugar do livro |
| Carregando | primeira vez em cada livro | "Carregando…" nas ofertas; a criação já funciona |
| Atualizando | o livro aberto passou de 10 s: o jogo pede de novo na sincronização seguinte (a cada 15 s) | as linhas antigas ficam até as novas chegarem |
| Falha | sem resposta | "O mercado não respondeu" e "Tentar de novo"; se já havia linhas, elas ficam |
| Sem ofertas | ninguém vende, ou ninguém compra | "Ninguém vendendo" ou "Ninguém comprando" em cada lista |
| Sua oferta | a linha é da conta | fundo dourado e a etiqueta "Sua", sem botão |
| Fora da média | preço de venda ou de compra 25% ou mais longe da média | etiqueta "▲ 40%" ou "▼ 40%" ao lado do preço |
| Nível baixo | nenhum herói no 20 | o livro aparece; no quadro de negócio, "Abre no nível 20" e uma barra até lá |
| Não pode | falta ouro, item ou preço | botão desligado com o motivo nele: "Falta ouro", "Você não tem", "Diga o preço" |
| Oferta mudou | outro levou antes | aviso "Essa oferta acabou de sair" ou "Só restam 30"; o livro se atualiza |
| Fecha na hora | o preço digitado encontra ofertas | o botão diz "Criar oferta" e uma etiqueta diz "Fecha na hora com 300" |
| 100 ofertas | limite da conta | botão desligado: "Limite de 100 ofertas" |
| Negócio enquanto fora | algo foi vendido ou comprado | aviso ao receber: "Mercado: vendeu 200× Aço Orc por 2.400 de ouro", 8 s. O Histórico guarda por 30 dias |

## Interaction Map
| Alvo | Mouse e toque | Teclado | Resultado |
|---|---|---|---|
| Linha de item | clique | Enter/Espaço | abre o livro do item |
| Busca | digitar | digitar | filtra a lista; em Itens, procura em todas as vocações |
| Comprar / Vender na linha | clique | Enter/Espaço | escolhe a oferta e leva ao quadro de baixo. Nada é gasto |
| Voltar | clique | Enter/Espaço | volta a criar oferta |
| Preço, quantidade | digitar, − e + | digitar; Enter envia | refaz total e taxa na hora |
| Criar, Comprar, Vender | clique | Enter/Espaço | envia, com confirmação se for o caso |
| Cancelar | clique | Enter/Espaço | devolve o que sobrou; pergunta antes, porque a taxa se perde |

**Pedem confirmação:** entregar peça de Lendário para cima, refinada ou Coração Elemental; gastar mais da metade do ouro; vender por menos do que a Loja paga; preço 25% ou mais longe da média, para o lado ruim de quem confirma; cancelar.

## Events Fired
| Ação | Pedido |
|---|---|
| Criar | `POST /api/game/offer` `{ good, side, price, count, anonymous, confirm? }` |
| Aceitar | `POST /api/game/accept` `{ id, count, confirm? }` |
| Cancelar | `POST /api/game/withdraw` `{ id }` |
| Lista de itens | `GET /api/market` |
| Livro | `GET /api/market/book?good=…` |
| Minhas ofertas e Histórico | `GET /api/market/mine` |

Filtros, abas e escolhas não enviam nada. Não há análise de uso no projeto.

## Transitions & Animations
Entrada e saída padrão das telas. As linhas não se mexem quando o livro muda. Com menos movimento pedido pelo sistema, nada se mexe.

## Data Requirements
| Dado | Dono | Atualiza | Sem dado |
|---|---|---|---|
| ofertas abertas | tabela `market_offers` | ao abrir o item, a cada 15 s com ele aberto e depois de cada ação | "Ninguém vendendo" |
| contagem por item | `market_offers` | ao abrir a tela e a cada 30 s | sem etiqueta na linha |
| média, última e histórico | tabela `market_log` | junto com o livro | "–" |
| entregas | tabela `market_mail` | em toda conversa do jogo com o servidor | nada |
| ouro e itens | `shared/state.ts` | sincronização do jogo | – |
| preço da Loja | `shared/prices.ts` | fixo | não aparece em elixires e poções |

A resposta não leva e-mail, usuário nem número da conta. O navegador só mostra: toda regra é do servidor.

## Input Method Completeness Checklist
- [x] Teclado: abas › tipo › busca › filtros › lista › raridade › vendas › compras › negócio, com foco visível
- [x] Mouse
- [x] Toque: alvos de 40 px ou mais, sem ação que dependa de passar o mouse

## Accessibility
As ofertas são tabelas de verdade, com cabeçalho lido pelo leitor de tela. Cada botão diz tudo: "Comprar de Morgana, 500 a 12 de ouro cada". Sua oferta tem "Sua" escrito. Fora da média tem seta e número, não só cor. Raridade sempre por escrito. O projeto não tem nível de acessibilidade definido.

## Localization Considerations
Só português. Nome do rei: até 16 letras. Item: até 36 com refino e raridade ("Dedeira do Jardim Perdido +7"); corta com reticências na lista e quebra linha no cabeçalho. Total: até 14 algarismos; `whole` encurta de 10 milhões para cima nas listas, e a dica mostra o número inteiro. No quadro de negócio, nas confirmações e nos avisos de ouro o número sai inteiro.

## Acceptance Criteria
- [ ] Vender 100 a 12: saem 100 itens e 12 de ouro de taxa, e a oferta aparece em Vendas com "Sua".
- [ ] Outra conta compra 40: paga 480, recebe 40 itens e a oferta passa a 60. O vendedor recebe 480 em até 15 s, ou ao voltar.
- [ ] Criar compra de 50 a 15 com venda aberta a 12: fecha na hora por 12 cada, e o comprador não perde a diferença.
- [ ] Duas contas aceitando a mesma oferta ao mesmo tempo: só uma leva, e a outra vê "Essa oferta acabou de sair".
- [ ] Repetir o mesmo pedido não cobra nem entrega duas vezes.
- [ ] Em qualquer sequência de ações, o total de cada item não muda, e o ouro só cai pelas taxas.
- [ ] Cancelar devolve o que sobrou e não devolve a taxa. Depois de 30 dias acontece o mesmo sozinho.
- [ ] Sem herói no nível 20 dá para olhar, e o servidor recusa criar e aceitar.
- [ ] Varinha, essência, chave e baú são recusados pelo servidor.
- [ ] O livro com 100 ofertas de cada lado desenha em menos de 100 ms, e o servidor responde em menos de 50 ms com 10.000 ofertas abertas.
- [ ] Em 1366×768 e 1920×1080 a página não rola e o quadro de negócio está sempre à vista; em 375 px nada passa da largura.
- [ ] Só com o teclado dá para achar um item, criar uma oferta e aceitar outra.

## Open Questions
- Não há mapa de jornada nem `design/accessibility-requirements.md`.
- Atalho "Vender no Mercado" na ficha do Inventário: fica para depois, se o Igor quiser.
- Vagas extras de oferta pelo prédio Depósito, citadas no plano dos prédios: fora desta versão.
