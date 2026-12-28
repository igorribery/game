# Defesas dos monstros e ganho por tamanho do time

Data: 28/12/2026. Pedido pelo Igor. Onde discordar dos desenhos anteriores, vale este.

## Regras
- Cada monstro é imune (0%) ao próprio elemento e tem uma só fraqueza principal. O físico não tem imunidade: Guerreiro e Besteiro não têm outro golpe.
- O resto varia de 5 em 5, de 85% a 120%. Só **Luz contra Trevas** chega a **125%**, e é sempre 125%.
- `dano que entra = base do elemento + ajuste da espécie`, preso entre 85% e 120%. As duas tabelas ficam em `shared/defenses.ts`.
- Quem acompanha a ala na onda usa as defesas do monstro da ala.
- Cada masmorra tem um tema de dois elementos. Opostos nunca dividem a mesma: luz e trevas, fogo e gelo, raio e terra.
- A última ala sempre ataca em área, ou o boss dela seria fácil.
- Cada faixa de nível continua com os sete elementos.

## Solo e dupla
O jogo é para 3 heróis. Ouro e XP dos monstros são multiplicados pelas vagas vazias:

`parte = 100% (nenhuma), 75% (uma), 50% (duas)`

O 2º e o 3º herói podem ser chamados desde o nível 1 (pedido do Igor, 28/12/2026; antes eram os níveis 8 e 20), então toda vaga vazia pesa, inclusive na conta nova até os heróis serem chamados. Do 4º em diante continua nos níveis 35, 50, 65 e 80. Materiais, chaves e essência não mudam.

Com o trio desde o começo, o nível 8 caiu de cerca de 1 hora para 43 minutos, e a primeira peça rara sai em cerca de 1 hora.

O ritmo do solo não é meta de balanceamento. Os testes só cobram que ele fique longe do trio.

## Medido
Dias até o nível, mediana de 11 contas simuladas:

| | Nível 50 | Nível 100 |
|---|---|---|
| Trio, antes | 8,0 | 26,6 |
| Trio | 8,1 | 28,2 |
| Trio com varinha, antes | 7,0 | 23,4 |
| Trio com varinha | 7,3 | 25,9 |
| Mago sozinho | 24,0 | não chega em 25 dias |

## Quanto entra de cada golpe, em %

