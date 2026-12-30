# Atributos e níveis dos itens: desenho da parte 3

Data: 26/12/2026. Situação: **aprovado pelo Igor e construído em 26/12/2026**, com o pedido de enfraquecer um pouco o solo. Onde discordar dos desenhos anteriores, vale este.

## 1. O que é e por quê

Hoje a peça só multiplica dano ou vida, e o herói tem um "dano por segundo" contínuo. Não existe golpe, recarga nem lançamento. Esta parte dá ritmo próprio a cada classe e faz cada peça ter um motivo para ser usada.

**Decidido pelo Igor**
- Atributos: velocidade, redução de recarga, redução de lançamento, velocidade de ataque, penetração de armadura, armadura, resistência a todos os elementos, "e etc.".
- Magia em área e magia forte demoram mais.
- Velocidade de ataque baixa no Guerreiro e alta no Arqueiro.
- Dois itens iguais têm sempre os mesmos atributos. Nada é sorteado.
- Há itens diferentes por nível: 1, 10, 25, 40, 55, 70 e 100, e todos existem em todas as raridades.
- Refino depois. O mercado será um dos últimos.
- Haverá monstros com ataque em área que pega nos heróis de trás: esqueleto arqueiro com flecha física, magia de fogo e outras. Por isso todos precisam de vida, armadura e resistência.
- Poções, itens, skills e níveis de skill também vão aumentar o dano. O dano base e as velocidades precisam deixar espaço para eles.

**Proposta minha, para confirmar:** os números, os nomes, crítico, dano crítico, cura e dreno, a força e o ritmo dos ataques em área (seção 5), os tetos (seção 7) e os custos (seção 8).

**Fora desta parte:** refino, mercado, venenos e níveis da Base.

## 2. Caminhos considerados

| Caminho | Resultado |
|---|---|
| **Luta golpe a golpe** | Minha escolha. Recarga e lançamento são tempo de verdade, e a tela mostra o que o servidor calculou. Custa 0,06 ms por andar, então 12 horas fora saem em cerca de 0,05 s |
| Manter o dano médio e só multiplicar | Descartado: velocidade, recarga e lançamento virariam a mesma coisa com três nomes |
| Atributos sorteados | Descartado pelo Igor |

No protótipo, a luta golpe a golpe chega aos mesmos andares de hoje, com até 3 de diferença.

## 3. O ritmo de cada classe

O herói bate com a arma e, quando a recarga acaba, lança a magia. **Enquanto lança, ele não bate.** A recarga continua correndo entre uma onda e outra.

| Classe | Golpes por segundo | Magia | Recarga | Lançamento | Parte do dano na magia |
|---|---|---|---|---|---|
| Guerreiro | 0,8 | Corte giratório (área leve) | 6 s | na hora | 25% |
| Arqueiro | 1,6 | Chuva de flechas (área) | 10 s | 0,8 s | 30% |
| Besteiro | 0,5 | Tiro perfurante | 8 s | 1,2 s | 45% |
| Mago | 0,5 | Chuva de fogo (área) | 12 s | 2,5 s | 70% |
| Mago | 0,5 | Descarga | 6 s | 1,2 s | 70% |
| Druida | 0,6 | Espinhos de pedra (área) | 10 s | 2 s | 60% |
| Druida | 0,6 | Raio de luz | 6 s | 1,2 s | 60% |
| Mago das Trevas | 0,6 | Dreno sombrio (área) | 8 s | 1,5 s | 60% |
| Sacerdote | 0,6 | Luz sagrada | 6 s | 1 s | 40% |

Sem atributos, o dano médio de cada classe continua o de hoje. Só muda como ele sai: o Arqueiro em muitos golpes pequenos, o Mago em poucos golpes enormes.

## 4. Os atributos

