# Novo Ashoria: desenho do jogo

Data: 25/12/2026. Situação: **aprovado pelo Igor em 25/12/2026**, com o caminho B. A etapa 1 foi construída em 25/12/2026 e abre em `/novo`. As etapas 2 e 3 ainda não existem. A animação da seção 8 foi refeita depois da aprovação, a pedido dele.

Referências: prévia clicável em `prototipo/`, fórmulas em `prototipo/balance.js`, simuladores em `prototipo/tools/`.

## 1. O que é e por quê

Um RPG idle de navegador, em pixel art, com progressão que não acaba. O jogador monta um grupo de 1 a 3 heróis, deixa caçando e volta para usar o que caiu: equipar, vender, desmontar ou fundir até chegar ao item celestial.

O projeto nasceu como "Tibia idle". O Igor quer aproveitar os monstros e a base, mas dar ao jogo identidade própria.

**Objetivos**
- Sempre existir um próximo passo: nível, skill, andar ou raridade.
- Todo item ter valor, do comum ao celestial.
- Três heróis ser o melhor, sem tornar um ou dois inviáveis.
- Funcionar com o jogo fechado e no celular.

**O que seria um fracasso, mesmo funcionando**
- O jogador poder alterar o próprio save. Hoje pode: um boneco nível 1 foi gravado como 1500, com 999 milhões de ouro.
- A mochila virar faxina.
- Alguém chegar ao topo na primeira semana.
- Perder fazer o jogador desistir.

**Fora da primeira versão:** mercado entre jogadores, guilda, PvP, compras com dinheiro real, aplicativo de celular.

## 2. O que já está decidido

Pelo Igor:
- Sete raridades: comum, incomum, raro, lendário, mítico, divino, celestial.
- De 1 a 3 heróis caçando ao mesmo tempo. O limite é 3.
- XP dividida entre quem caça, no estilo do Tibia. O trio chega a lugares mais fortes, e o solo continua viável.
- O balanceamento da prévia (seção 5).
- Reaproveitar os monstros. Ter fusão, hunts, bosses e profissões.

Todo o resto é proposta, e a seção 9 reúne as que mais merecem a sua conferência.

## 3. Caminhos de construção

| | A. Reformar o jogo atual | **B. Jogo novo sobre a base atual** | C. Começar do zero |
|---|---|---|---|
| **Como** | Trocar regras e telas aos poucos no código de hoje | Regras e telas novas no mesmo repositório, com as contas, o servidor e a arte atuais | Outra tecnologia, com motor de jogos e outro banco |
| **Ganha** | Nunca para de funcionar | Base limpa, sem trapaça, e o jogo antigo fica no ar até a troca | Liberdade total |
| **Perde** | Tudo supõe um boneco só: a tela tem 5.535 linhas em um arquivo, com 203 usos do personagem único | Combate e telas atuais não são aproveitados | Contas, servidor e tudo o que já funciona |
| **Risco** | Alto: cada mudança mexe em regra antiga | Baixo: o novo não toca no antigo | Alto: demora até ter algo jogável |

**Recomendo o B.** O combate, o save e as telas atuais teriam de ser reescritos em qualquer caminho, porque a mudança de um boneco para um grupo atinge todos. No B isso é feito uma vez, separado, e o resto continua útil.

**Fica:** login e contas, servidor Express, SQLite, arte dos 7 monstros, heróis, cenários e retratos, fórmula de XP por nível e curva das skills.
**Sai de uso após a troca:** `client/src/main.ts`, `combat.ts`, `player.ts`, `arena.ts`, o save enviado pelo navegador, stamina, bless, cap (peso) e prey.

## 4. Etapas

Cada etapa termina com o jogo funcionando e recebe um plano próprio. Só a etapa 1 está detalhada aqui; as outras ganham um desenho curto quando chegar a vez.

