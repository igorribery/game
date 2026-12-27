# Balance Check: habilidades dos heróis

Data: 26/12/2026. Segunda rodada: só o Sacerdote fortalece o time, e cada herói tem uma passiva.

### Data Sources Analyzed
- `shared/abilities.ts`, `shared/passives.ts`, `shared/balance.ts`, `shared/combat.ts`, `shared/catalog.ts`
- Metas: `docs/superpowers/specs/*` e as faixas dos testes `tests/shared/balance.test.ts` e `pace-*.test.ts`
- `design/registry/entities.yaml` e `design/gdd/`: não existem neste projeto
- Simulação com o motor do jogo: as 6 duplas de cada vocação, nos 15 trios possíveis, contra 8 tipos de inimigo, em 2 fases (níveis 50 e 120)

### Health Summary: CONCERNS
Nenhuma meta de ritmo saiu da faixa e nenhuma escolha domina tudo. Há dois pontos para acompanhar: a dupla de XP do Guerreiro e o Pacto de Sangue.

### Outliers Detected
| Valor | Faixa esperada | Medido | Situação |
|---|---|---|---|
| Trio no nível 50 | cerca de 7 dias | 7,3 | dentro |
| Trio no nível 100 | cerca de 25 dias | 24,1 | dentro |
| Mago sozinho no nível 100 | 31 a 45 dias | 31,2 | dentro, mas perto do limite: a passiva o acelerou |
| Pior dupla comparada à melhor | sem meta escrita antes | 0,5 a 1,6 andar a menos, em média | não julgado contra meta; agora há um teste com limite de 5 |

### Degenerate Strategies Found
- Nenhuma dupla é a melhor em andar e em XP ao mesmo tempo, em todas as situações.
- Corte Giratório + Aura de Guerra é a melhor dupla de XP do Guerreiro em 93% dos casos, mesmo com a aura só nele. Para subir andar, a melhor é Corte Giratório + Aura de Ferro (84%).
- Trocar de habilidade no meio do andar não dá uso a mais: a que entra começa descarregada.

### Progression Analysis
Andar médio que cada dupla alcança. "Perde" é a distância média até a melhor dupla do mesmo caso.

| Vocação | Melhor para subir | Melhor para XP | Pior dupla para subir | Perde |
|---|---|---|---|---|
| Guerreiro | Corte + Aura de Ferro | Corte + Aura de Guerra | Aura de Guerra + Muralha | 0,8 |
| Sacerdote | Luz Curativa, com Ressurreição ou Égide | Julgamento + Ressurreição | Julgamento + Ressurreição | 1,5 |
| Mago | Relâmpago + Combustão | Meteoro + Corrente | Meteoro + Corrente | 1,0 |
| Druida | Nevasca + Terremoto | Lanças + Espinhos | Lanças + Espinhos | 1,3 |
| Mago das Trevas | Dreno + Maldição | Dreno + Praga | Praga + Pacto | 1,5 |
| Arqueiro | Flecha de Luz + Marca | Chuva + Flecha de Luz | Chuva + Rajada | 0,5 |
| Besteiro | Perfurante + Atordoante | Perfurante + Explosivo | Explosivo + Misericórdia | 1,1 |

Escolher as habilidades certas para a masmorra rende de 1,3 a 1,5 andar em média, e até 6 no melhor caso.

### Recommendations
| Prioridade | Ponto | Sugestão | Efeito |
|---|---|---|---|
| 1 | Pacto de Sangue nunca aumentou o andar máximo do trio | O custo já caiu de 5% para 3% da vida. Deixar como opção de XP | Mago das Trevas |
| 2 | Aura de Guerra quase obrigatória para XP | Acompanhar. Se incomodar, baixar de 70% para 60% | Menos XP nos trios com Guerreiro; não medido |
| 3 | Muralha Viva rende pouco para XP | Manter: é a escolha de quem está no limite | Guerreiro |

### Values That Need Attention
- Pacto de Sangue: +130% de dano próprio por 8 s, custo de 3% da vida.
- Aura de Guerra: +70% de dano só do Guerreiro por 8 s, recarga de 16 s.
- Última Defesa: 10%. Com 15%, o Guerreiro sozinho chegava perto demais do trio mais fraco no fim do jogo (6 andares; a regra é 7). Agora são 8.
- O pior trio de cada elemento fica de 8 a 18 andares atrás do melhor, e é sempre um trio sem Guerreiro nem Sacerdote. Vem de "quem aguenta é o tank", não das habilidades.

## Terceira rodada: recarga e lançamento em builds extremas

Pedido do Igor: peças, poções e passivas futuras não podem fazer uma magia sair a cada poucos segundos.

**O problema era real.** Menor tempo entre dois usos, com o Mago sozinho:

| Habilidade | Antes, no teto | Agora, no teto |
|---|---|---|
| Meteoro | 4,9 s | 11,7 s |
| Relâmpago | 1,0 s | 5,0 s |
| Combustão | 3,5 s | 6,0 s |
| Corrente de Raios | 2,0 s | 5,9 s |

Causas: teto de 40% na recarga e 50% no lançamento, e a passiva do Mago por fora dos dois.

**Regra nova, dentro da luta e para as 28 habilidades**
- Espera mínima = `recarga × 70%`. Lançamento mínimo = `lançamento × 65%`.
- Peças dão no máximo 20% e 25%. Sobram 10 pontos de cada para poções, prédios e passivas.
- Todo atributo respeita o teto dentro da fórmula, mesmo que uma fonte nova esqueça de somar direito.

**O que foi testado**
- Ritmo: as 6 duplas das 7 vocações, sem atributo, com tudo no teto e com tudo em 95%, nos andares 1, 20 e 60.
- Builds: nada, melhores peças, peças com poção de recarga, de crítico e de velocidade, e tudo no teto; em 3 fases (níveis 10, 120 e 300), sozinho com a melhor dupla e nos 35 trios.

| Medida, em todas as builds | Resultado |
|---|---|
| XP do melhor herói sozinho, comparada à do trio | até 87% (Mago, nível 300, com poção de crítico) |
| Melhor trio sobre o pior, em XP | ×1,13 a ×1,29 |
| Trios com cada vocação, sobre a média | 95% a 105% |
| Efeito permanente | nenhum: Égide até 42% do tempo, imunidade até 18%, atordoamento até 53% em um alvo |

**A acompanhar:** com todos os atributos no teto, o Sacerdote sozinho, com a melhor dupla, chega a 2 andares do trio mais fraco (117 e 119, nível 300). Vem da cura e das resistências, não da recarga. Conferir quando poções de defesa ou de cura forem criadas.
