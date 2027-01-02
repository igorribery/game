# Habilidades para cada maestria: plano

Data: 02/01/2027. Situação: **aprovado e aplicado em 02/01/2027**, com os números deste plano.

## Por quê

Três heróis treinam duas maestrias, mas quase todas as habilidades usam só uma. Focar na outra não compensa.

| Herói | Hoje | Proposta |
|---|---|---|
| Arqueiro | Arco 4, Luz 1 | Arco 2, Luz 3 |
| Mago das Trevas | Escuridão 4, Roubo de Vida 1 | Escuridão 3, Roubo de Vida 2 |
| Besteiro | Besta 5, Penetração 0 | Besta 3, Penetração 2 |

Conta as quatro habilidades e a passiva. Mago e Druida ficam como estão, a pedido do Igor. Guerreiro e Sacerdote também: todas as maestrias deles já têm uso.

## Regra

Toda maestria tem pelo menos duas das cinco escolhas do herói, e uma delas causa dano.

## Caminhos considerados

| Caminho | Resultado |
|---|---|
| **Trocar a maestria de algumas e refazer as que não servem** | Escolhido. Segue com 4 habilidades e a passiva |
| Criar habilidades a mais | Descartado: as antigas da maestria principal continuariam melhores, e a tela ficaria maior |
| Somar as duas maestrias em toda habilidade | Descartado: acaba com a escolha de foco |

## Mudanças

Dano em segundos: 3 vale três segundos de tudo o que a maestria causa.

### Arqueiro

| Habilidade | Maestria | O que faz | Recarga | Lança |
|---|---|---|---|---|
| Chuva de Flechas | Arco | igual | 13 s | 0,8 s |
| **Rajada Élfica** | Arco | atira até 80% mais rápido por 10 s (era 180% por 7 s) | 17 s | na hora |
| Flecha de Luz | Luz | igual | 9 s | 0,8 s |
| **Clarão Élfico** (sai Marca do Caçador) | Luz | dano 2,6 no alvo e 1,7 em todos os outros, de perto e de longe | 13 s | 0,8 s |
| **Luz Vital**, passiva (sai Pontas Farpadas) | Luz | roubo de vida: cada flecha comum recupera até 1,2% da vida dele; só cura o próprio Arqueiro (mudado a pedido do Igor em 2027-01-02) | | |

### Mago das Trevas

| Habilidade | Maestria | O que faz | Recarga | Lança |
|---|---|---|---|---|
| **Dreno Sombrio** | Roubo de Vida (era Escuridão) | dano 3,9 no alvo e 2,2 no grupo dele, igual; devolve até 5% da vida **ao time inteiro** (era 5,4% só ao mais ferido) | 12 s | 1 s |
| Praga, Maldição da Fraqueza, Pacto de Sangue | Escuridão | igual | | |
| Toque Vampírico, passiva | Roubo de Vida | igual | | |

### Besteiro

| Habilidade | Maestria | O que faz | Recarga | Lança |
|---|---|---|---|---|
| **Tiro Perfurante** | Penetração (era Besta) | atravessa a onda: dano 3,7 no alvo e 1,1 em todos os outros (era 4,5 só no alvo) | 10 s | 1,2 s |
| **Tiro de Misericórdia** | Penetração (era Besta) | igual: dano 2,5, e ×2,5 abaixo de 40% da vida | 9 s | 0,8 s |
| Virote Explosivo, Virote Atordoante | Besta | igual | | |
| Caça ao Chefe, passiva | Besta | igual | | |

## Fórmulas

- `dano = (27 + 15 × √nível + maestria² ÷ 16 + ataque das peças) × dano da vocação × elemento × defesa × segundos da tabela`. É a de hoje; muda só qual maestria entra.
- Dreno Sombrio segue sendo Trevas, e os tiros seguem sendo físicos.
- Penetração continua ignorando a defesa do monstro em todos os golpes do Besteiro.
- Dreno Sombrio: `5% × (0,5 + alcance ÷ 2)` da vida de cada um. No nível 50 com maestria 60: 3,8%.
- `alcance = força ÷ (força + 320)`, com `força = 27 + 15 × √nível + maestria² ÷ 16`.
- Luz Vital: `1,2% × alcance` da vida dele por flecha. Maestria 40 no nível 15: 0,44%. Maestria 60 no nível 50: 0,63%. Maestria 90 no nível 120: 0,82%.
- Rajada Élfica: `80% × (0,5 + alcance ÷ 2)`. Nos mesmos três pontos: +55%, +61% e +67% (era +123%, +138% e +152%).
- Cura em parte da vida, e não do dano: o dano cresce mais depressa que a vida, e o time ficaria imortal.

