# Fusão aleatória na Forja

Issue 13. Aprovado pelo Igor e construído em 2027-01-01, com os níveis vizinhos acrescentados no mesmo dia. Código em `shared/mix.ts` e `client/src/novo/mix.ts`.

## Mudança do mesmo dia: níveis vizinhos

Ideia do Igor, aprovada por ele. **Vale esta regra no lugar de "mesmo nível"** nas seções abaixo.

- As 10 peças são da mesma raridade e de até 3 níveis seguidos, como 10, 25 e 40.
- `faixa do resultado = média das faixas das 10 peças, arredondada para baixo`. 5 de 10 com 5 de 40 dão 25; 5 de 10 com 5 de 25 dão 10.
- Ouro, chance e garantia são os do nível do resultado.
- Arredondar para baixo impede que peça barata suba de nível de graça.
- O Preencher gasta primeiro o nível escolhido. Depois completa com os vizinhos em pares, para o resultado não cair.

Mesma simulação, agora com a regra do próprio jogo (33 dias, média por conta):

| | Mesmo nível | Níveis vizinhos |
|---|---|---|
| Ouro que sai | 63 mil | 72 mil |
| Incomuns feitas | 20 | 22 |
| Raras feitas | 12,5 | 14,1 |
| Lendárias feitas | 4,2 | 4,9 |

As Lendárias do mesmo nível passaram de 3,5 para 4,2 porque a conta antiga ignorava os 5% que cada erro soma à chance.

## Resposta curta

**Faz bem para a economia, desde que gaste o dobro de peças da fusão normal e pare no Lendário.**

Hoje 74% das Incomuns e 78% das Raras guardadas não fecham um grupo de peças iguais. Só servem para vender, desmontar ou refinar. A fusão aleatória dá uso a elas e tira ouro do jogo, quase sem mexer nas raridades altas.

## A regra proposta

**10 peças guardadas do mesmo nível e da mesma raridade, de qualquer vocação e espaço → 1 peça aleatória do mesmo nível, uma raridade acima.**

| 10 peças | Resultado | Chance | Certa após | Ouro (nível 1) |
|---|---|---|---|---|
| Comum | Incomum | 80% | 5 erros | 40 |
| Incomum | Raro | 60% | 10 erros | 150 |
| Raro | Lendário | 35% | 15 erros | 650 |

- `ouro = ouro da raridade × multiplicador do nível`, o mesmo da fusão normal. Nos níveis 1 a 250: 1, 1,5, 2,5, 4, 6, 8, 12, 14 e 18.
- A chance usa a mesma conta de hoje, com a skill da forja e o prédio. Sem reforço de essência.
- A contagem de erros é a mesma da fusão normal daquele nível e raridade.
- Se falhar, as peças se perdem, como hoje.
- O resultado é sorteado por igual entre as 54 peças do nível. Cada herói usa 8 espaços, então cerca de 15% dos resultados servem a um herói escolhido.
- Peça equipada ou refinada nunca entra.

## Por que 10 peças

Peças gastas, em média, por sucesso (`peças ÷ chance`, sem contar a garantia nem os bônus da forja):

| Resultado | Fusão normal (5 iguais) | Aleatória (10 quaisquer) |
|---|---|---|
| Incomum | 6,3 | 12,5 |
| Raro | 8,3 | 16,7 |
| Lendário | 14,3 | 28,6 |

Quem junta peças iguais gasta metade e escolhe o que sai. A aleatória fica para a sobra e não substitui a normal. Com 5 peças ela custaria o mesmo que a normal, e ninguém precisaria mais juntar peças iguais.

## O que acontece com a economia

Simulei 4 contas por 33 dias, com trio e varinhas. No fim, fundi de uma vez toda a sobra que não fechava grupo, com as chances básicas. Média por conta:

| | 10 peças, até Lendário (proposta) | 5 peças, até Lendário | 10 peças, até Mítico ou mais |
|---|---|---|---|
| Ouro que sai | 63 mil | 158 mil | 192 mil |
| Parte do ouro guardado (927 mil) | 7% | 17% | 21% |
| Incomuns feitas | 19 | 42 | 20 |
| Raras feitas | 12 | 28 | 12 |
| Lendárias feitas | 3,5 | 9,4 | 3,5 |
| Míticas feitas | 0 | 0 | 0,9 |

| | Entra | Sai |
|---|---|---|
| **Peças** | Cerca de 35 por conta | Cerca de 540 por conta, de umas 1.600 guardadas |
| **Ouro** | Nada | 63 mil por conta |
| **Essência** | Quase nada: cada Rara desmontada dá 1, cada Lendária dá 4 | Nada |

- **Não dá para lucrar revendendo.** No nível 40, 10 Comuns valem 40 de ouro na Loja e a tentativa custa 160. A Incomum que sai vale 12.
- **Prepara o mercado.** Uma peça barata de qualquer vocação passa a ter comprador, porque completa as 10.
- **Limite do estudo:** é uma fusão única no dia 33. Quem fundir desde o começo vai usar mais peças, e o bônus da forja aumenta um pouco os sucessos.

## Brechas que a regra fecha

| Brecha | Trava |
|---|---|
| Juntar 9 peças de nível 1 com uma de 250 e ganhar uma de 250 | As 10 são do mesmo nível |
| Fabricar Míticas com sobra | Para no Lendário. Mítico ou mais continua bem raro |
| Perder uma peça boa sem querer | Mostra as 10 antes e pede confirmação nas Raras |
| Trocar ouro por essência | Sem reforço, e a desmontagem rende menos que as peças gastas |

## Como ficaria na tela

Na aba Fusão, uma chave **Iguais / Aleatória**. Na Aleatória: nível, raridade, 10 espaços, um botão **Preencher** que começa pelas peças repetidas, a chance, o custo e um "?" no lugar do resultado.
