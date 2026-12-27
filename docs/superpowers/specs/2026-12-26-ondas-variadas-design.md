# Ondas variadas

Pedido do Igor em 26/12/2026: "tenham variações nas ondas, é sempre 5 por andar e 3 bixos [...] no mínimo 3 mas mudando, bixo que ataca de longe também, skills em áreas". Os números foram escolhidos por medição, sem mudar o ritmo do jogo.

## 1. O que muda

- Cada andar tem de **4 a 6 ondas**, e cada onda de **3 a 7 monstros**. O chefe continua sozinho no fim.
- As ondas de um andar são sempre as mesmas, para o jogador poder se preparar, e aparecem na página Masmorras. Nenhuma se repete no mesmo andar, e cada masmorra tem as suas.
- Todo andar tem ao menos uma onda com atirador. Onde o elemento ataca em área, ao menos uma com conjurador.
- Os companheiros mudam conforme a ala: na dos orcs, por exemplo, vêm besouros, esqueletos atiradores, ciclopes brutos e demônios conjuradores, todos no elemento da ala.

## 2. Funções dos monstros

Em relação ao monstro comum do andar:

| Função | Vida | Ataque | Vale | O que faz |
|---|---|---|---|---|
| Comum | ×1 | ×1 | 1 | Bate em quem está na frente |
| Filhote | ×0,5 | ×0,5 | 0,5 | Fraco sozinho, mas vem em bando |
| Bruto | ×2,2 | ×1,4 | 1,5 | Aguenta mais e bate mais forte na frente |
| Atirador | ×0,8 | ×1 | 1 | Fica atrás e atira nos heróis da retaguarda |
| Conjurador | ×1 | ×1 | 1 | Enquanto vive, a onda ataca o time inteiro em área |
| Chefe | ×6 | ×4 | 6 | Sozinho no fim; também ataca em área |

## 3. Fórmulas

- **Pagamento:** `XP, ouro e chance de material da onda = valor do monstro comum × soma do que cada um vale`. As ondas de um andar somam de 14 a 16; antes eram sempre 15. Na média, o andar paga o mesmo.
- **Tiro**, a cada 2 s: `ataque do atirador × 0,65` em um herói de trás, revezando. Sem ninguém atrás, `× 1,2` em quem estiver sozinho.
- **Área**, a cada 3 ataques e só com conjurador vivo: `ataque da onda × 3 × força da área da ala × 1,9`. O chefe não usa o 1,9.
- **Andares 1 a 8:** grupos menores, sem brutos e com um atirador por onda, no máximo.

Consequência para a estratégia: matar o conjurador primeiro acaba com a área, e o Guerreiro não protege os de trás dos tiros. Vida e armadura deles vêm dos itens.

## 4. Economia

Não entra nem sai nada novo: muda só a distribuição dentro do andar.

## 5. Desenho

Os 10 monstros foram animados de lado (`prototipo/tools/fantoche`), com cor para cada elemento, versão dourada e versão de chefe. Filhotes aparecem com 78% do tamanho e brutos com 118%.

## 6. Ritmo medido

Mediana de 11 simulações, em dias: o trio chega ao nível 50 em 7,0 e ao 100 em 23,4 (desenho: 7 e 25). O mago sozinho leva 8,8 e 31,6.
