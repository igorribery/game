# Velocidade por herói e cura do tank

Data: 2026-12-28. Estado: **aprovado em 2026-12-28**, com uma correção a confirmar (botas, abaixo). Nada construído.

## Intenção
Hoje o time anda junto e a velocidade quase não aparece. Cada herói passa a andar no
próprio passo: quem é lento chega atrasado, a luta demora e rende menos XP, como no TBH.
A Sacerdote ganha uma cura de um herói só, que reage na hora e cuida primeiro do tank.

## Como é hoje
- Caminhada entre ondas: `3 s × (1 − média da Velocidade do time)`. Ninguém se atrasa.
- Peso da caminhada (medido com Guerreiro, Sacerdote e Mago no Porão): 16 a 16% do tempo
  no andar recorde, 34 a 37% em um andar de farm.
- Guerreiro, Sacerdote, Mago e Mago das Trevas não têm peça com Velocidade.
- Luz Curativa: cura o time inteiro, 1 s de lançamento, recarga 18 s, só abaixo de 70% de vida.
- A cura contínua da Sacerdote vai para o mais ferido, mas só a cada 2 s. Por isso ela
  parece demorar.
- A Sacerdote não tem habilidade de cura de um herói só.

## Velocidade

### Passo de cada vocação
| Vocação | Passo | Caminhada sem peças |
|---|---|---|
| Arqueiro | 1,15 | 2,6 s |
| Guerreiro | 1,00 | 3,0 s |
| Besteiro, Druida, Mago das Trevas | 0,95 | 3,2 s |
| Mago, Sacerdote | 0,90 | 3,3 s |

### Regras
```
caminhada(herói) = 3 s × (1 − Velocidade do herói) ÷ passo
atraso(herói)    = máximo(0, caminhada(herói) − caminhada(herói da frente))
```
- A onda começa quando o **herói da frente** chega. Os outros entram depois do atraso deles:
  antes disso não batem, não lançam e não curam.
- Quem é mais rápido que o da frente não passa dele. Deixar o da frente mais rápido nunca
  atrasa ninguém.
- **Guerreiro contra quem ataca de longe:** anda até o alvo antes de bater, `1 s` no primeiro
  e `0,3 s` em cada um seguinte, vezes `(1 − Velocidade) ÷ passo`. Os de longe do time não andam.
- O atraso não acumula: a cada onda é calculado de novo.
- O teto do atributo continua em 50%.

### Onde ganhar Velocidade
As **botas** de Guerreiro (Grevas), Sacerdote (Sandálias), Mago (Sapatos) e Mago das Trevas
(Garras) passam a dar Velocidade: 30 pontos no melhor item (16,7%). As botas, raízes, colar,
gorro e touca que já dão Velocidade continuam como estão. Peças que o jogador já tem ganham
o atributo.

*Correção:* a versão aprovada dizia "peça do corpo", porque eu não tinha visto que essas
vocações têm botas. A confirmar.

### Economia
Não entra nem sai item, material ou moeda. Essas botas passam a valer mais, então há
mais motivo para fabricar e, depois, comprar de outro jogador no Mercado.

## Cura

### Habilidade nova: Toque de Luz (Sacerdote)
- Cura **um** herói: `6% da vida máxima dele × força da maestria Cura × (1 + atributo Cura)`.
- Sem lançamento, recarga de `5 s` (até 1,6% da vida por segundo com maestria cheia).
- Dispara no mesmo instante em que alguém perde vida, mesmo se ela estiver lançando outra
  magia (não interrompe). Só depois de ela chegar na onda.
- Alvo: o herói da frente, se faltar vida a ele; senão, o mais ferido.
- É a quinta habilidade da Sacerdote; ela continua levando duas. As outras vocações
  continuam com quatro.
- Na tela usa o efeito de cura atual. Precisa de um ícone novo, original.

### Luz Curativa
Continua curando o time todo, mas **sem o 1 s de lançamento**. O gatilho continua em 70%
de vida, para a recarga de 18 s não ser gasta em um arranhão.

### Cura contínua (passiva)
Não muda.

## Ritmo e balanceamento
- Os atrasos e a caminhada até os atiradores deixam a luta mais lenta. O tempo base de 3 s é
  ajustado no simulador para um time **sem** peças de Velocidade subir no mesmo ritmo de hoje.
  Com Velocidade, sobe mais rápido; com time lento, mais devagar.
- Os números do Toque de Luz e do passo são ponto de partida: o simulador de ritmo decide.
  Testar também os extremos: time todo no teto de Velocidade e time com duas curas.
- Os limites dos testes de ritmo não são afrouxados sem falar com o Igor. O teste das
  varinhas já falha por um andar no dia 25.

## Na tela
Cada herói anda no próprio passo, os lentos aparecem chegando depois, e a câmera segue o da
frente sem deixar ninguém sair da tela. As regras mandam a hora em que cada um chega; a tela
só mostra.

## Onde mexe
`shared/`: `balance.ts`, `combat.ts`, `abilities.ts`, `stats.ts`, `catalog.ts`.
`client/src/novo/`: `battle.ts`, `scene.ts`, telas de habilidade e de herói. Testes de luta e
de ritmo. A caçada offline usa a mesma conta, então vale a mesma regra.

## Fora do escopo
Velocidade dos monstros, posição e alcance nas regras além do tempo de chegada, itens novos,
habilidades de cura para outras vocações.

## Caminhos considerados
1. **Cada um no seu passo** (escolhido pelo Igor): faz o lento atrasar de verdade. Muda as
   regras da luta e pede rebalanceamento.
2. **Time no passo do mais lento:** só muda a caminhada. Mais simples, mas ninguém fica para
   trás.

## Decisões minhas, para conferir
- Os passos de cada vocação e o tempo de 1 s até o atirador.
- Velocidade nas botas dessas vocações, e não em uma peça nova.
- Toque de Luz como quinta habilidade, em vez de substituir o Julgamento.
- "Curar no mesmo instante" vale para o Toque de Luz. Ele gasta a recarga até em um
  arranhão, e um golpe forte logo depois pode pegar a cura recarregando.

## Ajuste na construção

- Toque de Luz baixou de 8% para 6%: com 8%, uma Sacerdote sozinha com duas curas chegava ao andar do trio mais fraco (99).
- Base da caminhada continua 3 s. Ritmo simulado, antes e depois: trio no nível 100 em 25,82 e 25,86 dias; mago sozinho em 36,29 e 36,57; trio com varinha em 22,21 e 22,39.
