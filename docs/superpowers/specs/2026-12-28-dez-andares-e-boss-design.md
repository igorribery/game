# Dez andares por masmorra, chave e boss

Data: 2026-12-28. Estado: **aprovado em 2026-12-28**. Construído.

## Intenção
Passar de andar hoje não tem impacto: os andares não acabam, e cada um muda pouco. Cada
masmorra passa a ter começo, meio e fim: 10 andares que pesam de verdade e um boss muito
difícil, que só abre com a chave que os monstros dali soltam. A inspiração é o TBH, sem copiar.

**Decidido pelo Igor**
- 10 andares por masmorra, com a força subindo mais a cada um.
- Boss muito difícil no final, só com a chave que cai dos monstros daquela masmorra.
- A masmorra acaba no boss. Não há modo difícil: o jogador caça nas 4 masmorras da faixa
  dele até ter nível para a próxima.
- Hoje o boss paga **só essência**.

**Pendente, o Igor vai definir:** os itens do boss. Nada deve ser criado nem sugerido no jogo
até lá.

**Fica de fora:** modo difícil, itens do boss, venda de chaves, e nome e desenho próprios para
cada boss.

**Seria um fracasso:** o ritmo de níveis mudar, o boss cair na primeira tentativa de quem acabou
de vencer o andar 10, ou alguém perder progresso na troca.

## Como é hoje
- Os andares não têm fim. Cada um deixa o monstro 6,5% mais forte.
- O recorde é um só para as 28 masmorras: quem está no 40 já entra no 40 em uma masmorra nova.
- A força depende só do andar. A masmorra muda o elemento, a defesa e o que cai.
- Todo andar termina em um chefe.

## Caminhos pensados
| | Ganha | Perde |
|---|---|---|
| **A. Cada faixa de nível tem a sua força (escolhido)** | O nível da masmorra passa a valer, e o andar 1 de uma faixa alta já é forte | Todo lugar que lê o andar precisa mudar |
| B. Os mesmos andares sem fim, mostrados de 10 em 10 | Quase nada muda no código | É só outro nome para o problema de hoje |
| C. A força acompanha o nível do herói | Toda masmorra é sempre um desafio | Subir de nível deixa de valer |

O A é escolha minha, para o Igor confirmar junto com este desenho.

## Andares
A **força** é a medida que o jogo já usa por dentro, o número do andar antigo:
`vida e ataque = base × 1,065^(força − 1)`. XP e ouro também saem dela, com as fórmulas de hoje.

```
força(masmorra, andar) = início da faixa + passo × (andar − 1)
```

| Nível | Início | Passo | Força no andar 10 | Cada andar | Andar 10 ÷ andar 1 |
|---|---|---|---|---|---|
| 1 | 1 | 1,7 | 16,3 | +11% | 2,6× |
| 8 | 13 | 2,2 | 32,8 | +15% | 3,5× |
| 20 | 32 | 2,2 | 51,8 | +15% | 3,5× |
| 35 | 48 | 2,2 | 67,8 | +15% | 3,5× |
| 50 | 59 | 2,2 | 78,8 | +15% | 3,5× |
| 65 | 67 | 2,2 | 86,8 | +15% | 3,5× |
| 80 | 74 | 2,6 | 97,4 | +18% | 4,4× |

- A primeira faixa sobe mais devagar porque o jogador começa com um herói só. A última sobe
  mais, porque é onde os heróis mais altos vão ficar.
- O andar 1 de uma faixa é mais fraco que o 10 da anterior. Subir de faixa nunca trava, e terminar
  a faixa antiga continua sendo um desafio.
- **Recorde por masmorra.** Toda masmorra nova começa no andar 1, e vencer um andar abre o seguinte.
- **Alas:** andares 1 a 3, 4 a 6 e 7 a 10, com os monstros e elementos de hoje.
- **Capitão:** o chefe de cada andar passa a se chamar capitão, com a mesma vida, ataque e
  pagamento. "Boss" é só o do final.