| Atributo | O que faz |
|---|---|
| **Dano** | Multiplica golpes e magias. Só nas armas |
| **Vida** | Multiplica a vida. Em escudo, elmo e armadura |
| **Velocidade de ataque** | Mais golpes por segundo |
| **Recarga** | Encurta a espera entre magias |
| **Lançamento** | Encurta o tempo parado lançando |
| **Penetração** | Ignora parte da defesa do monstro |
| **Crítico** | Chance de o golpe ou a magia valer 1,5×. Todos começam com 5% |
| **Dano crítico** | Aumenta esse 1,5× |
| **Cura** e **Dreno** | Mais vida devolvida, sempre ao herói mais ferido. Recarga não acelera a cura |
| **Armadura** | Reduz golpes físicos, inclusive flechas em área |
| **Resistência** | Reduz golpes de um elemento: fogo, gelo, raio, terra, luz ou trevas. "Todas" vale para os seis |
| **Velocidade** | O time anda mais rápido entre as lutas. Hoje são 3 s; no máximo, 2,1 s. Vale a média do time |

**Contas**

- `dano do golpe = dano base × Dano da arma × (1 + bônus de dano) × crítico × fraqueza × (1 − defesa × (1 − penetração))`
- `recarga = base × (1 − Recarga)` e `lançamento = base × (1 − Lançamento)`
- `golpe recebido = ataque × protetor × (1 − armadura ou resistência)`, conforme o tipo do golpe

**Defesa dos monstros:** passa a ser 10, 15, 20, 25, 30, 35 e 40%, conforme a faixa da masmorra. Hoje é de 0 a 25%, e a penetração quase não teria uso. A vida deles desce na mesma medida, então quem não tem penetração não perde nada.

## 5. Cada herói com a própria vida

Hoje só o herói da frente apanha, e o elmo e a armadura dos outros dois não servem para nada. Agora cada herói tem vida, armadura e resistência próprias. Nada passa de um para o outro.

**Como o monstro ataca**
- **Golpe comum**, a cada 2 s: só no herói da frente.
- **Ataque em área**, a cada 6 s e, nas ondas, só enquanto houver um conjurador vivo (`2026-12-26-ondas-variadas-design.md`): pega também em todos os de trás, com aviso na tela antes.

| Monstro | Ataque em área | Força em quem está atrás | Quem segura |
|---|---|---|---|
| Rato, Besouro, Verme e Troll físicos | Nenhum | 0 | |
| Os mesmos quatro, com elemento | Magia do elemento | 20% | Resistência |
| Esqueleto | Flecha perfurante, física ou do elemento | 35% | Armadura ou resistência |
| Orc, Ciclope e Minotauro | Pedrada ou onda de choque, física ou do elemento | 35% | Armadura ou resistência |
| Dragão e Demônio | Sopro ou chuva de magia | 50% | Resistência, ou armadura se for físico |

**Vaga vazia pesa:** o jogo é para 3 heróis. Cada vaga vazia do time soma na frente metade do ataque em área que iria para ela. Sozinho, o herói vence de 1 a 5 andares a menos que sem essa regra; em dupla, 1 ou 2 a menos; o trio não muda. As primeiras masmorras físicas não têm ataque em área, então o começo do jogo não fica mais difícil.

**Quando alguém cai:** para de lutar até o próximo andar, e o próximo da fila vira a frente. O time só perde quando todos caem.

**A cura:** o Sacerdote e o Mago das Trevas curam quem está mais ferido, e não só a frente.

O protetor de cada elemento continua valendo para o time inteiro.

## 6. O que cada peça dá

Valores no **máximo**: nível 100, Celestial. O Dano e a Vida vêm da seção 7. "Todas" são as seis resistências.

