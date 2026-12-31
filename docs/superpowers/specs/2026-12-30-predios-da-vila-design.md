# Prédios da vila

Data: 2026-12-30. Estado: **aprovado pelo Igor em 2026-12-30**, com a regra de ausência pedida por ele.

## Intenção
A vila começa pequena e cresce com o jogador. Evoluir um prédio é um gasto de ouro de longo prazo que
melhora só o que já acontece nele. Pedido do Igor: começar nos edifícios menores e gastar ouro e outras
coisas para subir.

## Objetivos
- Um gasto constante de ouro, material e essência, da primeira hora até depois do nível 250.
- Ver a vila mudar de cara.
- Bônus pequenos, que se sentem sem mudar o equilíbrio.

## O que não é
- Nada de espera: nem para construir, nem para forjar. Nada de limite de tempo com o jogo aberto.
- Nenhum bônus de ouro ou de chave. Com ouro, o prédio se pagaria sozinho.
- Nada à venda por dinheiro real, e nada na Loja.
- Fora desta etapa: vagas de anúncio do Depósito no mercado, visuais da vila e venenos.

## Regra
- 6 prédios, do nível 0 ao 10. **Todas as contas começam com tudo no nível 0, sem bônus** (mudança pedida pelo Igor em 2026-12-31).
- O desenho muda no nível **5** e no nível **8**. As três fases já existem em `predios.jpg`.
- Evoluir é na hora, um nível por vez, em qualquer ordem. Um prédio não depende do outro e nunca desce.
- O nível exigido é o do herói mais forte da conta, mesmo fora do time.

## Bônus
`bônus = valor por nível × nível do prédio`. No nível 0 não há bônus.

| Prédio | Por nível | Nível 10 |
|---|---|---|
| Masmorras | +1% de XP, e +1% na chance de material, extrato e peça pronta do capitão | +10% |
| Centro de Treinamento | +2% de pontos de maestria, com e sem varinha | +20% |
| Centro de Treinamento | XP para quem está fora do time: 20% no nível 0, +4% por nível | 60% |
| Forja | +1% da própria chance de fusão | +10% |
| Alquimia | 2% de chance de sair uma unidade a mais (lote de elixir ou poção), sem gastar mais | 20% |
| Templo | +1% de abates na conta que invoca os chefes | +10% |
| Depósito | +2% de essência ao desmontar | +20% |

### Fórmulas
- **XP:** `XP do monstro × parte do herói × começo × (1 + Poção de XP + Masmorras)`. Os dois **somam**: 50% + 10% = 60%.
- **XP do banco** (pedida pelo Igor em 2026-12-31): `XP dividida do time × começo × (1 + Masmorras) × (20% + 4% × nível do Centro de Treinamento)`.
  Só rende com o time na masmorra, sem contar poção, e para quando o herói chega a 70% do nível do mais forte. Não dá ouro nem item. É a única
  exceção à regra de que o nível 0 não dá bônus.
- **Material, extrato e peça do capitão:** `chance de hoje × (1 + Masmorras)`. Não muda a raridade sorteada, o prêmio
  dos bosses e chefes, o monstro dourado, o ouro nem a chave.
- **Maestria:** `pontos × (1 + Treinamento)`. A varinha gasta as mesmas cargas e rende mais. A previsão da Loja e do
  Treino usa a mesma conta.
- **Fusão:** `base × (1 + essência + skill da forja + Forja) + falhas`. O teto de 95% com falhas e a Garantia não mudam.
- **Alquimia:** um sorteio por unidade pronta. A unidade extra não dá pontos de alquimia.
- **Templo:** cada abate que conta soma `1 + Templo`.
- **Essência:** `desmonte × quantidade × (1 + Depósito)`. Vale só para desmontar, não para chefes.
- Abates e essência guardam a fração, e a tela mostra o número inteiro para baixo. Assim desmontar uma a uma rende
  o mesmo que desmontar todas juntas.

## Custo de cada evolução, por prédio

| Para o nível | Herói | Ouro | Material da família | Faixa | Essência |
|---|---|---|---|---|---|
| 1 | 1 | 3.000 | 100 | 1ª (nível 1) | – |
| 2 | 1 | 10.000 | 150 | 1ª (1) | – |
| 3 | 10 | 30.000 | 300 | 2ª (10) | – |
| 4 | 25 | 80.000 | 500 | 3ª (25) | – |
| **5** | 40 | 200.000 | 700 | 4ª (40) | 200 |
| 6 | 55 | 500.000 | 1.000 | 5ª (55) | – |
| 7 | 70 | 1.200.000 | 1.500 | 6ª (70) | – |
| **8** | 100 | 3.000.000 | 2.500 | 7ª (100) | 1.000 |
| 9 | 150 | 7.000.000 | 3.500 | 8ª (150) | – |
| 10 | 250 | 15.000.000 | 5.000 | 9ª (250) | 6.000 |
| **Total** | | **27.023.000** | **15.250** | | **7.200** |

