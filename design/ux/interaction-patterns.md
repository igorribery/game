# Padrões de interação

Criados com os menus compactos (2026-12-26). Antes de inventar um padrão novo, use um destes. A especificação das telas está em `menus-compactos.md`.

## Redesenho sem perder o lugar
- **Onde:** `client/src/novo/dom.ts`, `paintParts(root, moldura, partes)`.
- Cada tela tem uma moldura fixa e partes marcadas com `data-part`. Só a parte que mudou é trocada.
- `data-key` guarda o foco e o texto digitado. `data-scroll` guarda a rolagem; mudar o nome dela começa a lista do alto.
- Se o botão usado sumir ou desligar, o foco vai para o primeiro botão ligado do mesmo quadro, ou para o título da tela.

## Ações por `data-do`
- **Onde:** `onAction` em `dom.ts` e `handle` de cada tela.
- O botão leva `data-do` e os dados dele. A tela nunca muda o jogo: envia a ordem e mostra a resposta do servidor.
- `handle` pode devolver `After`: `focus` diz para onde o teclado segue, e `reveal` diz qual quadro mostrar quando a tela tem uma coluna.

## Espaço de peça
- **Onde:** `client/src/novo/slots.ts`.
- `wornSlot`: lugar do corpo do herói. `stackSlot`: pilha guardada. `stillSlot`: só mostra. `emptySlot`: vazio.
- A cor da moldura é a raridade, e a raridade também está escrita no `aria-label` e no aviso do mouse. Cor nunca é a única pista.
- O nível fica no canto de cima e a quantidade no de baixo. Escolhido tem contorno dourado; o foco do teclado tem um contorno branco por fora.
- Arma de duas mãos ocupa o lugar do escudo ou do orbe com "2 mãos". Esse lugar não é um botão.

## Escolher e ver a ficha
- Um clique escolhe e a ficha aparece ao lado, com as ações. Nada é gasto no primeiro clique.
- Em telas de até 1099 pontos há uma coluna, e a página rola sozinha até a ficha.

## Ficha de item (padrão do jogo, aprovado em 2026-12-30)
- **Onde:** `client/src/novo/supply-sheet.ts` e `item-card.ts`. Vale para toda ficha, painel ou janelinha.
- Cabeçalho: desenho grande, nome e uma etiqueta (`.tag`) dizendo o que é.
- Depois, quadros com título dourado: número em destaque (`.supply-stats`), masmorras com o cenário ao fundo (`.where` + `spotRow`), linhas com desenho, nome e "tem / precisa" (`.uses`, `.cost`).
- **Não entra:** frase pequena cinza, nem informação que a tela já mostra (a quantidade que está no espaço).
- A janelinha do mouse é a versão curta: cabeçalho, números e onde cai ou serve. As listas ficam no painel.

## Avisos e quadros vazios
- **Onde:** `tags` e `emptyState` em `ui.ts`. Vale em todas as telas.
- Regra do jogo vai em etiquetas curtas; quadro sem nada mostra um título grande e uma etiqueta dizendo como encher. Nunca frase miúda cinza.

## Botão (padrão do jogo, "Trilho e pílula", aprovado em 2026-12-30)
- **Onde:** `button`, `toggle`, `picker` e `stepper` em `client/src/novo/ui.ts`; cores e medidas em `.btn` e `.rail`, em `novo.css`. Nenhuma tela escreve `class="btn"` à mão: `tests/client/button.test.ts` confere.
- **Tipos:** `main`, a ação principal do quadro, é a única dourada. `danger` é sair ou perder algo. Sem tipo, o botão comum.
- **Alturas:** `big` 48 (ação principal da tela), normal 40, `small` 34 (dentro de listas). Em telas baixas ou de até 1500 pontos: 44, 36 e 32. No celular: 50, 42 e 40.
- **Escolhas:** `toggle` usa `aria-pressed`, e a escolhida fica clara, nunca dourada. Várias opções em que uma vale (abas, filtros, níveis) vão dentro de um `.rail`.
- **Cor de raridade ou elemento:** losango ou desenho ao lado do nome, nunca só a cor.
- **Desligado:** continua legível, sem transparência. O motivo aparece ao lado, na dica ou no próprio botão.

## Diálogos
- **Onde:** `openDialog` e `confirmed` em `ui.ts`, `askSwap` em `swap.ts`.
- `Esc` sempre cancela. Ao fechar, o foco volta para quem abriu.
- Pedem confirmação: vender, desmontar ou fundir de Lendário para cima ou refinada, vender Coração Elemental, e a compra que gasta mais da metade do ouro.

## Navegação
- **Onde:** `goTo` em `nav.ts`. Um prédio abre outro sem importar o arquivo principal.
- Abrir uma tela leva o foco ao título dela. `Esc` sem diálogo aberto volta à vila.
- `data-confirm` em um campo: `Enter` aperta o botão indicado.

## Tamanhos
- A partir de 1100 pontos de largura a página não rola; só as listas rolam por dentro.
- Texto nunca menor que 12 pontos. Alvo de clique de pelo menos 24 pontos no computador e 40 no celular.

## Trocar de lugar

Cartões em fila (ordem dos heróis na Caçada): arrastar um sobre o outro troca os dois; botões ◀ ▶ fazem o mesmo para teclado e toque. Quando há intervalo entre trocas, os botões ficam desligados e o cartão diz quanto falta.

## Linha de classificação
- **Onde:** `line` em `client/src/novo/ranking.ts` e `.ranks` em `novo.css`.
- Lugar, retrato, nome do rei ou da rainha com a vocação embaixo, barra até o próximo nível e nível. É só para ler: não é um botão.
- A linha do jogador tem fundo dourado e a etiqueta "Você". Os três primeiros têm cor de medalha, sempre com o número.
- Fora das linhas mostradas, a dele aparece no fim, separada por um tracejado.

## Linha de item
- **Onde:** `goodsList` em `client/src/novo/market-goods.ts` e `.goods` em `novo.css`. Para escolher entre muitos itens, mesmo os que o jogador não tem; para o que está guardado, use o espaço de peça.
- Desenho, nome, nível embaixo (só em peças) e, quando há, a etiqueta com a contagem. É um `toggle`: a escolhida fica clara.
- Uma peça tem uma linha só: a raridade e o refino se escolhem no quadro ao lado.
- No máximo 100 linhas de cada vez, com a etiqueta "Mostrando 100 de 486". Escolher leva o foco do teclado ao nome do item, no quadro ao lado.

## Tabela de ofertas
- **Onde:** `offersTable` em `client/src/novo/market-book.ts` e `.offers-table` em `novo.css`. Tabela de verdade, com o título da lista no cabeçalho da primeira coluna, que fica preso no alto.
- Só o botão da linha é clicável, e ele escolhe: nada é gasto até o botão principal do quadro de negócio. O nome dele para o leitor de tela diz tudo: "Comprar de Morgana, 500 a 12 de ouro cada".
- A linha do jogador tem fundo dourado e a etiqueta "Sua", sem botão. Preço longe da média tem seta e número, nunca só cor.
- Lista vazia diz "Ninguém vendendo" no lugar das linhas, e o cabeçalho continua.
- Abaixo de 700 pontos a coluna Total some: ela aparece ao escolher a oferta.
