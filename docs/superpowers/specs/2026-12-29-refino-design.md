# Refino de +1 a +7

Pedido do Igor em 29/12/2026: um gasto de ouro que não acaba. O bônus de 1% por nível é decisão dele. Chances, custos e a regra da falha são calibragem minha.

## Regra

- Refina-se a peça que o herói está usando, na Forja, modo **Refinar**. É na hora e não treina a forja.
- Cada nível soma 1% ao ataque, à vida e aos pontos de atributo da peça. A maestria não muda.
- A peça nunca se perde. Até o +4, a falha só gasta o ouro. Do +5 em diante ela desce um nível, sem passar do +4.
- Trocar de peça não leva o refino junto.

| Nível | Chance | Ouro | Essência | Ouro médio acumulado |
|---|---|---|---|---|
| +1 | 100% | 1 × base | 0 | 1 × |
| +2 | 100% | 2 × base | 0 | 3 × |
| +3 | 90% | 4 × base | 0 | 7,4 × |
| +4 | 80% | 8 × base | 0 | 17,4 × |
| +5 | 60% | 16 × base | 5 × desmonte | 44 × |
| +6 | 45% | 32 × base | 10 × desmonte | 148 × |
| +7 | 30% | 64 × base | 15 × desmonte | 603 × |

`base = ouro da raridade × LEVEL_GOLD do nível da peça`. Ouro da raridade, de Comum a Celestial: 5, 25, 150, 1.000, 11.000, 150.000 e 2.000.000. `desmonte` é a essência que se ganha ao desmontar uma peça igual.

## Na economia

- **Tira:** ouro e essência, para sempre. A essência quase não tinha uso.
- **Põe:** nada.

## Peças guardadas

A peça refinada fica em `refined`, fora das pilhas de `bag`: não se mistura com as comuns e a fusão nunca a gasta. Vender ou desmontar uma refinada pede confirmação e paga o mesmo que uma comum.