| Etapa | O que entra | O que o jogador sente |
|---|---|---|
| **1. O jogo jogável** | Heróis, grupo, 7 hunts, andares, itens, fusão, baú da ausência | "Dá para jogar todo dia" |
| **2. Bosses** | Boss a cada 10 andares, boss diário, monstros de gelo e sombra com fraquezas | "Tenho um alvo" |
| **3. Profissões** | Mineração, herbalismo, alquimia, ferraria, poções, efeito das skills secundárias | "Tudo que eu junto serve" |
| **4. Infinito** | Ascensão, refino com essência, ranking | "Nunca acaba" |
| **5. Mercado** | A decidir: jogadores vendendo entre si | "Meu item vale para os outros" |

A etapa 4 é necessária para o longo prazo: na simulação, o trio vai do andar 100 ao 118 entre o 2º e o 12º mês, e sem ela o fim do primeiro ano fica parado.

## 5. Regras da etapa 1

### Heróis
- Quatro classes, uma de cada por conta: Guerreiro, Arqueiro, Mago e Druida. O jogador escolhe a primeira.
- As outras são liberadas quando o herói mais forte chega aos níveis **8, 20 e 35**. O jogador escolhe a ordem.
- O herói novo entra no nível exigido, com a menor skill do grupo e equipamento comum.
- Quem não está caçando **treina a skill de ataque** de graça: 30 pontos por minuto, contra 24 de quem caça. Não ganha XP. Assim, ir sozinho também rende para os outros.
- A skill de ataque é a que conta no dano. As outras duas mostradas na prévia são decorativas, ficam escondidas na etapa 1 e ganham efeito na etapa 3.

### Fórmulas
| O quê | Fórmula |
|---|---|
| Dano por segundo | `(nível × 2 + skill × 3) × arma × classe` |
| Vida | `(150 + nível × 15) × média das armaduras × classe` |
| XP de cada herói | `XP do monstro × (1 + 0,20 × heróis extras) ÷ heróis na caça` |
| XP para o próximo nível | `50 × nível² − 150 × nível + 200` (Tibia, já usada) |
| Pontos para a próxima skill | `50 × 1,1^(skill − 10)` (já usada) |

**Começo acelerado:** a XP vale ×5 no nível 1 e cai aos poucos até ×1 no nível 10. Sem isso, o primeiro nível levaria 10 minutos; assim leva uns 3.

| Classe | Dano | Vida | Cura por segundo |
|---|---|---|---|
| Guerreiro | 1,02 | 1,45 | |
| Arqueiro | 1,10 | 1,15 | |
| Mago | 1,18 | 0,94 | |
| Druida | 0,98 | 0,98 | 2% da vida de quem está na frente |

Monstro no andar `n`:

| | Andar 1 | Por andar |
|---|---|---|
| Vida | 143 | × 1,06 |
| Ataque por segundo | 4,8 | × 1,06 |
| XP | 1,05 | × 1,06 |
| Ouro | 1 | × 1,04 |

### Caça
- Uma onda tem 3 monstros. O grupo ataca um por vez, e todos os vivos batem no herói da frente. Há 3 segundos entre ondas, e a vida volta cheia.
- Ordem da frente: Guerreiro, Arqueiro, Druida, Mago.
- Cada onda sorteia de −5% a +5% no dano do grupo, para que o limite não seja exato.
- Após 5 vitórias seguidas o grupo tenta o próximo andar. Se o herói da frente cai, volta um andar e precisa de 10 vitórias para tentar de novo. Não perde XP, item nem ouro. No andar 1, apenas repete.
- O jogador pode travar o grupo em um andar. Se recuar, o grupo volta a esse andar depois das 10 vitórias e não passa dele.
- O recorde é único por conta. Pode-se escolher qualquer andar até o recorde.