| Prédio | Família |
|---|---|
| Masmorras | Osso |
| Centro de Treinamento | Couro |
| Forja | Metal |
| Alquimia | Gema |
| Templo | Tecido |
| Depósito | Madeira |

**Material de faixa mais alta também serve**, um por um. O jogo gasta primeiro o da faixa pedida e depois o
da faixa seguinte. Sem isso, uma conta forte teria de voltar às masmorras do começo.

## Forja na hora
- Fazer uma peça passa a ser imediato. Receitas, níveis exigidos e pontos de forja não mudam.
- A fila da Forja acaba. O que estiver nela quando a versão nova entrar **fica pronto e é entregue**, com os pontos.
- A Alquimia continua com fila e em minutos.
- **Consequência:** o rei só fica ocupado na Alquimia. A escolha de onde ele trabalha sai das telas, porque a Forja
  não o ocupa mais. A skill de cada lugar continua subindo só fazendo itens. Isso muda a regra "trabalha em um lugar
  do reino por vez" do `CLAUDE.md`, que será atualizada junto.

## Com o navegador fechado: 12 horas de masmorra, depois treino
Regra do Igor, corrigida por ele em 2026-12-30.
- Com o jogo aberto não há limite nenhum.
- Fechado, o time caça por até **12 horas** desde o último contato com o jogo. Aí sai sozinho e vai treinar.
- **Treino normal:** até **24 horas**, contadas de quando o treino da ausência começou (ao fechar, para quem já treinava, inclusive o herói fora do time).
- **Treino com varinha:** o herói que tem varinha em uso continua depois das 24 horas enquanto houver carga guardada
  dela, até **7 dias**. Vale por herói: a varinha de um não estende o treino dos outros.
- Passado isso, o herói para até o jogo ser aberto. Abrir o jogo recomeça todos os prazos.
- A luta que já começou termina antes da saída. A alquimia segue até a fila acabar.
- Na volta, o baú diz quanto tempo foi de masmorra e quanto de treino, e tem o botão **Voltar à masmorra**, que
  leva ao mesmo lugar e andar. Sem tocar nele, o time segue treinando.
- **Por que é bom:** conta abandonada para de render, o que protege o mercado que vem aí, e a varinha guardada ganha
  mais um uso: quem vai viajar compra estoque, e isso tira ouro do jogo.

## Na economia
- **Tira, para sempre:** até 162 milhões de ouro, 91.500 materiais e 43.200 de essência por conta.
- **Coloca:** até 10% mais material, extrato e peça de capitão, até 20% mais poção e essência de desmonte.
- Dá procura às seis famílias de material, por igual, em todas as faixas.

## Medido no jogador simulado
Trio com varinhas, 40 dias, média de 5 a 8 contas. A Alquimia e o Templo não entraram: o jogador simulado não
invoca chefes.

| | Nível 100 no dia | Nível no dia 40 | Força vencida no dia 40 |
|---|---|---|---|
| Hoje | 27,1 | 115 | 89,6 |
| XP, loot e treino no máximo desde o dia 1 (impossível no jogo) | 23,4 | 121 | 90,9 |
| Só a forja na hora | 27,6 | 114 | 89,6 |
| Prédios em primeiro lugar, sem receber os bônus | 23,6 | 127 | 90,1 |
| Prédios em primeiro lugar, com os bônus | 22,4 | 129 | 91,2 |

- Com a mesma rotina, os bônus adiantam o nível 100 em cerca de **5%**.
- As duas últimas linhas são mais rápidas que "Hoje" porque o jogador simulado muda de rotina: guarda material para
  os prédios, faz menos peças Míticas (2 a 5, contra 9) e passa mais tempo atrás de XP. Não é efeito do bônus.
- Quem põe os prédios em primeiro lugar tem todos no nível 6 no dia 40. Quem guarda ouro para peça Mítica fica
  no 4. **É ouro e material que seguram, não essência.** A escolha entre prédio, peça e varinha é a intenção.

### Depois de construído
Com os testes de ritmo do projeto (11 contas), o jogador simulado evoluindo os prédios, com os bônus da Alquimia e
do Depósito já dentro das contas. O Templo continua de fora, porque ele não invoca chefes.