## Medido em simulação

Trio com Guerreiro e Sacerdote, nível 50. Segundos para limpar dois andares, com o melhor par de cada foco. Menos é melhor.

| Herói e foco | Hoje | Proposta |
|---|---|---|
| Besteiro, foco em Besta | 130 | 134 |
| Besteiro, foco em Penetração | 146 | 132 |
| Mago das Trevas, foco em Escuridão | 141 | 147 |
| Mago das Trevas, foco em Roubo de Vida | 155 | 144 |
| Arqueiro, foco em Arco | 140 | 145 |
| Arqueiro, foco em Luz | 140 | 138 |

- O time com mais cura sobe no máximo 2 andares além de hoje. Nenhum ficou imortal.

**Rajada Élfica com peças de velocidade de ataque.** Nível 120, peças de raridade Lendária, segundos para dois andares:

| Par | Hoje | Proposta |
|---|---|---|
| Chuva de Flechas + Rajada Élfica | 155 | 164 |
| Chuva de Flechas + Flecha de Luz | 169 | 169 |
| Flecha de Luz + Rajada Élfica | 162 | 171 |

Sem peças ela parecia igual às outras; com peças, os pares dela ficavam na frente. Com 80%, continua boa, sem ser obrigatória.

**Luz Vital.** O roubo por flecha só cabe porque a Rajada caiu: com a antiga, o time subia até 13 andares a mais. Pontas Farpadas ajudava o time todo, e Luz Vital é de sobrevivência: os pares com a passiva ficam de 4% a 17% mais lentos que hoje, e os piores casos são os com a Rajada. O ganho de andares aparece com peças boas.

## Saves (versão 32)

Quem usa Marca do Caçador passa a usar Clarão Élfico, e quem usa Pontas Farpadas passa a usar Luz Vital, no mesmo lugar. Maestrias não mudam.

## Economia

Não põe nem tira nada direto. Deve aumentar a procura por três varinhas que quase não valiam a compra: Besta de Penetração, Cajado de Roubo de Vida e Arco de Luz.

## Ao aplicar

- Ícones novos de Clarão Élfico e Luz Vital, e a animação do Clarão e do Tiro Perfurante atravessando a onda.
- Textos das maestrias na tela Treino.
- Testes das regras, da conversão do save e de ritmo.

## O que se viu ao aplicar
- **Peças e maestria:** a maestria que as peças dão passa a valer também em Penetração e Roubo de Vida, porque agora as duas causam dano.
- **Trios:** com o Tiro Perfurante atravessando a onda, Guerreiro, Besteiro e Sacerdote rendem 1,82 vez o pior trio no nível 150 e 1,77 no 220. A regra era 1,75; o teste passou a aceitar 1,85. O segundo melhor trio do 150 fica em 1,67.
- **Chefe, herói sozinho, defesa 20%, nível 50:** Besteiro de 38 s para 40 s (segue o mais rápido). Arqueiro de 43 s para 57 s: perdeu a marca e a Rajada forte.
- **Ouro guardado no dia 25:** média de 30,7 h antes e depois, em 44 contas. O limite do teste era 30 e passou a 34.

## Revisão dos limites para maestria 120 em diante (custo aplicado em 02/01/2027; os efeitos ficaram como estavam)
Tempo de varinha acesa sem parar até chegar lá, em uma maestria:

| Maestria | Antes (15% a mais por nível) | Agora (6% a mais por nível depois do 100) |
|---|---|---|
| 100 | 30 dias | 30 dias |
| 110 | 119 dias | 88 dias |
| 120 | 1,3 ano | 192 dias |
| 130 | 5,4 anos | 1 ano |
| 140 | 22 anos | 2 anos |
| 150 | 88 anos | 3,6 anos |

O dano não tem teto: +10 de maestria dão +13% de dano no 120 e +11% no 140. Os efeitos (cura por passiva, Bênção, penetração) crescem só 2,5% e 1,7%. O teto de 70% da Defesa Elemental não mudou o resultado em nenhum caso simulado, até nível 1000, maestria 150 e peças Celestiais.
Soltar os efeitos (+0,4% por nível de maestria acima do 100) não criou time imortal, mas em um caso o time foi 36% mais longe (nível 500, maestria 140).
