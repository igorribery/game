# Varinhas de treino e skills: desenho da parte 4

Data: 26/12/2026. Situação: **aprovado pelo Igor e construído** (segunda versão; a primeira dava defesa a todas as classes). Os números medidos no jogo pronto estão na parte 13. Onde discordar dos desenhos anteriores, vale este. Treino, varinhas por classe e pontos por carga mudaram depois: vale `2026-12-26-maestrias-design.md`.

## 1. O que é e por quê

A skill passa a ser a maior fonte de dano e uma das maiores de defesa. A varinha de treino gasta ouro para a skill subir mais rápido, no estilo das armas de exercício do Tibia.

**Decidido pelo Igor**
- A varinha só se compra na loja do jogo, por ouro. No futuro também virá, raramente, de chefes e quests.
- A skill é determinante para o dano, a defesa e a defesa elemental.
- Usar a varinha leva tempo.
- Cada classe tem a sua função. O tank aguenta; magos, sacerdote e DPS são frágeis, e a defesa deles vem dos itens.
- Ela tem que mexer com a economia.

**Proposta minha, aprovada por ele:** todos os números, a skill nova Resistência só para o Guerreiro, uma varinha por classe e os três tamanhos.

**Fora desta parte:** varinhas de chefes e quests, mercado e refino.

## 2. Caminhos considerados

| Caminho | Resultado |
|---|---|
| **Varinha por classe, com cargas** | Minha escolha. Você escolhe qual skill do herói ela treina. Respeita a regra de um item servir a uma classe só |
| Varinha por skill, igual ao Tibia | Descartado: seriam 12 varinhas em 3 tamanhos. Com uma por classe, são 7, e você muda de skill sem comprar outra |
| Poção que sobe a skill na hora | Descartado: você pediu que levasse tempo |

## 3. As varinhas

| Tamanho | Cargas | Duração | Pontos de skill | Preço |
|---|---|---|---|---|
| Simples | 500 | 17 min | 5.000 | 2.000 de ouro |
| Durável | 1.800 | 1 h | 18.000 | 7.200 de ouro |
| Duradoura | 14.400 | 8 h | 144.000 | 57.600 de ouro |

- Cada carga leva **2 segundos** e dá **10 pontos** de skill. O preço por carga é igual nos três tamanhos: quem tem mais ouro não paga menos.
- Ela soma com o treino normal: 35 + 300 = **335 pontos por minuto**, 9,6 vezes mais rápido.
- Só funciona com o herói **na vila**, treinando. Vale também para quem está fora do time.
- Se o herói sai para a masmorra, as cargas que sobraram ficam guardadas.
- Quando acaba, ele abre a menor varinha guardada da classe dele. Se não houver, segue no treino normal.
- Funciona com o jogo fechado, dentro do limite de 12 horas.
- O jogo não compra varinha de volta.

**Quanto custa subir uma skill em foco**

| Skill | Treino normal | Com varinha | Ouro |
|---|---|---|---|
| 10 → 30 | 1,4 h | 9 min | 1.000 |
| 60 → 70 | 45 h | 4,7 h | 33.500 |
| 80 → 90 | 12,5 dias | 31 h | 225.000 |

O custo de cada nível de skill não muda: `50 × 1,1^(skill − 10)`.

## 4. A skill no dano

- **Hoje:** `dano base = nível × 2 + skill × 3`
- **Novo:** `dano base = 27 + nível + skill² ÷ 16`

O resto da conta (arma, crítico, fraqueza, penetração) fica igual.

| | Parte do dano que vem da skill, hoje | No novo |
|---|---|---|
| Nível 50, skill 62 | 65% | 76% |
| Nível 100, skill 76 | 53% | 74% |

Hoje a skill perde importância conforme o herói sobe. No novo, ela continua mandando. Exemplo no nível 50: subir a skill de 62 para 72 aumenta o dano em **26%**.