| Classe | Arma (Dano) | Elmo (Vida) | Armadura (Vida) |
|---|---|---|---|
| **Guerreiro** | Vel. de ataque 12%, Penetração 15% | Crítico 8%, Armadura 8% | Armadura 12%, Todas 10% |
| **Sacerdote** | Lançamento 10%, Cura 15% | Recarga 8%, Lançamento 10%, Todas 8% | Recarga 7%, Armadura 15%, Luz 15%, Todas 12% |
| **Mago** | Lançamento 15%, Crítico 10% | Recarga 12%, Lançamento 10%, Todas 8% | Recarga 8%, Armadura 12%, Fogo 15%, Todas 12% |
| **Druida** | Recarga 12%, Lançamento 10% | Recarga 8%, Lançamento 10%, Crítico 6%, Todas 8% | Armadura 15%, Terra 15%, Todas 12%, Velocidade 30% |
| **Mago das Trevas** | Recarga 10%, Dreno 15% | Lançamento 20%, Crítico 8%, Todas 8% | Recarga 8%, Armadura 12%, Trevas 15%, Todas 12% |
| **Arqueiro** | Vel. de ataque 15%, Crítico 7% | Crítico 5%, Armadura 8%, Velocidade 15% | Vel. de ataque 10%, Armadura 14%, Gelo 15%, Todas 15%, Velocidade 15% |
| **Besteiro** | Penetração 15%, Dano crítico 20% | Crítico 10%, Armadura 8%, Velocidade 15% | Penetração 10%, Armadura 14%, Raio 15%, Todas 15%, Velocidade 15% |

**Escudo do Guerreiro (Vida):** Armadura 15%, Todas 10%.

- **Guerreiro** é o mais resistente a golpe físico: 35% de armadura no conjunto. Arqueiro e Besteiro têm 22%, e os magos de 12% a 15%.
- **Todos** têm resistência a todos os elementos, de 15% a 20%, e cada protetor tem mais 15% no elemento dele.
- **Velocidade** é a marca de Arqueiro, Besteiro e Druida.

Quanto o conjunto máximo aumenta o ataque, além do Dano da arma: Guerreiro 1,25×, Arqueiro 1,24×, Besteiro 1,26×, Mago 1,25×, Druida 1,18×, Mago das Trevas 1,18× e Sacerdote 1,08×.

### Mudança de 27/12: defesa elemental rara e velocidade do Arqueiro

Pedido do Igor: defesa elemental rara também nos itens, um teto em % para que ninguém fique imune, e velocidade de ataque no Arqueiro no estilo do TBH: Task Bar Hero. **Esta parte vale no lugar da tabela acima.** Situação: construído e testado, publicado em 27/12/2026.

- **Só duas peças** de cada vocação dão defesa elemental: a do peito (contra o elemento que ela protege) e o acessório (contra os seis). No Guerreiro são o escudo e a Medalha.

| Conjunto máximo | Contra os seis | A mais contra o próprio | Armadura |
|---|---|---|---|
| Guerreiro | 14% (era 20%) | | 35% |
| Arqueiro e Besteiro | 8% (era 15%) | 10% (era 15%) | 22% |
| Sacerdote e Druida | 8% (era 20%) | 10% (era 15%) | 18% (era 15%) |
| Mago e Mago das Trevas | 8% (era 20%) | 10% (era 15%) | 18% (era 12%) |

- **Arqueiro:** velocidade de ataque em cinco peças: arco 18%, dedeira 7%, pingente 6%, gibão 5% e gorro 4%. No máximo são 40%, 2,2 golpes por segundo.
- **Teto de 70%:** `defesa elemental = mínimo(70%, 1 − (1 − peças) ÷ (1 + maestria² ÷ 7.000))`. O protetor do elemento, as auras e a Muralha Viva (imune por 5 s a cada 40 s) ficam fora da conta.
- **Efeito medido, média dos 35 trios:** nas masmorras de elemento, de 0,2 a 1 andar a menos; nas físicas, de 0 a 0,3 a mais. O dano do Arqueiro sobe de 2% a 7%, e ele continua perto da média.

### Mudança de 29/12: defesa contra um elemento muda com o nível da peça

Pedido do Igor: o Guerreiro segurava 37% de tudo já no nível 28. Escolha dele: no estilo do Tibia, cada nível de peça protege de um elemento. **Vale no lugar de "Só duas peças" e da conta da maestria acima.**

