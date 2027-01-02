# Maestrias no estilo Tibia: desenho

Data: 26/12/2026. Situação: **construído e testado, publicado em 27/12/2026**. O Igor pediu as regras; os números são meus, tirados da simulação. Onde discordar de `2026-12-26-varinhas-e-skills-design.md`, vale este.

> **02/01/2027:** a varinha passou a 2 segundos, 20 pontos e 4 de ouro por carga. Vale `2027-01-02-varinhas-de-8-horas-plano.md`.

## 0. Mudança de 28/12/2026 (vale sobre os números abaixo)

O Igor pediu que quem gasta ouro fique bem à frente de quem treina de graça, sem subir rápido demais.

- **Custo:** `50 × 1,1^(maestria − 10)` até o 40; do 40 ao 100, `50 × 1,1^30 × 1,15^(maestria − 40)`; do 100 em diante, `50 × 1,1^30 × 1,15^60 × 1,06^(maestria − 100)` (os 6% entraram em 02/01/2027, para a maestria 140 levar 2 anos de varinha, e não 22).
- **Carga de varinha:** 30 pontos (eram 10), dura 6 segundos (eram 2) e custa 6 de ouro (era 4). O Escudo Elemental segue cinco vezes mais caro: 30.
- Os tamanhos passam a custar 3.000, 10.800 e 86.400 (escudo: 15.000, 54.000 e 432.000).
- Ninguém perde maestria que já tinha.

Uma maestria em foco (vocação de duas), saindo do 10, treinando sem parar:

| Até | Sem varinha | Com varinha | Ouro |
|---|---|---|---|
| 60 | 2 dias | 5 h | 17,5 mil |
| 70 | 7,7 dias | 19 h | 70 mil |
| 80 | 31 dias | 3,2 dias | 280 mil |

No nível 20 do herói (cálculo, sem foco, 5 varinhas comuns): só grátis 37, metade do ouro em varinhas 50, todo o ouro 55.

Ritmo simulado do trio: sem varinha, nível 50 em 8,3 dias e 100 em 31 dias; gastando só as sobras em varinhas, 7,9 e 29,6 dias.

## 1. O que o Igor pediu

- Igual ao Tibia: quanto mais maestria, mais dano. Rápido até o 40, e cada vez mais devagar.
- Treinar todas as maestrias ao mesmo tempo. Com foco, o treino vai só para uma.
- O Besteiro ganha Penetração, e o Mago das Trevas ganha Roubo de Vida.
- Uma arma de treino para cada maestria, no feitio da arma da vocação. No Guerreiro, a normal sobe Ataque e Defesa, e a Defesa Elemental tem a sua, bem mais cara.
- Simular a subida com varinha, para não ficar rápida demais.

## 2. Treino

Cada maestria vale **17,5 pontos por minuto**, em todas as vocações.

- **Todas juntas:** cada uma recebe os seus 17,5.
- **Com foco:** uma só recebe os pontos de todas, 35 por minuto (52,5 no Guerreiro, que tem três). As outras param.
- **Com varinha em uso** (02/01/2027, pedido do Igor): só a maestria da varinha sobe, com os pontos dela e o treino normal inteiro. As outras param até ela acabar ou ser guardada. A Espada de Treino sobe Ataque e Defesa, que dividem o treino normal. Na masmorra a varinha não é usada, e vale o foco.

Antes, o foco do Guerreiro valia só para um lado do treino, e o ataque dele subia no dobro do ritmo das outras vocações. Agora a regra é uma só.

`custo do nível = 50 × 1,1^(nível − 10)`: cada nível custa 10% a mais que o anterior, a curva das armas no Tibia.

## 3. Quanto a maestria vale

`dano base = 27 + nível + maestria² ÷ 16`. A conta não mudou. No nível 100:

| Maestria | 10 | 40 | 60 | 80 | 100 | 120 |
|---|---|---|---|---|---|---|
| Dano base | 133 | 227 | 352 | 527 | 752 | 1.027 |

**Penetração (Besteiro):** `parte ignorada = 50% × P ÷ (P + 60)`. Vale contra a defesa, que todo monstro tem (10% a 40%), e contra a resistência ao físico. Contra a defesa, soma com as peças até o teto de 60%.

**Roubo de Vida (Mago das Trevas):** `vida por segundo ao mais ferido = 1,5% × R ÷ (R + 60)`. Era 0,8% fixo. Também aumenta a cura do Dreno Sombrio. Não muda o dano.

| Maestria | 10 | 40 | 60 | 80 | 100 | 120 |
|---|---|---|---|---|---|---|
| Penetração ignora | 7% | 20% | 25% | 29% | 31% | 33% |
| Roubo de Vida por segundo | 0,2% | 0,6% | 0,75% | 0,86% | 0,94% | 1% |

Com o treino dividido, as três vocações que tinham o ataque inteiro perderiam dano. Multiplicador de dano: Guerreiro 0,96 → 1,05; Mago das Trevas 1,03 → 1,12; Besteiro 1,20 → 1,18, porque a Penetração já devolve o que falta.