Testei antes uma versão mais fraca, `nível + skill × 4`, e nela a varinha não compensava: quem comprava chegava ao nível 100 depois de quem não comprava.

## 5. A skill na defesa

**Só o Guerreiro treina defesa.** As outras seis classes não têm skill de defesa: toda a defesa própria delas vem do elmo e da armadura.

| Função | Quem | O que a skill dá | De onde vem a defesa |
|---|---|---|---|
| **Tank** | Guerreiro | Dano, Defesa e Resistência | Skill e item |
| **Suporte** | Sacerdote | Cura e Bênção | Item |
| **Dano** | Mago, Druida, Mago das Trevas, Arqueiro, Besteiro | Só dano | Item |

- **Defesa** (já existe): reduz golpes físicos.
- **Resistência** (nova): reduz golpes dos seis elementos. A Defesa deixa de valer metade contra eles.

`golpe recebido = ataque × protetor × (1 − armadura ou resistência do item) ÷ (1 + skill² ÷ 7.000)`

Nas outras classes a última divisão não existe.

| Skill do Guerreiro | 10 | 40 | 60 | 80 | 100 |
|---|---|---|---|---|---|
| Redução | 1% | 19% | 34% | 48% | 59% |

- A redução cresce sempre, mas nunca chega a 100%.
- Ela fica fora do teto de 60% da armadura e das resistências, que segue valendo para itens, poções e prédios.
- Com itens do mesmo nível e raridade, na mesma situação, o Guerreiro aguenta de **1,6 a 2,4 vezes** o que outra classe aguenta no nível 50, e de **1,9 a 3 vezes** no nível 100.
- O protetor de cada elemento continua valendo para o time. É o que mantém a troca de heróis por masmorra.

**O treino normal:** o Guerreiro treina ataque e defesa ao mesmo tempo, com 35 pontos por minuto em cada lado. Defesa e Resistência dividem o lado da defesa. As outras classes seguem como hoje.

## 6. Monstros

- A força deles cresce **6,5% por andar**, e não mais 6%, porque os heróis ficam mais fortes com a skill.
- No começo, o dano muda pouco: um herói de nível 7 com skill 10 perde 9%.

## 7. Na economia

- **O que entra:** nada. A varinha não vira ouro nem material.
- **O que sai:** ouro. Na simulação, as varinhas gastaram de **45% a 66%** do ouro ganho entre os dias 7 e 25.
- **O que gira:** para pagar, o time passa mais tempo nas masmorras de ouro, e esse tempo não dá quase nada de XP. A escolha entre item, elixir e varinha passa a ser diária.
- **Exceção à regra:** materiais e itens continuam vindo só das masmorras. A varinha é a única coisa que a loja do jogo vende, e só por ouro ganho jogando.

## 8. O que a simulação mostrou

Trio de Guerreiro, Mago e Arqueiro, com 14 horas de masmorra e 10 de treino por dia. Duas contas de cada, com resultados parecidos.

| | Sem varinha | Com varinha |
|---|---|---|
| Nível 50 | 7,3 dias | 6,5 dias |
| Nível 100 | 23,6 dias | 20,5 dias |
| Andar no dia 25 | 88 a 89 | 94 |
| Skill de ataque do Mago no dia 25 | 75 | 94 |
| Ouro ganho por dia, perto do dia 25 | 210 mil | 304 mil |

Quem nunca compra varinha continua no ritmo da meta, de 25 dias.

**O tank faz falta.** Melhor andar entre os 35 trios, contra cada elemento, com peças Lendárias no nível 100:

| Ataque do monstro | Físico | Fogo | Gelo | Raio | Terra | Luz | Trevas |
|---|---|---|---|---|---|---|---|
| Melhor trio com Guerreiro | 94 | 93 | 96 | 94 | 93 | 94 | 95 |
| Melhor trio sem Guerreiro | 84 | 90 | 94 | 91 | 91 | 91 | 91 |