| Hunt | Monstro | Libera no recorde | XP | Ouro | Cai em dobro |
|---|---|---|---|---|---|
| Porão | Rato | 1 | ×1 | ×1 | Espada |
| Toca | Besouro | 10 | ×1,2 | ×0,6 | Arco |
| Raízes | Verme | 20 | ×0,7 | ×1,5 | Cajado |
| Caverna | Troll | 35 | ×1 | ×1 | Escudo |
| Acampamento | Orc | 50 | ×1,2 | ×0,6 | Elmo |
| Labirinto | Minotauro | 65 | ×0,7 | ×1,5 | Armadura |
| Covil | Dragão | 80 | ×1 | ×1 | Nenhum; dourados 2 vezes mais comuns |

A força depende só do andar. A hunt decide o que se ganha, então as primeiras nunca ficam inúteis. A divisão entre XP, equilibrada e ouro já existe no jogo atual.

- **Monstro dourado:** 1 em 2.000. Dá 10 vezes o ouro e um item garantido, incomum ou melhor. Gelo e sombra aparecem só como visual na etapa 1.

### Itens
- Seis tipos: espada, arco, cajado, escudo, elmo e armadura. Item é tipo mais raridade, e iguais empilham sem limite.
- Guerreiro usa espada, escudo, elmo e armadura. Arqueiro usa arco; Mago e Druida usam cajado; os três usam elmo e armadura.
- Chance de cair por monstro: `0,4% × 1,06^(andar − recorde)`. Perto do recorde cai cheio; em andar fácil cai pouco, para não compensar farmar o andar 1. O item do décimo abate da conta é garantido.

| | Comum | Incomum | Raro | Lendário | Mítico | Divino | Celestial |
|---|---|---|---|---|---|---|---|
| Força | ×1 | ×1,4 | ×2 | ×3 | ×4,5 | ×7 | ×11 |
| Chance entre os drops | 70% | 22% | 6,5% | 1,3% | 0,18% | 0,02% | só fusão |
| Venda (ouro) | 120 | 400 | 1.500 | 6.500 | 35 mil | 260 mil | 2,2 mi |
| Essência ao desmontar | 2 | 6 | 18 | 54 | 162 | 486 | 1.458 |

### Fusão
- Três iguais viram um da raridade seguinte. Chance: 100%, 90%, 75%, 55%, 35% e 20%.
- Se falhar, perde uma peça e a próxima tentativa daquela raridade ganha +10 pontos. O bônus zera quando dá certo.
- Cada tentativa custa em ouro 25% do preço de venda do resultado.
- Essência aumenta a chance: +5 pontos por `3^degrau` de essência, até +20. Comum é o degrau 0. A chance nunca passa de 100%.
- Existe "fundir tudo que der". Itens equipados nunca entram, e vender ou fundir lendário ou melhor pede confirmação.

### Ausência
- Com o jogo fechado, o grupo caça e treina por até **12 horas**, com as mesmas regras e o mesmo loot de quem está olhando. Depois para, até o jogador voltar. Não há stamina.
- Ao voltar, um baú mostra tempo, andares, níveis, ouro e itens, com os mais raros em destaque.

## 6. Ritmo esperado

Medido com o motor real (`tests/shared/player-bot.ts`): 21 jogadores simulados, com 14 horas de caça por dia. Valores do meio da lista; a sorte muda bastante os itens.

| Marco | Meta aprovada (trio) | Trio, medido | Meta aprovada (Mago) | Só o Mago, medido |
|---|---|---|---|---|
| Nível 8 | 1 hora | 1 hora | 1 hora | 1 hora |
| Nível 20 | 1 dia | 1 dia | 1 dia | 1,2 dia |
| Nível 50 | 7 dias | 6,7 dias | 7 dias | 8,4 dias |
| Nível 100 | 25 dias | 24 dias | 30 dias | 32 dias |
| Primeiro lendário | 15 horas | 9 horas | 17 horas | 7 horas |
| Primeiro divino | 11 dias | 10,5 dias | 16 dias | 9 dias |
| Primeiro celestial | 59 dias | 49 dias | 79 dias | 50 dias |