- No andar 10, o time repete o andar. Cair 3 vezes ainda desce um andar, e a trava continua.
- A masmorra continua abrindo pelo nível do herói mais forte. Matar o boss não é exigido.

## Chave
- Cada masmorra tem a sua. Cai de qualquer monstro dela, em qualquer andar.
- **Meta:** uma a cada 3 horas, para quem caça no limite do time. Partida: `1 em 2.500 × valor do
  monstro`. Quem é forte demais para o lugar mata mais rápido e acha mais.
- Cai menos em andar abaixo do último aberto, com a mesma queda dos materiais:
  `1,06^(força do andar − força do último andar aberto)`.
- As chaves se acumulam e ficam guardadas até o jogador usar.

## Boss
- **Para enfrentar:** ter vencido o capitão do andar 10 e ter uma chave.
- **A chave é gasta ao entrar**, vencendo ou não. Sair no meio também a perde.
- **O time nunca vai sozinho.** É sempre uma ordem do jogador. Se ele fechar o jogo no meio, a luta
  termina com a mesma conta.
- O boss luta só, contra o time de vida cheia. Depois, o time volta ao andar 10.
- **Força:** a do andar 10, com `10×` a vida e `4,2×` o ataque de um monstro comum. Mudou em
  2026-12-30: era `18×` e `5,5×`, e no nível 80 o trio só vencia os bosses da faixa 35.
- **XP e ouro:** os de 150 monstros do andar 10. Eram 300, mas com o boss mais fácil o nível subia
  cedo demais. O trio chega ao nível 100 perto do dia 29.
- **Elemento:** o da última ala, o mesmo dos andares 7 a 10.
- Nas masmorras de XP o ar também pesa no boss, e o time bebe uma dose de elixir.
- Dá para matar de novo, com outra chave.

**Essência por vitória**, da primeira à última faixa: `20, 30, 45, 60, 80, 100, 120`. Para comparar,
o reforço máximo de uma fusão custa 36 em peça Rara e 108 em Lendária.

## Economia
- **Entra:** essência, que hoje só vem de desmontar peças, e chaves.
- **Sai:** a chave, em cada tentativa. A essência é gasta nas fusões.
- Quem é forte pode voltar para matar bosses baixos, mas eles pagam menos essência.

## Medido
Jogador simulado com o motor do jogo: Guerreiro, Mago e Arqueiro, 5 contas, 45 dias, sem varinhas e
sem trocar de heróis. Valores do meio.

| Dia em que chega ao | Hoje | Novo |
|---|---|---|
| Nível 20 | 1,0 | 0,9 |
| Nível 50 | 7,7 | 7,8 |
| Nível 100 | 25,8 | 25,3 |
| Primeira peça Lendária | 1,6 | 0,9 |

| Faixa | Andar que o time vence ao abrir | Nível ao vencer o andar 10 | Nível ao vencer o primeiro boss |
|---|---|---|---|
| 1 | 0 ou 1 | 9 | 11 |
| 8 | 2 a 3 | 16 | 20 |
| 20 | 5 a 6 | 25 | 31 |
| 35 | 5 | 41 | 56 |
| 50 | 4 | 66 | 92 |
| 65 | 3 | 96 | não venceu em 45 dias |
| 80 | 2 | não venceu em 45 dias | não venceu em 45 dias |

- O ritmo de níveis fica igual. A primeira Lendária chega antes, ainda dentro da meta (0,5 a 5 dias).
- Na faixa 1, "0 ou 1" é o herói sozinho no nível 1 contra elementos ruins para ele, com a mesma
  força do andar 1 de hoje.
- Chaves, medidas na construção: com 1 em 2.500 saía uma a cada 1,4 a 2,4 h de masmorra. Ficou
  1 em 3.500: uma a cada 2,3 a 3 h.