| Masmorra | Monstro | Físico | Fogo | Gelo | Raio | Terra | Luz | Trevas |
|---|---|---|---|---|---|---|---|---|
| Raízes | Verme de Terra | 95 | 110 | 100 | 115 | 0 | 95 | 90 |
| Raízes | Verme | 90 | 110 | 100 | 115 | 90 | 95 | 105 |
| Raízes | Besouro de Terra | 90 | 110 | 100 | 115 | 0 | 95 | 90 |
| Toca | Besouro de Raio | 90 | 100 | 95 | 0 | 120 | 95 | 105 |
| Toca | Besouro de Luz | 90 | 95 | 110 | 95 | 100 | 0 | 120 |
| Toca | Verme de Raio | 95 | 100 | 95 | 0 | 115 | 95 | 105 |
| Porão | Rato | 95 | 110 | 95 | 115 | 90 | 95 | 105 |
| Porão | Besouro | 85 | 110 | 100 | 115 | 95 | 95 | 105 |
| Porão | Rato de Fogo | 100 | 0 | 120 | 95 | 85 | 95 | 105 |
| Cripta Rasa | Esqueleto das Trevas | 90 | 105 | 85 | 100 | 90 | 125 | 0 |
| Cripta Rasa | Rato de Gelo | 105 | 120 | 0 | 105 | 90 | 95 | 90 |
| Cripta Rasa | Esqueleto das Trevas | 90 | 105 | 85 | 100 | 90 | 125 | 0 |
| Esgoto | Rato das Trevas | 100 | 110 | 90 | 100 | 85 | 125 | 0 |
| Esgoto | Verme das Trevas | 95 | 110 | 95 | 100 | 85 | 125 | 0 |
| Esgoto | Besouro de Terra | 90 | 110 | 100 | 115 | 0 | 95 | 90 |
| Ninho de Brasas | Besouro de Fogo | 90 | 0 | 120 | 95 | 90 | 95 | 105 |
| Ninho de Brasas | Rato de Fogo | 100 | 0 | 120 | 95 | 85 | 95 | 105 |
| Ninho de Brasas | Verme de Terra | 95 | 110 | 100 | 115 | 0 | 95 | 90 |
| Geleira Menor | Verme de Gelo | 100 | 120 | 0 | 105 | 90 | 95 | 90 |
| Geleira Menor | Esqueleto de Gelo | 95 | 120 | 0 | 105 | 95 | 100 | 85 |
| Geleira Menor | Rato de Raio | 100 | 100 | 90 | 0 | 115 | 95 | 105 |
| Ossário | Esqueleto | 85 | 105 | 90 | 115 | 95 | 100 | 100 |
| Ossário | Rato | 95 | 110 | 95 | 115 | 90 | 95 | 105 |
| Ossário | Esqueleto de Luz | 90 | 90 | 100 | 95 | 100 | 0 | 115 |
| Mina Abandonada | Troll de Raio | 100 | 100 | 85 | 0 | 120 | 95 | 105 |
| Mina Abandonada | Esqueleto de Fogo | 90 | 0 | 115 | 95 | 90 | 100 | 100 |
| Mina Abandonada | Troll de Raio | 100 | 100 | 85 | 0 | 120 | 95 | 105 |
| Pântano | Troll das Trevas | 100 | 110 | 85 | 100 | 90 | 125 | 0 |
| Pântano | Verme de Terra | 95 | 110 | 100 | 115 | 0 | 95 | 90 |
| Pântano | Besouro de Terra | 90 | 110 | 100 | 115 | 0 | 95 | 90 |
| Caverna | Troll | 95 | 110 | 90 | 115 | 95 | 95 | 105 |
| Caverna | Rato | 95 | 110 | 95 | 115 | 90 | 95 | 105 |
| Caverna | Troll de Gelo | 105 | 120 | 0 | 105 | 95 | 95 | 90 |
| Capela Caída | Esqueleto de Luz | 90 | 90 | 100 | 95 | 100 | 0 | 115 |
| Capela Caída | Orc | 90 | 105 | 95 | 120 | 90 | 100 | 105 |
| Capela Caída | Esqueleto de Luz | 90 | 90 | 100 | 95 | 100 | 0 | 115 |
| Pedreira | Ciclope de Terra | 90 | 105 | 95 | 120 | 0 | 95 | 95 |
| Pedreira | Troll de Terra | 100 | 110 | 90 | 115 | 0 | 95 | 90 |
| Pedreira | Orc de Luz | 95 | 90 | 105 | 100 | 95 | 0 | 120 |
| Acampamento | Orc de Fogo | 95 | 0 | 120 | 100 | 85 | 100 | 105 |
| Acampamento | Troll de Raio | 100 | 100 | 85 | 0 | 120 | 95 | 105 |
| Acampamento | Orc de Fogo | 95 | 0 | 120 | 100 | 85 | 100 | 105 |
| Passo Gelado | Orc de Gelo | 100 | 120 | 0 | 110 | 90 | 100 | 90 |
| Passo Gelado | Troll de Gelo | 105 | 120 | 0 | 105 | 95 | 95 | 90 |
| Passo Gelado | Ciclope | 85 | 105 | 95 | 120 | 90 | 95 | 110 |
| Catacumbas | Esqueleto das Trevas | 90 | 105 | 85 | 100 | 90 | 125 | 0 |
| Catacumbas | Orc das Trevas | 95 | 105 | 90 | 105 | 85 | 125 | 0 |
| Catacumbas | Esqueleto de Fogo | 90 | 0 | 115 | 95 | 90 | 100 | 100 |
| Labirinto | Minotauro de Terra | 90 | 105 | 100 | 115 | 0 | 90 | 90 |
| Labirinto | Minotauro de Luz | 90 | 90 | 110 | 95 | 105 | 0 | 120 |
| Labirinto | Ciclope de Terra | 90 | 105 | 95 | 120 | 0 | 95 | 95 |
| Forja Perdida | Minotauro de Fogo | 90 | 0 | 120 | 95 | 95 | 90 | 105 |
| Forja Perdida | Ciclope de Fogo | 90 | 0 | 120 | 100 | 85 | 95 | 110 |
| Forja Perdida | Orc de Terra | 95 | 105 | 95 | 120 | 0 | 100 | 90 |
| Arena | Minotauro | 85 | 105 | 100 | 115 | 100 | 90 | 105 |
| Arena | Orc das Trevas | 95 | 105 | 90 | 105 | 85 | 125 | 0 |
| Arena | Minotauro | 85 | 105 | 100 | 115 | 100 | 90 | 105 |
| Torre da Tempestade | Ciclope de Raio | 90 | 95 | 90 | 0 | 115 | 95 | 110 |
| Torre da Tempestade | Minotauro de Raio | 90 | 95 | 95 | 0 | 120 | 90 | 105 |
| Torre da Tempestade | Ciclope de Gelo | 95 | 120 | 0 | 110 | 90 | 95 | 95 |
| Tesouro Afundado | Ciclope de Gelo | 95 | 120 | 0 | 110 | 90 | 95 | 95 |
| Tesouro Afundado | Minotauro das Trevas | 90 | 105 | 95 | 100 | 95 | 125 | 0 |
| Tesouro Afundado | Dragão de Gelo | 95 | 115 | 0 | 105 | 90 | 95 | 90 |
| Ravina Ardente | Dragão de Fogo | 90 | 0 | 120 | 95 | 85 | 95 | 105 |
| Ravina Ardente | Minotauro de Raio | 90 | 95 | 95 | 0 | 120 | 90 | 105 |
| Ravina Ardente | Ciclope de Fogo | 90 | 0 | 120 | 100 | 85 | 95 | 110 |
| Covil | Dragão de Fogo | 90 | 0 | 120 | 95 | 85 | 95 | 105 |
| Covil | Dragão de Terra | 90 | 100 | 100 | 115 | 0 | 95 | 90 |
| Covil | Minotauro de Fogo | 90 | 0 | 120 | 95 | 95 | 90 | 105 |
| Santuário Profanado | Dragão de Luz | 90 | 85 | 110 | 95 | 95 | 0 | 120 |
| Santuário Profanado | Demônio de Luz | 95 | 85 | 110 | 95 | 100 | 0 | 115 |
| Santuário Profanado | Ciclope | 85 | 105 | 95 | 120 | 90 | 95 | 110 |
| Cofre do Rei Morto | Demônio de Raio | 95 | 85 | 95 | 0 | 120 | 100 | 100 |
| Cofre do Rei Morto | Dragão | 85 | 100 | 100 | 115 | 90 | 95 | 105 |
| Cofre do Rei Morto | Demônio de Raio | 95 | 85 | 95 | 0 | 120 | 100 | 100 |
| Abismo | Demônio de Fogo | 95 | 0 | 120 | 95 | 90 | 100 | 100 |
| Abismo | Demônio das Trevas | 95 | 95 | 95 | 100 | 90 | 125 | 0 |
| Abismo | Dragão de Fogo | 90 | 0 | 120 | 95 | 85 | 95 | 105 |
| Pico Eterno | Dragão de Gelo | 95 | 115 | 0 | 105 | 90 | 95 | 90 |
| Pico Eterno | Dragão de Luz | 90 | 85 | 110 | 95 | 95 | 0 | 120 |
| Pico Eterno | Demônio de Gelo | 100 | 110 | 0 | 105 | 95 | 100 | 85 |
| Trono Partido | Demônio de Terra | 95 | 95 | 100 | 115 | 0 | 100 | 85 |
| Trono Partido | Dragão das Trevas | 90 | 100 | 95 | 100 | 85 | 125 | 0 |
| Trono Partido | Demônio de Terra | 95 | 95 | 100 | 115 | 0 | 100 | 85 |