A primeira estimativa contava a média de cada tipo de item. O jogo real tem seis tipos, e o primeiro a dar sorte chega antes. Por isso a chance de queda baixou de 0,6% para 0,4%, e a XP do monstro subiu de 0,83 para 1,05. O Mago sozinho encontra itens raros antes da meta, porque um herói só precisa de menos peças.

Um celestial custa cerca de 3 milhões de ouro em taxas de fusão.

Se o jogo pronto fugir mais de 25% dessa tabela, ajusta-se a XP, a chance de drop e os pontos de skill, nunca as fórmulas de grupo já aprovadas.

## 7. Como funciona por dentro

**O servidor joga, o navegador mostra.** O navegador nunca envia save. Ele envia pedidos, como "fundir 3 espadas raras", e o servidor confere, calcula e devolve o estado.

- **Motor único** em `shared/`: funções puras em TypeScript, sem tela nem banco. `advance(estado, agora, sorteio)` joga onda por onda do último acerto até agora. É a mesma conta com o jogo aberto ou fechado.
- **Relógio do servidor.** Mudar a hora do computador não rende nada.
- **Toda ação avança o tempo antes** e grava em uma única transação. Repetir um pedido não duplica item.
- **A tela** pede atualização a cada 15 segundos e após cada ação. Ela anima a luta com as mesmas fórmulas; números de dano são visuais, e o resultado oficial vem do servidor.
- **Sem internet:** a tela avisa, pausa as ações e tenta de novo. O tempo não se perde.

| Pedido | Faz |
|---|---|
| `GET /api/game` | Avança e devolve o estado e o que aconteceu |
| `POST /api/game/chest` | Marca o baú da ausência como visto |
| `POST /api/game/start` | Cria o jogo com a primeira classe |
| `POST /api/game/unlock` | Libera o próximo herói |
| `POST /api/game/team` | Define de 1 a 3 heróis |
| `POST /api/game/hunt` | Escolhe hunt, andar e trava |
| `POST /api/game/equip` | Equipa um item, ou os melhores disponíveis |
| `POST /api/game/sell`, `/melt`, `/fuse` | Vende, desmonta e funde |

**Banco:** uma tabela nova, `games`, com uma linha por conta: estado em JSON, versão do formato, recorde e data do último acerto. Tabelas atuais não mudam.

**Bonecos antigos:** não passam para o jogo novo. São 5, e o mais avançado é um Mago nível 17. As 3 contas e os logins continuam valendo.

**Convivência:** o jogo novo nasce em `/novo`. Com a etapa 1 aprovada pelo Igor, ele assume `/` e o antigo vai para `/antigo`. Apagar o antigo é outra decisão.

**Tecnologia:** TypeScript, Express, SQLite e esbuild, como hoje. Tela sem framework, com um arquivo por aba. Testes com o `node:test`, que já vem no Node. O `better-sqlite3` precisa ser atualizado, porque a versão instalada não abre no Node 24 da máquina.

## 8. Tela e pronto

**Visual:** o da prévia, com as cores, a moldura, as letras e os ícones. A luta ocupa a largura toda, no alto, e fica sempre visível. As abas ficam embaixo dela.

**Animação:** visão lateral no estilo do Valor Idle, pedido do Igor. É só o estilo: cenários, bonecos e efeitos são nossos. O modelo é `prototipo/scene.js`.
- O grupo anda em fila para a direita e a câmera acompanha, com o fundo em três camadas de velocidades diferentes. Entre ondas há 3 segundos: 1,1 de comemoração e 1,9 de marcha.
- Os monstros entram pela direita e cercam o herói da frente. Guerreiro bate de perto; os outros atiram de trás.
- Cada acerto tem clarão, faíscas e número. O crítico (15%) mostra o golpe especial da classe, com nome e efeito maior. É só visual: a média de dano não muda.
- Monstro derrotado se desfaz, solta moedas, e o item cai com um facho na cor da raridade.
- Faixa no centro ao mudar de andar, recuar ou vencer. Barra de vida no topo para boss, na etapa 2.
- Quem pede menos movimento no sistema vê a luta sem tremor, sem partículas no ar e sem investidas. Na etapa 1 as abas são **Heróis**, **Mochila** e **Forja**; as outras só aparecem quando existirem. Textos em português, código em inglês, sem nomes nem arte do Tibia.