- **Maestria:** `defesa elemental = mínimo(70%, 1 − (1 − peças) ÷ (1 + maestria² ÷ 20.000))` (era 7.000). Com 60 de maestria segura 15% (era 34%); com 100, 33% (era 59%).
- **Peças, pontos no Celestial:** armadura 24, escudo do Guerreiro 20 e calças 16, cada uma contra um elemento. O acessório segue contra os seis. As outras peças não dão defesa elemental.
- **Elemento por nível do item**, igual para os 7 heróis:

| Nível | 1 | 10 | 25 | 40 | 55 | 70 | 100 | 150 | 250 |
|---|---|---|---|---|---|---|---|---|---|
| Armadura | trevas | gelo | terra | fogo | raio | luz | trevas | gelo | terra |
| Calças | fogo | raio | luz | trevas | gelo | terra | fogo | raio | luz |
| Escudo | gelo | terra | fogo | raio | luz | trevas | gelo | terra | fogo |

- **Medido, trios com Guerreiro:** nas masmorras de elemento, até 0,9 andar a menos de 10.
- **Ritmo:** o trio chega ao nível 100 em 31,5 dias (era 30,8). O Igor escolheu deixar mais lento, e o limite do teste passou para 32,5.

### Mudança de 27/12: a peça dá pontos

Pedido do Igor: sempre ter o que ganhar em níveis e itens acima de 100, sem ninguém travar no limite. Situação: construído e testado, publicado em 27/12/2026.

- **Conta:** `efeito = máximo × pontos ÷ (pontos + 60)`. 60 pontos valem metade do máximo, e o efeito nunca chega a ele. É a mesma ideia da maestria Penetração.
- **Os melhores conjuntos de hoje valem o mesmo de antes.** Mago: 40 pontos de Recarga dão 20%, e 60 de Lançamento dão 25%. Peças fracas rendem um pouco mais do que rendiam.
- **Máximos novos:** Recarga 50% (era 30%), Lançamento 50% (era 35%) e Velocidade de andar 50% (era 30%, e os itens já chegavam lá).
- **Defesa Elemental** soma os pontos da peça que vale para os seis com os da que vale para um.
- Os pontos de cada peça estão em `SLOT_STATS`, em `shared/stats.ts`. Nível e raridade dão de 10% a 100% deles, como antes.
- **Medido, média dos 35 trios:** 0,8 andar a mais com peças Raras (níveis 25, 50 e 100) e 0,3 a mais com o conjunto Celestial. O ritmo de subida continua dentro das metas.

## 7. Nível e raridade

**Dano e Vida** = nível × raridade:

| Nível do item | 1 | 10 | 25 | 40 | 55 | 70 | 100 |
|---|---|---|---|---|---|---|---|
| Fator | 1 | 1,15 | 1,35 | 1,6 | 1,9 | 2,25 | 2,7 |

| Raridade | Comum | Incomum | Raro | Lendário | Mítico | Divino | Celestial |
|---|---|---|---|---|---|---|---|
| Fator | 1 | 1,2 | 1,45 | 1,75 | 2,1 | 2,55 | 3,1 |

**Os outros atributos** = máximo × `(10% + 7,5% por degrau de nível + 7,5% por degrau de raridade)`.

Exemplo, Arco do Falcão (nível 40) Raro: Dano 1,6 × 1,45 = **2,32**. Está no 4º nível e na 3ª raridade, então tem 47,5% do máximo: velocidade de ataque **+7,1%** e crítico **+3,3%**.

- O teto da arma cai de 11 para 8,4, porque agora os outros atributos também contam.
- Um item bom dura: um Raro só perde para um Comum 3 níveis acima.
- O herói precisa ter o nível do item para usar.

**Espaço reservado para o que ainda vem.** Os itens usam só cerca de metade de cada teto. O resto fica para poções, prédios e skills novas. O teto vale para a soma de todas as fontes:

| Atributo | Máximo só com itens | Teto com tudo somado |
|---|---|---|
| Velocidade de ataque | 40% no Arqueiro, 12% no Guerreiro | 70% (era 50%) |
| Recarga | 20% | 50% |
| Lançamento | 25% | 50% |
| Velocidade de andar | 30% | 50% (era 30%) |
| Crítico (além dos 5% de todos) | 12% | 30% |
| Dano crítico | 20% | 50% |
| Penetração | 25% | 60% |
| Armadura | 35% | 60% |
| Defesa Elemental, contra cada elemento | 18% | 70% (era 60%), já com a maestria do Guerreiro |
| **Bônus de dano** | **0** | **50%** |

- **Bônus de dano:** a Bênção (até 20%) e a quebra de armadura do Arqueiro (8%) entram aqui, e poções e prédios entrarão depois. Os bônus **somam entre si, nunca se multiplicam**. É a multiplicação de vários bônus que faz o dano explodir.
- **Dano base:** continua `nível × 2 + skill × 3`. Subir a skill aumenta só essa parte. Skill nunca dá velocidade, recarga nem lançamento.
- **Recarga e lançamento nunca chegam a zero:** cada habilidade espera pelo menos metade da recarga e lança em pelo menos metade do tempo. Ver a seção 4 do desenho das habilidades.
- **Conta feita:** com tudo no teto ao mesmo tempo, o trio passa do andar 103 para o 112. Cada fonte nova ajuda sem quebrar o jogo.

## 8. Forjar, achar e fundir

- **Forjar:** você escolhe a peça, o nível e a raridade. O nível do item não pode passar do nível do seu herói mais forte. A raridade continua pedindo skill de forja, como hoje.
- **Material:** a mesma quantidade em todos os níveis. O tempo do rei também não muda.
- **Ouro da forja e da fusão:** o preço de hoje × 1, 1,5, 2,5, 4, 6, 8 e 12, conforme o nível do item. É isso que mantém o ouro escasso.
- **Achar:** cada faixa de masmorra solta um nível de item.

| Masmorras do nível | 1 | 8 | 20 | 35 | 50 | 65 | 80 |
|---|---|---|---|---|---|---|---|
| Item que cai | 1 | 10 | 25 | 40 | 55 | 70 | 100 |

- **Fundir:** 3 peças iguais, do mesmo nível e raridade. A fusão sobe a raridade, nunca o nível.
- **Vender e desmontar:** como hoje.

**Na economia:** não entra moeda nem material novo. Sai mais ouro e mais material, porque a cada nível há um conjunto novo para fazer.

## 9. O que você já tem

- Cada peça mantém a raridade e vira o nível mais baixo que não seja mais fraco do que ela é hoje. Um Raro vira nível 40.
- Divino e Celestial antigos viram nível 100, mesmo que o fator novo seja menor. Você não tem nenhum hoje.
- O que está vestido continua vestido, mesmo que o herói ainda não tenha o nível.

## 10. Telas e arte

- **Peça:** mostra nível, atributos e a comparação com a que está em uso, em verde ou vermelho.
- **Herói:** ficha com todos os atributos somados.
- **Forja:** escolha de nível ao lado da raridade.
- **Luta:** barra de vida em cada herói, barra de lançamento, aviso antes do ataque em área e números no ritmo real dos golpes.
- **Arte:** as 7 formas aprovadas de cada peça passam a ser os 7 níveis. A raridade muda o metal, a pedra e o brilho. São 154 desenhos em 7 raridades.

## 11. O que o protótipo mostrou

Luta golpe a golpe, com ataque em área de 35% em quem está atrás. Maior andar, hoje e no novo, com o equipamento que eu espero em cada momento:

