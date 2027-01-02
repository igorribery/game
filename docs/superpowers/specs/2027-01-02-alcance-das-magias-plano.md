# Plano: alcance das magias em área (issue 39)

Situação: **aprovado e aplicado em 2027-01-02**, com dois ajustes que o plano não tinha.

## Ajustes feitos ao aplicar
Com os números do plano, três travas de equilíbrio do projeto quebravam: o Mago sozinho perdia o andar 1 no nível 1, o melhor trio do nível 120 rendia 1,64 vez o pior (limite 1,55) e o do nível 150 rendia 1,87 vez (limite 1,75). Por isso:

1. **+10% no dano de quem está junto do alvo** nas magias de grupo, menos no Virote Explosivo. O dano no alvo não mudou.
   Corte Giratório 0,95 → 1,05 · Meteoro 5,4 → 5,94 · Relâmpago 1,2 → 1,32 · Combustão 0,7 → 0,77 (queima 0,85 → 0,94) · Lanças 1 → 1,1 · Espinhos 3,9 → 4,29 · Terremoto 2,2 → 2,42 · Dreno 2 → 2,2 · Praga 1,8 → 1,98 (queima 1,1 → 1,21) · Chuva de Flechas 2,55 → 2,81 · Flecha de Luz 0,5 → 0,55.
2. **Golpe dos monstros no começo**: a força 1 bate com 42% do valor (era 50%) e chega a 100% na força 20, como antes.

Depois dos ajustes: 1,48 no nível 120, 1,69 no 150 e 1,49 no 220.

Ritmo com este plano e o do custo das peças juntos (Guerreiro, Mago e Arqueiro): nível 20 em 0,81 dia, nível 50 em 6,28 dias e nível 100 em 27,85 dias (com varinhas, 26,54).

## Problema
Toda magia em área pega a onda inteira. 72% das ondas misturam quem bate de perto com quem ataca de longe (em média 2,4 de perto e 1,2 de longe), então quase sempre a magia acerta também quem está lá atrás.

## Regra proposta
A onda tem dois grupos: **perto** (Comum, Filhote, Bruto, Chefe, Boss e quem ele chama) e **longe** (Atirador, Conjurador). A magia em área pega só o **grupo do alvo**. Lentidão e atordoamento seguem o mesmo alcance do dano.

Três magias continuam pegando tudo, com **45% menos dano**: uma do Mago, uma do Druida e uma do Mago das Trevas.

| Herói | Magia | Hoje | Proposta | Dano no alvo / outros |
|---|---|---|---|---|
| Guerreiro | Corte Giratório | todos | grupo | igual |
| Mago | Meteoro | todos | grupo | igual |
| Mago | Combustão | todos | grupo | igual |
| Mago | Relâmpago (respingo) | todos | grupo | igual |
| Mago | **Corrente de Raios** | todos | **todos** | 4 / 2,7 → **2,2 / 1,5** |
| Druida | Espinhos de Pedra | todos | grupo | igual |
| Druida | Lanças de Gelo (respingo) | todos | grupo | igual |
| Druida | Terremoto | todos | grupo, com o atordoamento | igual |
| Druida | **Nevasca** | todos | **todos**, com a lentidão | 3,6 / 2,2 → **2 / 1,2** |
| Mago das Trevas | Dreno Sombrio | todos | grupo | igual |
| Mago das Trevas | Praga | todos | grupo | igual |
| Mago das Trevas | **Maldição da Fraqueza** | todos | **todos**, com a fraqueza | 3,4 / 1,8 → **1,9 / 1** |
| Arqueiro | Chuva de Flechas | todos | grupo | igual |
| Arqueiro | Flecha de Luz (respingo) | todos | grupo | igual |
| Besteiro | Virote Explosivo | todos | grupo | igual |

As de um alvo só, as curas e as auras não mudam. Os textos e a animação acompanham o alcance.

## Medido em uma cópia das regras
35 trios, 2 duplas de magias cada, níveis 10, 35, 65 e 100.

| Medida | Hoje | Proposta |
|---|---|---|
| Tempo por andar | 1 | 1,06 a 1,16 |
| Lutas de andar vencidas, de 3.360 | 1.538 | 1.421 (−8%) |
| Trio Guerreiro, Mago e Arqueiro no nível 50 | 6,75 dias | 7,2 dias |
| O mesmo trio no nível 100 | 26,9 dias | 29,2 dias (o limite do desenho é 32,5) |

Ponto de atenção: contra um boss sozinho, as três que pegam tudo também batem 45% menos.

## Alternativa
Dar +25% no dano dos "outros" às magias de grupo: o tempo por andar fica entre 1,05 e 1,13. Não recomendo agora: devolve parte do que a issue quer tirar.