- Ritmo completo, com o mesmo jogador simulado antes e depois (11 contas, dias até o marco):

  | | Antes | Depois |
  |---|---|---|
  | Trio, nível 50 | 7,5 | 8,0 |
  | Trio, nível 100 | 25,2 | 26,6 |
  | Mago sozinho, nível 100 | 39,9 | 41,6 |
  | Trio com varinha, nível 100 (meta até 22,4) | 24,0 | 23,4 |
  | Trio com varinha, força no dia 25 (meta 91 a 98) | 88 | 87 |

  As duas metas das varinhas já falhavam antes desta mudança e continuam falhando.
- O jogador simulado passou a buscar o material que mais falta quando sobra ouro e a forja para:
  sem isso ele nunca voltava a uma faixa baixa.
- São poucas contas. A construção repete a medição com os testes de ritmo completos, com varinhas e
  com um herói sozinho, e mede as chaves e a essência, que ainda não foram simuladas.

## Telas
Masmorras: a trilha substitui o campo de digitar o andar.
```
 Acampamento            XP · nível 35
 ●───●───●───◉───○───○───○───○───○───○───[ BOSS ]
 1   2   3   4   5   6   7   8   9   10   chaves: 2
 ala de Fogo │ ala de Raio │ ala das Trevas
                                       [ Entrar ]
```
- Cheio: vencido. Marcado: o escolhido. Vazio: fechado. Clicar em um aberto escolhe o andar.
- O boss mostra o que falta: "Vença o andar 10" ou "Falta a chave".
- A ficha do boss mostra vida, ataque, elemento, essência e o aviso de que a chave é gasta.

Caçada: "Andar 4 de 10 · onda 2 de 5", a mesma trilha menor, e o botão "Enfrentar o boss (1 chave)"
quando der. A chave que cai aparece nos acontecimentos e no baú da ausência.

Perfil: "Recorde: andar X" vira "Bosses vencidos: 3 de 28".

## Contas que já existem
Versão 12 do jogo gravado. Níveis, peças, ouro, maestrias e materiais não mudam.
- Em cada masmorra que o nível já abre, o último andar aberto é o mais alto com força até o recorde
  antigo, no mínimo o 1. Ninguém refaz o que já venceu.
- O time continua na mesma masmorra, no andar de força mais próxima da atual, na onda 1.
- O recorde antigo continua guardado por dentro como a maior força vencida.
- Todos começam sem chaves e com nenhum boss vencido, mesmo quem já passou da força dele.

## Escolhas minhas, para conferir
1. Chave gasta mesmo perdendo.
2. Boss só por ordem do jogador, nunca com o jogo fechado.
3. Uma chave a cada 3 horas.
4. Nome "capitão" para o chefe de cada andar.
5. Boss com o monstro e o elemento da última ala, em tamanho maior, dentro do limite de 4 vezes a
   altura do herói.
6. A quantidade de essência.

## Fica com quem constrói
- Elixir: o grau passa a olhar a força, `grau = força ÷ 10`, arredondado para cima. A tela mostra o
  grau que cada andar pede.
- As ondas calmas, hoje nos andares 1 a 8, valem só na faixa de nível 1.
- As regras ficam em `shared/`. O servidor confere andar aberto, chave e nível: a tela não decide.
- Testes: andar que não passa de 10, recorde por masmorra, chave gasta uma vez só, boss que não começa
  sozinho, mesmo resultado com o jogo aberto ou fechado, e contas da versão 11 sem perda.

## Mapa dos andares (2026-12-28, no lugar da trilha de números)

O Igor não gostou das bolinhas numeradas e pediu um mapinha inspirado no TBH e no Valor Idle.
Ficou um caminho sobre o cenário de cada masmorra: o monstro de cada ala em cima do trecho dele,
visto nos andares vencidos, ferrolho nos fechados, o rosto do herói da frente onde o time está e o
covil do boss no fim. Só o andar escolhido mostra o número. Em tela estreita o caminho faz a volta
em três trechos. Na Caçada o mapa é menor e não tem os monstros.

