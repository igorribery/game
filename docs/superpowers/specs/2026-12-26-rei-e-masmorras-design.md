# Rei e masmorras: desenho da parte 1

Data: 26/12/2026. Situação: **aprovado pelo Igor; parte 1 construída em 26/12/2026**. Onde discordar de `2026-12-25-novo-ashoria-design.md`, vale este.

## 1. O que é e por quê

O jogador deixa de ser um dos heróis. Ele é o rei ou a rainha: anda pela vila, cuida do reino e manda o time lutar. A masmorra ganha começo, meio e chefe, e o time passa a ter de escolher entre lutar e treinar.

**Objetivos**
- O personagem que anda pela vila ser o jogador.
- Cada andar ter várias ondas e um chefe bem mais forte no final.
- Masmorra ou treino ser uma escolha, nunca os dois.
- Ver o time de qualquer ponto da vila, com opção de desligar a animação.
- Manter o ritmo de evolução já aprovado.

**Fora desta parte:** níveis da Base, Forja e Alquimia, materiais, itens por classe, refino e mercado. O que já foi decidido sobre eles está na seção 8.

**Seria um fracasso:** quem começa sozinho não vencer o primeiro andar, ou o time ficar parado sem o jogador perceber.

## 2. Caminhos

| | A. O andar vira a masmorra (escolhido) | B. Masmorras com fim |
|---|---|---|
| **Como** | As 7 masmorras continuam com andares sem fim. Cada andar passa a ter 5 ondas e um chefe | Cada masmorra tem um número fixo de fases e um único chefe final |
| **Ganha** | Sempre existe um próximo andar, e recordes e itens continuam valendo | Sensação de "zerei a masmorra" |
| **Perde** | O chefe volta a cada andar, mais forte | A progressão acaba, e o balanceamento teria de ser refeito |

O A foi proposto na conversa e o Igor não pediu mudança. A aprovação deste documento confirma a escolha.

## 3. O rei ou a rainha

- Quem começa escolhe rei ou rainha e um nome. Em seguida recruta o primeiro herói entre as 7 vocações.
- Não tem nível, vida nem equipamento, e não luta. É ele que anda pela vila, no lugar do primeiro herói.
- O 2º e o 3º herói continuam chegando quando o herói mais forte alcança os níveis 8 e 20. Na parte 2, quem libera passa a ser a Base.
- Os outros heróis continuam chegando nos níveis 35, 50, 65 e 80. O time tem no máximo 3.
- **Contas que já existem** mantêm heróis, itens e recorde. Na próxima entrada, só escolhem rei ou rainha e o nome.
- **Arte:** não existe desenho de rei nem de rainha. Até o Igor enviar uma imagem, entra um boneco provisório, feito a partir dos que já temos.

## 4. Masmorra ou treino

O time inteiro faz uma coisa por vez.

| | Masmorra | Treino na vila |
|---|---|---|
| XP, ouro e itens | Sim | Não |
| Skills | **Não sobem** (hoje sobem 24 pontos por minuto) | **35 pontos por minuto** (hoje 30) |

- **35 pontos** porque um dia com 14 horas de masmorra e 10 de treino rende quase o mesmo de hoje: 10 × 60 × 35 = 21.000 pontos, contra 14 × 60 × 24 = 20.160.
- Os heróis fora do time ficam na vila e treinam sempre.
- Na tela da luta há o botão **Sair da masmorra**. Em Masmorras, o botão **Entrar** leva o time de volta.
- Entrar começa o andar do início, com a vida cheia. Sair no meio mantém o que já foi ganho.
- Com o jogo fechado, o time continua no que estava fazendo por até 12 horas. O baú da volta mostra também as skills que subiram.

## 5. O andar

**4 a 6 ondas de 3 a 7 monstros e depois o chefe** (ver `2026-12-26-ondas-variadas-design.md`; no começo eram 5 ondas de 3). Há 3 segundos entre uma e outra.

- **A vida não volta entre as ondas.** Só a cura e o dreno durante a luta a recuperam. Ela volta cheia ao começar um andar, depois de vencer o chefe ou de cair.
- Venceu o chefe: sobe um andar. Com a trava ligada, repete o andar escolhido.
- Caiu: recomeça o andar e fica com o que ganhou nas ondas vencidas. Se cair 3 vezes seguidas, desce um andar e só tenta subir de novo depois de vencer 3 chefes.
- O recorde passa a contar os andares em que o chefe foi vencido.