| | Trio | Guerreiro só | Mago só | Sacerdote só | Besteiro só |
|---|---|---|---|---|---|
| 1 hora, nível 8 | 27 → 32 | 16 → 14 | 14 → 12 | 16 → 15 | 16 → 13 |
| 1 dia, nível 20 | 49 → 50 | 38 → 33 | 36 → 28 | 39 → 34 | 37 → 29 |
| 7 dias, nível 50 | 68 → 73 | 57 → 56 | 54 → 49 | 60 → 57 | 56 → 51 |
| 25 dias, nível 100 | 84 → 91 | 73 → 76 | 70 → 69 | 77 → 79 | 71 → 71 |
| Teto, nível 100 | 99 → 103 | 88 → 87 | 85 → 82 | 93 → 90 | 86 → 82 |

O trio é Guerreiro, Mago e Arqueiro.

- **Armadura atrás faz falta:** com o equipamento do nível 50, deixar os dois de trás sem elmo e armadura derruba o trio de 4 a 5 andares.
- **Sem trio único:** nos 35 trios contra os 7 elementos, as 7 classes aparecem em algum melhor trio, e nenhum é o melhor em mais de 3 elementos.
- **O trio da cura perdeu força:** Guerreiro, Sacerdote e Mago das Trevas está hoje 9 andares à frente do trio acima no teto. Com ataque em área, a diferença cai para 4.

**Pontos fracos conhecidos**
- O trio fica até 7 andares mais forte que hoje. O simulador vai dizer se isso acelera demais os níveis, e o ajuste é na força dos monstros.
- O protótipo não simula o jogador forjando de novo a cada nível. Isso só dá para medir na construção.

## 12. Como saber se deu certo

1. **Ritmo mantido:** trio no nível 8 em 1 hora, 20 em 1 dia, 50 em 7 dias e 100 em 25 dias, com 25% de folga.
2. **Ouro escasso:** menos de 24 horas de renda guardada nos dias 3, 7 e 25.
3. **Todo atributo serve:** tirar qualquer atributo de uma peça deixa o time pior em alguma situação real.
4. **Sem trio único:** nenhum é o melhor em mais de 3 elementos, e a vantagem do trio da cura não passa da de hoje.
5. **O trio compensa:** sozinho dá para jogar, mas sempre rende menos. Até o trio mais fraco vence pelo menos 8 andares a mais que o melhor herói sozinho.
6. **Tetos respeitados:** nenhuma soma de fontes passa da tabela da seção 7.
7. **Tela igual à conta:** a luta mostrada termina no mesmo momento que a do servidor.
8. **Save antigo:** nenhuma peça some.

As metas valem mais que os números. Se o simulador mostrar um problema, eu ajusto e aviso.

## 13. Ordem de construção

1. Itens com nível, atributos e conversão do save.
2. Luta golpe a golpe, com vida por herói e ataques em área, no servidor e na tela.
3. Forja, fusão, queda e telas.
4. Arte dos 154 itens.
5. Simulador, ajuste dos números e publicação, tudo junto.

### O que a construção mudou e mediu

- **Lançamento segura o golpe:** enquanto conjura, o herói não bate. Sem isso o dano real passava da conta.
- **XP dos monstros:** +12% (era +5%), para compensar a luta mais dura.
- **Limo até o grau 8 dos elixires:** o chifre só entra no grau 9. Com o chifre no grau 8, o time parava antes do nível 50, porque chifre só cai em masmorra de nível 50.
- **Ritmo do trio:** nível 8 em 1,2 hora, 20 em 1 dia, 50 em 8,1 dias e 100 em 28,8 dias.
- **Ritmo do Mago sozinho:** nível 50 em 11 dias e 100 em 38,7 dias.
- **Ouro guardado pelo trio:** 2,5, 4,6 e 12,9 horas de renda nos dias 3, 7 e 25.
- **Trio da cura:** 4 a 5 andares à frente de Guerreiro, Mago e Arqueiro em masmorra neutra.

## 14. Os 154 itens

Na ordem dos níveis: 1, 10, 25, 40, 55, 70 e 100.