## 4. Armas de treino

São 14, em 3 tamanhos: Simples (500 cargas), Durável (1.800) e Grande (14.400). Cada carga dura 2 segundos de treino.

| Vocação | Armas |
|---|---|
| Guerreiro | Espada de Treino (Ataque **e** Defesa), Escudo Elemental (Defesa Elemental) |
| Sacerdote | Cetro de Cura, Cetro de Bênção |
| Mago | Cajado de Fogo, Cajado de Raio |
| Druida | Galho de Gelo, Galho de Terra |
| Mago das Trevas | Cajado de Escuridão, Cajado de Roubo de Vida |
| Arqueiro | Arco de Treino, Arco de Luz |
| Besteiro | Besta de Treino, Besta de Penetração |

- **Preço:** 4 de ouro por carga (2.000, 7.200 e 57.600). O Escudo Elemental custa **20 por carga**, cinco vezes mais (10.000, 36.000 e 288.000): a Defesa Elemental é rara, e só o Guerreiro a treina.
- **Espada de Treino:** Ataque e Defesa recebem os 10 pontos inteiros cada um.
- Cada carga dá **10 pontos**: 300 por minuto, somados ao treino normal.
- O herói usa uma por vez. Trocar não perde as cargas da que ficou aberta.
- **Simulação do Escudo Elemental (dia 25):** Guerreiro só com a espada: 100, 100 e 75. Comprando também o escudo: 93, 93 e 78. O trio chega ao nível 100 no mesmo tempo nos dois casos (21,0 e 21,4 dias): o escudo é um luxo para quem enfrenta elementos, não uma obrigação.

**Meta do Igor:** sem comprar nada, 75 no dia 25; comprando uma varinha por dia, de 100 a 105. Ele sugeriu 20% a mais sobre os 5 pontos que eu tinha proposto, mas isso não garante a meta. Uma maestria em foco, no dia 25:

| Pontos por carga | Trio, com o ouro que ele ganha | Uma Duradoura por dia |
|---|---|---|
| 5 | 94 | 98 |
| 6 (+20%) | 95 a 96 | 100 |
| 8 | 97 a 99 | 102 |
| **10** | **99 a 100** | **104** |

Treino sem parar, saindo do 10, com a maestria em foco (vocação de duas maestrias):

| Até | Sem varinha | Com varinha | Ouro |
|---|---|---|---|
| 40 | 3,9 h | 25 min | 3 mil |
| 60 | 28 h | 2,9 h | 21 mil |
| 70 | 3 dias | 7,5 h | 54 mil |
| 80 | 7,8 dias | 20 h | 141 mil |
| 90 | 20 dias | 2,1 dias | 367 mil |
| 100 | 53 dias | 5,5 dias | 951 mil |
| 110 | 137 dias | 14 dias | 2,5 milhões |

## 4b. Maestria na masmorra (31/12/2026)

Pedido do Igor, igual ao Tibia: quem caça também sobe maestria, a **70% do treino normal** (`HUNT_TRAINING`), com o foco e o bônus do Centro de Treinamento. A arma de treino não gasta cargas na masmorra. Quem caça não aparece na aba Treino. As tabelas da parte 5 são de antes disso.

## 5. Jogador simulado

Trio de Guerreiro, Mago e Arqueiro, 14 horas de masmorra e 10 de treino por dia. Compra até 14.400 cargas por dia para cada herói, com o ouro que sobra. Maestrias do Mago:

| Dia | Sem varinha, as duas | Com varinha, as duas | Com varinha, foco em uma |
|---|---|---|---|
| 7 | 62 | 73 | 80 |
| 14 | 69 | 85 | 91 |
| 25 | 75 | 93 a 94 | 99 |
| 45 | 81 | 101 | 107 |

O trio que divide as varinhas chega ao nível 100 em 21,1 dias, contra 24,4 a 25 de quem não compra: uns 14% antes. No dia 25 está no andar 94, de 7 a 9 acima. Focar tudo no ataque rende mais maestria e menos progresso (andar 85), porque o Guerreiro fica com a defesa no nível 10.

As varinhas tiram do jogo perto de metade do ouro que o trio ganha (2,4 de 5,1 milhões até o dia 25).

## 6. Equilíbrio

- Trios com cada vocação: de 96% a 104% da média de XP, em todas as builds e fases medidas.
- Sozinho, na melhor build: até 90% da XP de um trio (Mago, no começo do jogo). Nenhum passa.
- Besteiro: do nível 50 em diante, deixar de 10% a 20% do treino na Penetração rende de 4% a 15% mais que focar só na Besta. No começo do jogo, focar na Besta ainda é melhor.

## 7. Save

Versão 10. Níveis, pontos, ouro e cargas não mudam. Penetração e Roubo de Vida chegam no nível da maestria que o herói já tinha, para ninguém ficar mais fraco. O foco do Guerreiro volta para "todas juntas", porque o foco antigo não parava o outro lado. A varinha antiga vira a arma da maestria em que estava em uso, ou em foco; a do Guerreiro vira sempre a Espada de Treino.
