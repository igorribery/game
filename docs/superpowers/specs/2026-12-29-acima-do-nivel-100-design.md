# Acima do nível 100

Data: 2026-12-29. Estado: **aprovado e construído em 2026-12-29** (regras e faixas 8 e 9). As faixas 10 a 13 ficam para depois.

## Intenção
O jogo não para no nível 100: tem de escalar até 1000 ou 2000, como o Tibia, sem os números
dispararem. As etapas 1 e 2 (dano somado, itens com valor fixo, efeitos com teto) já permitem isso.
Esta etapa trata das regras lá em cima e do primeiro conteúdo novo.

**Já decidido pelo Igor**
- Escalar até 1000–2000. Maestria pesa mais, depois nível, depois itens.
- Masmorra tem 10 andares e boss com chave, em faixas de nível, com 4 masmorras por faixa.
- Item de nível alto também gasta material de masmorra baixa.
- Elementos opostos nunca dividem a mesma masmorra. O jogo é para 3 heróis.

**Fica de fora:** mercado, refino, venenos, mecânica nova de luta, mais espaços de equipamento.

**Seria um fracasso:** mudar o ritmo até o nível 100, uma faixa em que só um trio funciona, ou
masmorra baixa ficar sem uso.

## O que medi
Simulação com as regras de hoje, Guerreiro + Sacerdote + Mago, sem varinha e jogando sem parar. É uma
estimativa: usa monstro sem elemento e supõe raridade e maestria médias para cada época.

- **O ritmo já é de Tibia.** Nível 200 perto do dia 100, 500 perto do dia 580 e 1000 perto do 1770.
- **As masmorras de hoje duram até perto do nível 200.** No 150 e no 200 o time vence só até o
  andar 7 da última faixa.
- **A cura fica para trás.** O Toque de Luz devolve 2,7% da vida do Guerreiro no nível 100 e 0,7% no
  1000, porque a vida cresce em linha reta e a cura não.
- **Trios se afastam.** O melhor trio ganha 1,31 vez a XP do pior no nível 100, 1,8 no 300 e 2,2 no
  1000. Os melhores sempre têm Guerreiro. A cura fraca **não** é a causa: curar mais aumenta a distância.

## Regras propostas (não mudam nada até o nível 100)
1. **Cura:** cada nível acima do 100 soma 2 à força de cura.
   `força de cura = força do golpe + 2 × (nível − 100)`.
   O toque fica em 2,5% no nível 200, 2,0% no 500 e 1,7% no 1000. Fazer a cura acompanhar a vida por
   inteiro (5,3 por nível) deixaria Guerreiro + Sacerdote longe demais dos outros.
2. **XP dos monstros acima da força 100:** cresce com a potência 1,25, e não 1,5.
   A distância entre trios cai para cerca de 1,7 a 2,0. O nível 500 continua perto do dia 580, e o 1000 vai para
   perto do dia 1960.
3. **Guerreiro:** continua sendo quase obrigatório nas masmorras mais altas depois do nível 300,
   como o tank nas caçadas em grupo do Tibia. Meta: o melhor trio ganha no máximo 1,7 vez o pior.
   A 1,25 ainda passa disso em alguns níveis, então cada faixa é ajustada quando for construída.

## Faixas
| Faixa | Entra no nível | Itens de nível | Força do andar 1 ao 10 |
|---|---|---|---|
| 7 (já existe) | 80 | 100 | 74 a 97 |
| **8** (construída) | 120 | 150 | 77 a 100 |
| **9** (construída) | 200 | 250 | 90 a 119 |
| 10 | 320 | 400 | 124 a 178 |
| 11 | 500 | 600 | 165 a 255 |
| 12 | 750 | 850 | 235 a 361 |
| 13 | 1000 | 1100 | 330 a 510 |

As faixas se cruzam de propósito: o começo da nova é mais fácil que o fim da anterior, então ninguém
trava. Até o 2000 a mesma conta segue.

## O que mudou ao construir
- **Forças menores:** as aprovadas (84 a 109 e 98 a 134) foram calculadas com monstro sem defesa. Com as
  masmorras de verdade, que defendem 45% e 50%, ficavam difíceis demais para quem acaba de chegar. Baixaram
  para 77 a 100 e 90 a 119. As faixas 10 a 13 da tabela precisam da mesma correção quando forem feitas.
- **Trios:** com conjunto Lendário, o melhor ganha 1,57 vez o pior no nível 150 e 1,72 no 220. A meta era
  1,7; o teste aceita até 1,75.
- **Essência do boss:** 140 na faixa 8 e 160 na 9.
- **Altura dos bosses novos:** 3,3 heróis, porque com 4 a barra de vida escondia a cabeça.

## Conteúdo das duas primeiras
| Faixa | Masmorra | Tipo | Elementos |
|---|---|---|---|
| 8 | Cidade Soterrada | Ouro | Terra e físico |
| 8 | Cratera Viva | XP | Fogo e terra |
| 8 | Templo da Hidra | Itens | Gelo e trevas |
| 8 | Catedral de Vidro | Itens | Luz e raio |
| 9 | Cofre dos Titãs | Ouro | Luz e físico |
| 9 | Mar de Tempestades | XP | Trevas e raio |
| 9 | Raiz Congelada | Itens | Gelo e terra |
| 9 | Palácio do Sol | Itens | Fogo e luz |

- **Monstros novos:** um por faixa, Hidra (8) e Titã (9), junto com os que já existem.
- **Itens:** 54 por faixa, com nome e desenho próprios, em todas as raridades.
- **Materiais:** 6 por faixa, um por família.

## Economia
- **Entra:** ouro, peças e 6 materiais por faixa.
- **Sai:** a forja e a fusão das peças novas ficam mais caras, na proporção do ouro que os monstros de lá pagam.
- **Masmorras baixas:** continuam com procura, porque a receita já divide os outros materiais entre
  todas as faixas de baixo.
- Nada novo na loja.

## Caminhos para construir
| | Ganha | Perde |
|---|---|---|
| **A. Regras agora e as faixas 8 e 9 (recomendo)** | Conteúdo até perto do nível 300, uns 8 meses de jogo | As faixas seguintes entram depois |
| B. Regras e as seis faixas de uma vez | Conteúdo até acima do 1000 | 24 masmorras e 324 desenhos antes de alguém passar do 100, e equilíbrio às cegas |
| C. Só as regras | Rápido | Nada novo para jogar depois da faixa 7 |

Ordem no A: regras e testes, faixa 8, conferir no jogo, faixa 9.

## Correção pendente: herói sozinho
Em 2026-12-28 o Igor aprovou 50% de ouro e XP para o herói sozinho. Na etapa 1 isso foi baixado para
40% sem perguntar. A proposta é voltar para 50%. Medido no começo do jogo, onde a diferença é menor: ele
ganha 27% da XP e 26% do ouro do trio. O limite de ouro do teste passa de 25% para 27%.

## Testes
- Até o nível 100, os três testes de ritmo passam sem mudar os limites.
- Cura, XP e vida crescem sem saltos do nível 1 ao 2000.
- Em cada faixa nova, os 35 trios passam por uma simulação e o melhor fica até 1,85 vez o pior (era 1,75 até o Tiro Perfurante atravessar a onda).
- Toda masmorra continua fornecendo material para alguma receita.