- Na versão anterior deste desenho, com defesa para todos, os trios sem Guerreiro ganhavam em 3 dos 7 elementos no nível 100 e empatavam em 2. Era o problema que o Igor apontou.
- No nível 50, a vantagem do Guerreiro vai de 0 (contra luz) a 8 andares (contra físico). No nível 20 ainda há quase empate, porque a skill é baixa.
- **Item faz falta atrás:** no nível 100, Mago e Arqueiro sem elmo e armadura derrubam o trio em 7 andares.
- **Sem trio único:** nenhum é o melhor em mais de 3 elementos, e as 7 classes aparecem em algum melhor trio.
- **Solo:** o melhor herói sozinho fica 11 andares abaixo do pior trio no nível 100, e 13 no nível 50.

**Consequência a saber:** como só há uma classe de tank, o Guerreiro tende a ser fixo depois do nível 50. A troca por masmorra acontece nas outras duas vagas.

**Ainda não medido:** contas além de 28 dias com varinha. O ritmo de um herói sozinho está na parte 13.

## 9. Telas e arte

- **Loja:** entrada nova no menu. Mostra a varinha das classes que você tem, os três tamanhos, o preço e quantas você já tem.
- **Heróis:** botão "Usar varinha" em cada skill, com as cargas e o tempo que faltam.
- **Campo de treino:** quem usa varinha aparece treinando com ela.
- **Baú da volta:** mostra cargas gastas e níveis ganhos.
- **Arte:** 7 varinhas originais, uma por classe, em 3 tamanhos.

## 10. Save antigo

Nada se perde. As skills de hoje ficam como estão, e a Resistência do Guerreiro começa no nível 10.

## 11. Como saber se deu certo

1. Sem varinha, o trio mantém as metas: nível 8 em 1 hora, 20 em 1 dia, 50 em 7 dias e 100 em 25 dias, com 25% de folga.
2. Com varinha, chega ao nível 100 pelo menos 10% antes e vence pelo menos 4 andares a mais no dia 25.
3. A skill responde por pelo menos 65% do dano base a partir do nível 20.
4. Nenhum trio é o melhor em mais de 3 elementos, e o trio mais fraco ainda vence 8 andares a mais que o melhor herói sozinho.
5. A partir do nível 50, o melhor trio com Guerreiro vence ou empata com o melhor trio sem ele em todos os elementos.
6. As cargas gastas são as mesmas com o jogo aberto ou fechado.

As metas valem mais que os números. Se o simulador mostrar um problema, eu ajusto e aviso.

## 12. Ordem de construção

1. Skill nova, fórmulas e conversão do save.
2. Varinhas no servidor: compra, uso, cargas e tempo fechado.
3. Loja, heróis e baú.
4. Arte das 7 varinhas.
5. Simulador, ajuste e publicação, tudo junto.

## 13. Medido no jogo construído

| | Trio sem varinha | Trio com varinha | Mago sozinho, sem varinha |
|---|---|---|---|
| Nível 20 | 1,0 dia | não medido | 1,2 dia |
| Nível 50 | 7,2 dias | 7,0 dias | 10,4 dias |
| Nível 100 | 23,7 dias | 21,2 dias | 40,2 dias |

Com varinha, o trio chega ao andar 93 no dia 25.

**Depois da imunidade a elementos (26/12):** o nível 100 sai em 24,0 dias sem varinha e 21,9 com ela, 9% antes. A meta era 10%.

**Depois de o Arqueiro ganhar a Luz:** 24,7 dias sem varinha e 22,6 com ela. Ele divide o treino entre duas skills, a menos que uma esteja em foco.

**Meta que não foi cumprida por inteiro:** no fim do jogo (nível 300, skill 120, tudo Celestial), o trio mais fraco, Mago, Druida e Besteiro, vence 7 andares a mais que o Guerreiro sozinho (105 contra 98), e a meta era 8. Mantive os números aprovados e aceitei 7 só nessa fase; nas outras, a meta de 8 vale.