**A etapa 1 está pronta quando:**
1. Uma conta nova cria o primeiro herói, caça, recebe item, equipa e funde sem ajuda.
2. Fechar por 1 hora e voltar rende o mesmo que ficar 1 hora com o jogo aberto, fora a sorte.
3. Nenhum pedido ao servidor cria item, ouro ou nível. Inclui pedidos repetidos, quantidade negativa e item que não existe.
4. Os testes de balanceamento de 1, 2 e 3 heróis continuam passando.
5. A simulação feita com o motor real fica a até 25% da tabela da seção 6.
6. Voltar após 12 horas responde em menos de 1 segundo.
7. Tudo funciona em uma tela de 360 pixels de largura.
8. O jogo antigo continua abrindo.

**Animação refeita em 26/12/2026, a pedido do Igor:** heróis e monstros aparecem de lado, com folhas de 60 a 70 quadros feitas em `prototipo/tools/arte3d` (Go só desenha a arte; a luta roda em TypeScript, em `client/src/novo/scene.ts` e `magic.ts`). O passo da corrida acompanha a distância andada, o guerreiro corre até o alvo e encosta para bater, e cada magia tem desenho próprio. Isso substitui o modelo `prototipo/scene.js`. three.js, PixiJS e Phaser foram avaliados e não entraram: o ganho era pequeno para o peso, e ainda seria preciso modelar os bonecos.

**Fica a critério de quem constrói:** nomes internos, divisão dos arquivos, formato exato das respostas, detalhes de animação e textos curtos.

## 9. Escolhas minhas, aceitas com a aprovação

1. **Heróis liberados aos poucos**, nos níveis 8, 20 e 35, em vez dos quatro desde o início.
2. **Sem stamina.** O limite passa a ser 12 horas de ausência.
3. **Perder não custa nada além de tempo.** Saem a morte com perda de XP e as bless.
4. **Recomeço dos bonecos**, mantendo as contas.
5. **Hunts com vantagens diferentes**, em vez de cada uma ser só mais forte que a anterior.
6. **Fusão paga em ouro**, para o ouro ter uso desde o começo.
7. **Mercado por último**, e só se você quiser.

As regras gerais do `CLAUDE.md`, que ainda descrevem um "Tibia idle", serão atualizadas para este desenho no fim da etapa 1.

## 10. Vila e vocações (26/12/2026)

Pedido do Igor depois da etapa 1. Onde esta seção discorda da seção 5, vale esta. Os números são escolha minha, feita com os limites de balanceamento já aprovados, e esperam o teste dele.

**Vila.** É a tela inicial. O desenho é original: `prototipo/tools/arte3d` modela tudo em 3D e grava em pixel art, junto com as posições em `client/src/novo/village-layout.ts`. Cada prédio terá três fases; o benefício de cada uma ainda será decidido.

**Vocações.** Sete, uma de cada por conta. A primeira é escolhida; as outras chegam nos níveis 8, 20, 35, 50, 65 e 80.

| Vocação | Dano | Vida | Skills | Papel |
|---|---|---|---|---|
| Guerreiro | 1,02 | 1,25 | Ataque, Defesa | Tanque |
| Sacerdote | 1,00 | 0,98 | Cura, Bênção | Cura e fortalece |
| Mago | 1,05 | 0,94 | Fogo, Raio | Área ou alvo único |
| Druida | 1,00 | 1,05 | Luz, Terra | Alvo único ou área |
| Mago das Trevas | 1,05 | 0,90 | Escuridão | Área, com dreno de vida |
| Arqueiro | 0,85 | 1,10 | Arco | Área, lentidão e quebra de armadura |
| Besteiro (nome provisório) | 1,35 | 1,05 | Besta | Dano em um alvo |