| Peça | 1 | 10 | 25 | 40 | 55 | 70 | 100 |
|---|---|---|---|---|---|---|---|
| **Guerreiro**, espada | Espada Curta | Espada Longa | Lâmina do Cavaleiro | Espada do Leão | Dente de Dragão | Lâmina Alada | Juramento do Rei |
| escudo | Broquel | Escudo de Ferro | Escudo do Brasão | Escudo de Torre | Escudo da Caveira | Égide Solar | Muralha de Cristal |
| elmo | Elmo Aberto | Elmo Fechado | Elmo de Penacho | Elmo do Touro | Elmo Espinhado | Elmo Alado | Coroa de Guerra |
| armadura | Peitoral Gasto | Armadura de Ferro | Armadura de Placas | Armadura do Leão | Couraça Espinhada | Couraça Alada | Couraça Eterna |
| **Sacerdote**, cetro | Cruz de Madeira | Cetro de Prata | Cetro do Capelão | Cetro do Sol | Cetro do Mártir | Cetro Seráfico | Voz dos Céus |
| mitra | Mitra Simples | Mitra Bordada | Mitra do Bispo | Mitra Solar | Mitra do Juízo | Mitra Seráfica | Auréola Viva |
| vestes | Hábito | Vestes do Noviço | Vestes do Capelão | Vestes do Sol | Vestes do Juízo | Vestes Seráficas | Manto da Graça |
| **Mago**, cajado | Vara Chamuscada | Cajado de Brasa | Cajado de Fogo | Cajado do Incêndio | Fúria Rubra | Cajado do Sol | Chama Azul |
| chapéu | Chapéu Surrado | Chapéu do Aprendiz | Chapéu Estrelado | Chapéu do Mestre | Chapéu da Coroa Rubra | Chapéu Alado | Chapéu do Cosmos |
| manto | Manto Puído | Manto do Aprendiz | Manto Arcano | Manto do Mestre | Manto de Sangue | Manto Alado | Manto do Cosmos |
| **Druida**, galho | Galho Torto | Galho Verde | Galho do Riacho | Galho de Âmbar | Galho Sangrento | Galho Sagrado | Raiz do Mundo |
| coroa | Coroa de Galhos | Coroa do Cervo | Coroa do Bosque | Coroa do Outono | Coroa Selvagem | Coroa do Alce Branco | Coroa da Aurora |
| manto | Manto Seco | Manto de Folhas | Manto do Bosque | Manto do Outono | Manto Selvagem | Manto da Primavera | Manto da Aurora |
| **Mago das Trevas**, cajado | Cajado de Osso | Cajado Chifrudo | Foice Menor | Foice Sombria | Ceifadora | Foice do Juízo | Fim dos Tempos |
| capuz | Capuz Rasgado | Capuz do Ocultista | Capuz Sombrio | Capuz Chifrudo | Capuz do Carrasco | Capuz Pálido | Olhar do Abismo |
| túnica | Trapos | Túnica do Ocultista | Túnica das Caveiras | Túnica Maldita | Túnica do Carrasco | Túnica Pálida | Véu do Abismo |
| **Arqueiro**, arco | Arco Simples | Arco Longo | Arco do Patrulheiro | Arco do Falcão | Arco de Espinhos | Arco Alado | Vento do Norte |
| gorro | Gorro Velho | Gorro de Caçador | Gorro do Patrulheiro | Gorro do Falcão | Gorro de Espinhos | Gorro Alado | Gorro do Vento |
| gibão | Colete Gasto | Gibão de Couro | Gibão do Patrulheiro | Gibão do Falcão | Gibão de Espinhos | Gibão Alado | Gibão do Vento |
| **Besteiro**, besta | Besta de Madeira | Besta de Aço | Besta de Luneta | Besta Pesada | Besta do Cerco | Besta Alada | Trovão de Cristal |
| touca | Touca de Couro | Touca de Vidro | Touca de Mira | Touca do Relojoeiro | Touca do Cerco | Touca Alada | Olho de Cristal |
| casaco | Casaco Velho | Casaco de Virotes | Casaco do Batedor | Casaco do Relojoeiro | Casaco do Cerco | Casaco Alado | Casaco da Tempestade |