| | Hoje | Novo |
|---|---|---|
| Vida do monstro | `143 × 1,06^(andar − 1)` | igual |
| Ataque do monstro, por segundo | `4,8 × 1,06^(andar − 1)` | `0,72 × 1,06^(andar − 1)` |
| Vida do chefe | | 6 monstros comuns |
| Ataque do chefe | | 4 monstros comuns |
| XP, ouro e chances de item do chefe | | 6 monstros comuns |

O ataque de cada monstro cai porque agora os golpes de seis lutas se somam na mesma vida.

**Medido em simulação**, com todas as formações de 1 e de 3 heróis:

| Momento | XP por segundo do trio, novo ÷ atual | Maior andar do trio, atual → novo |
|---|---|---|
| Nível 1 | 1,00 | 16 → 15 |
| Nível 10 | 1,00 | 28 → 27 |
| Nível 50 | 1,02 | 62 → 63 |
| Nível 120 | 1,03 | 89 → 90 |
| Nível 300 | 1,03 | 117 → 120 |

- Todas as vocações vencem o primeiro andar sozinhas no nível 1.
- No limite do trio, um andar dura de 1 minuto e 15 a 1 minuto e 40.
- **Cura:** sem a vida cheia a cada onda, o Sacerdote sozinho subia demais. O teto da cura baixou de 4% para 2% da vida por segundo. No nível 50 ele chega ao andar 52, contra 46 a 49 dos outros e 57 do trio mais fraco.
- **Começo:** como lutar não treina mais, o nível 8 levava 1 hora e meia. A XP inicial continua ×5 no nível 1, mas agora cai até ×1 no nível 20, e não mais no 10: `5 − 4 × (nível − 1) ÷ 19`.

**Monstros variados.** Cada masmorra tem um monstro principal e mistura companheiros entre os 7 que existem e as versões de gelo e sombra. A mistura é só visual: a força, a fraqueza e a defesa continuam sendo as da masmorra. O chefe é o monstro principal, bem maior, com barra de vida própria no alto e um aviso ao aparecer.

## 6. Telinha e modo energia

- Na vila, um quadro no canto inferior direito mostra o time ao vivo: lutando, com andar, onda e vida, ou treinando, com as skills subindo.
- Clicar no quadro abre a tela da luta ou a de treino. Um botão recolhe o quadro.
- **Modo energia:** desliga as animações da vila, da luta e do quadro. No lugar entram os números, atualizados a cada resposta do servidor. O progresso é o mesmo, porque quem joga é o servidor. A escolha fica guardada no navegador.

## 7. Por dentro e pronto

- `advance` passa a jogar uma luta por vez e guarda a onda e a vida atuais no estado. O resultado continua igual com o jogo aberto ou fechado.
- O estado vai para a versão 3, com conversão da versão 2.
- **Economia:** esta parte não cria moeda nem item novo e não retira nenhum. Materiais e consumo entram na parte 2.

**Está pronto quando:**
1. Uma conta nova cria o rei ou a rainha, recruta, entra em uma masmorra e vence um chefe sem ajuda.
2. Uma conta antiga abre com heróis, itens e recorde preservados.
3. A vida nunca sobe entre ondas sem cura.
4. O time nunca ganha XP e skill no mesmo período.
5. Fechar por 1 hora rende o mesmo que ficar 1 hora com o jogo aberto.
6. O modo energia não desenha nenhum quadro de animação, e o progresso continua.
7. Os testes de balanceamento e de ritmo passam, com o jogador simulado dividindo o dia entre masmorra e treino.
8. A vila com a telinha funciona em 360 pixels de largura.

**Fica a critério de quem constrói:** nomes internos, quais monstros se misturam em cada masmorra, tamanhos exatos e textos curtos.

## 8. Já decidido para a parte 2

O desenho está em `2026-12-26-forja-e-ouro-design.md`.

Pelo Igor:
- O rei trabalha em um lugar por vez, e a skill daquele lugar só sobe fazendo itens.
- Os níveis da Base, da Forja e da Alquimia liberam itens, poções e venenos para os heróis.
- Materiais e itens só vêm das masmorras. O jogo não vende nada disso.
- Economia liberal, que gira muito, com propósito para tudo e o menos pay to win possível.
- Cada item serve a uma classe só. O herói pode tirar o que usa.
- Refino de +1 a +7, com 1% a mais dos stats por nível.

Em aberto: os atributos dos itens, o que o refino gasta e o que acontece quando falha, como a Base sobe, já que ela não fabrica itens, e as regras do mercado entre jogadores.