**Fórmulas**

| O quê | Fórmula |
|---|---|
| Dano por segundo | `(nível × 2 + skill × 3) × arma × vocação × golpe × elemento` |
| Golpe | Raio e Luz 1,18; os outros 1 |
| Elemento | Fraqueza ×1,25; resistência ×0,75 |
| Área, em cada um dos outros monstros | Fogo, Terra e Arco 30%; Escuridão 20%; Ataque, Raio e Luz 12%; Besta e Cura 0 |
| Força dos apoios | `teto × skill ÷ (skill + 60)`: metade do teto na skill 60 |
| Tetos | Defesa −40% do golpe recebido (metade contra elementos); Cura 4% da vida por segundo; Bênção +20% de dano do grupo e −20% do golpe recebido |
| Arqueiro no grupo | Golpe recebido −10%; dano do grupo +8% |
| Mago das Trevas no grupo | Devolve 0,8% da vida por segundo a quem está na frente |

- As magias são automáticas. Quem tem dois elementos usa o que mais fere o monstro, contando a área.
- Os pontos de treino continuam 24 por minuto caçando e 30 na vila. São divididos entre as skills da vocação, ou vão todos para a skill em foco.
- Ordem da frente: Guerreiro, Arqueiro, Besteiro, Druida, Sacerdote, Mago, Mago das Trevas.
- Arqueiro e Besteiro dividem o item "Arco ou besta" até a etapa da economia.

| Hunt | Ataca com | Fraco a | Resiste a |
|---|---|---|---|
| Porão | Físico | | |
| Toca | Terra | Fogo | Terra |
| Raízes | Físico | Físico | Trevas |
| Caverna | Físico | Luz | Raio |
| Acampamento | Fogo | Trevas | Fogo |
| Labirinto | Raio | Terra | Luz |
| Covil | Fogo | Raio | Fogo |

**Ritmo medido** com 7 jogadores simulados: nível 100 em 22 dias (trio) e de 28 a 30 dias sozinho (Mago, Sacerdote, Mago das Trevas, Arqueiro e Besteiro).

**Próximas etapas:** poções e economia; hunts novas, com gelo; evolução dos prédios.

## 11. Interface e masmorras (26/12/2026)

Pedido do Igor. Onde esta seção discorda das anteriores, vale esta.

**Visual.** Ardósia escura com molduras de bronze, conforme `.claude/skills/ashoria_art_style_skill.md`. Os ícones saem das folhas de `docs/art-references` por `prototipo/tools/icons_cut.py`.

**Menu no alto**, sempre visível: Vila, Caçada, Masmorras, Heróis, Inventário, Forja, Alquimia e Templo. Chefes, Mercado e Ranking aparecem apagados, como "em breve". O perfil mostra conta, herói mais forte, nível e XP, e abre um resumo.

**Masmorras** (antes "Portão"). Entrar exige o nível do herói mais forte da conta, e não mais o andar recorde. Os níveis ficam perto de onde os jogadores simulados já estavam quando cada hunt abria. Quem já caça em um lugar pode continuar nele.

| Hunt | Monstro | Nível mínimo | Defesa |
|---|---|---|---|
| Porão | Rato | 1 | 0% |
| Toca | Besouro | 5 | 10% |
| Raízes | Verme | 10 | 5% |
| Caverna | Troll | 15 | 10% |
| Acampamento | Orc | 25 | 15% |
| Labirinto | Minotauro | 40 | 20% |
| Covil | Dragão | 60 | 25% |

**Defesa.** Bloqueia parte do dano: `dano × (1 − defesa)`. Quem tem defesa tem menos vida na mesma medida: `vida do andar × (1 − defesa)`. O tempo para derrubar cada monstro não muda, e a força continua dependendo só do andar.
