# Balance Check: dano dos magos e cura do Sacerdote (issues 17, 18 e 19)

## Fontes
`shared/balance.ts`, `shared/catalog.ts`, `shared/abilities.ts`, `shared/bosses.ts`, `shared/stats.ts` e os limites em `tests/shared/balance.test.ts`, `chefes*.test.ts` e `pace.test.ts`. Não existem GDD nem `design/registry/entities.yaml`: os alvos usados são os desses testes.

## Resultado: era CONCERNS, corrigido

## Fórmulas
- Golpe = dano base × `hits` ÷ golpes por segundo. O `hits` é a parte do dano que sai nos golpes comuns.
- Habilidade = dano base × `hit` no alvo, × `splash` nos outros, a cada recarga + lançamento.
- Dano/s = (golpe por segundo × tempo livre + habilidades) × crítico.

## Golpe comum, um alvo, nível 50
| Herói | Golpe antes | Golpe agora | Dano/s antes | Dano/s agora |
|---|---|---|---|---|
| Sacerdote | 513 | 122 | 450 | 527 |
| Mago | 376 | 117 | 505 | 511 |
| Druida | 371 | 122 | 464 | 491 |
| Mago das Trevas | 344 | 122 | 452 | 504 |
| Arqueiro | 136 | 143 | 408 | 428 |
| Guerreiro | 403 | 403 | 427 | 427 |
| Besteiro | 531 | 531 | 530 | 530 |

## Achados
| Prioridade | Achado | Correção |
|---|---|---|
| 1 | O golpe do Sacerdote era 3,8 vezes o do Arqueiro | `hits` dos quatro baixou; o dano foi para as habilidades |
| 2 | Cura sem habilidade, a cada segundo | Retirada. Luz Curativa 35% → 55% (recarga 18 → 15 s), Toque de Luz 15% → 25% |
| 3 | "Maestria de ataque" não existe em herói nenhum | A ficha escreve a maestria do dono da peça. Os pontos sempre foram para a certa |
| 4 | O silêncio dos chefes passou a pesar mais em quem vive de habilidade | Chefes de 1 a 5 andares de força mais fracos; o número de times que vencem ficou perto do de antes |
| 5 | O trio chegava ao nível 8 em 29 min (mínimo: 30) | Dano espalhado do Meteoro 6,4 → 5,4 durante o ajuste |

## Estratégias que dominam
Nenhuma. Do melhor ao pior trio a diferença é de 1,21, 1,35 e 1,30 vez no começo, meio e fim (limite 1,35).

## Valores que pedem atenção
- **Trios no meio do jogo:** 1,345, colado no limite de 1,35.
- **Sacerdote sem Julgamento:** causa pouco dano. Com Luz Curativa e Toque de Luz juntas ele é só suporte.
- **Silêncio:** qualquer aumento agora pesa mais nos quatro que usam magia.

## Ritmo
| Marco (trio) | Antes | Agora | Limites |
|---|---|---|---|
| Nível 8 | 0,03 dia | 0,02 dia (30 min) | 30 a 75 min |
| Nível 50 | 6,0 dias | 6,1 dias | 5,25 a 8,75 |
| Nível 100 | 27,6 dias | 27,1 dias | 18,75 a 32,5 |
| Nível 100, com varinha | 24,8 dias | 24,5 dias | 19 a 30,5 |
| Andar do recorde no dia 25, com varinha | 88,3 | 88,4 | 80 a 98 |

O nível 8 ficou no piso do limite: qualquer força a mais no começo passa dele.

# Mago das Trevas nas ondas (issue 30)

## Causa
Em um alvo só ele empatava com os outros magos, e foi assim que o primeiro estudo mediu. Na caçada a onda cai em 2 a 3 segundos de luta: a Praga levava 8 s para render e o Dreno Sombrio passava 1,5 s sendo lançado. O dano chegava tarde.

## Mudança
| O que | Antes | Agora |
|---|---|---|
| Praga, na hora (alvo / outros) | 0,8 / 0,7 | 2,6 / 1,8 |
| Praga, por segundo (alvo / outros) | 1,1 / 0,72 por 8 s | 1,75 / 1,1 por 4 s |
| Praga, lançamento | 1,2 s | 1 s |
| Dreno Sombrio, lançamento | 1,5 s | 1 s |
| Dreno Sombrio, dano no alvo | 4,2 | 3,9 |
| Dreno Sombrio, cura | 6,5% | 5,4% |
| Dano da vocação | 1,12 | 1,07 |
| Força do Brakkar Fácil | −6 | −7 |

O total da Praga no alvo é o mesmo (9,6). O dano da vocação e a cura baixaram para nenhum trio passar de 1,35 vez o pior.