| | Nível 50 no dia | Nível 100 no dia | Meta do nível 100 |
|---|---|---|---|
| Trio sem varinhas | 6,2 | 23,4 | 18,75 a 32,5 |
| Trio com varinhas | 6,2 | 24,1 | 19 a 30,5 |

Em 2026-12-31, com os prédios começando no nível 0 e os custos novos: trio com e sem varinhas chega ao nível 50 no dia 6,2 e ao 100 no dia 28,7 (antes, 27,6), dentro da meta.

O efeito da Alquimia sozinha não foi separado: só o conjunto foi medido.
Com 11 contas, os dois trios empatam: a varinha não adianta o nível 100, porque disputa o ouro com os prédios.

## Telas
**Construções** substitui a tela Templo no menu. Um quadro por prédio:

```
┌ Forja ─────────────── nível 4 / 10 ┐
│  [desenho da fase]   Oficina       │
│  Fusão            +4%  ›  +5%      │
│  Herói 40   Ouro 30.000            │
│  Metal 120 / 300   Essência 100    │
│  [ Evoluir ]      Muda no nível 5  │
└────────────────────────────────────┘
```

- O que falta aparece em vermelho, como na receita da Forja. O botão fica apagado e diz o que falta.
- No nível 10: só o desenho, o bônus e "Máximo".
- Cabe sem rolar a página a partir de 1100 px. Regra vira quadro com número, não frase pequena.
- **Mapa da Vila:** cada prédio aparece na fase dele, com o nível na placa. Tocar no prédio leva aonde leva hoje;
  o Templo leva a Construções.
- **Forja:** o quadro da fila sai e fica só a skill do rei. O botão Criar entrega na hora e mostra o que saiu.
- Masmorras, Treino, Forja, Alquimia, Chefes e desmonte mostram os números já com o bônus.

## Caminhos pensados

| | Ganha | Perde |
|---|---|---|
| **10 níveis e 3 desenhos (escolhido)** | Uma meta por faixa de nível, usa a arte pronta | Níveis sem mudança visual |
| 3 níveis, um por desenho | Mais simples | Só 2 evoluções por prédio, degraus grandes |
| Níveis sem fim | Gasto eterno | Bônus sem teto, ou níveis que não dão nada |

## Decidido pelo Igor
com o navegador fechado, 12 horas de masmorra e depois treino de 24 horas, ou até 7 dias com varinha; começar no menor; gastar ouro e outras coisas; XP e loot nas Masmorras; Depósito sem bônus de tempo; forja sem horas
de espera; os bônus, as famílias e os custos acima, aprovados na conversa.

## Escolhas minhas, para conferir
- O bônus de loot não vale para ouro, chave, bosses, chefes e monstro dourado.
- O extra da Alquimia não dá pontos de alquimia.
- A fila da Forja é entregue na mudança de versão.
- O rei deixa de escolher lugar.
- Os prazos contam do último contato, o do treino começa quando a masmorra acaba, e o time só volta à masmorra quando o jogador manda.
- Evoluir pede confirmação a partir do nível 6, porque gasta 500 mil de ouro ou mais.

## Por dentro
- Regras em `shared/buildings.ts`: níveis, custos, bônus e a ação de evoluir. O servidor confere tudo.
- Jogo gravado nas versões 21 (prédios em 1), 22 (fila da Forja entregue) e 23 (baú sem o limite antigo). Níveis, peças, ouro, material e essência não mudam.
- **Arte:** hoje os prédios estão pintados dentro de `mapa.jpg`. O mapa passa a ter só o chão, e cada prédio vira um
  desenho por fase, saído do mesmo `arte3d`. O chão ocupado e a área de toque passam a ser por fase, para um prédio
  pequeno não ter parede invisível. As portas não mudam de lugar.

## Testes
- Cada custo, nível exigido, falta de recurso e o nível 10.
- Material de faixa alta só é gasto depois do da faixa pedida.
- Pedido repetido não evolui duas vezes.
- XP soma com a Poção de XP; ouro e chave não mudam com o prédio.
- Desmontar uma a uma rende o mesmo que todas juntas.
- Fila antiga da Forja entregue na mudança de versão.
- 12 horas de masmorra, 24 de treino normal e até 7 dias com varinha. Um ano fora em menos de 1 segundo.
- Abrir o jogo no meio recomeça os prazos.
- Ritmo: o jogador simulado passa a evoluir prédios, e as metas de dias são medidas de novo.
