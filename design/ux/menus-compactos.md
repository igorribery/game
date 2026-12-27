# UX: menus compactos com 8 espaços de equipamento

> **Status**: construído e publicado em 2026-12-26; revisão em `production/ui/menus-compactos/review-ux-designer.md`. Layout aprovado por Igor (prints). Os estados que os prints não mostram foram decididos aqui e valem até ele dizer o contrário.
> **Data**: 2026-12-26 · **Entrada**: mouse, teclado e toque · **Texto**: português, direto no código
> **Fonte do visual**: `prototipo/layout-novo/prints/` e `prototipo/layout-novo/estilo.css` (cores, tamanhos, classes). Aqui só entra o que falta neles ou os corrige.

## 1. Objetivo

- Em janela de 1100 px ou mais, toda tela principal cabe **sem rolar a página**. Só listas internas rolam.
- Letras menores e área de jogo maior. Todo item do menu tem ícone.
- Nenhuma função de hoje se perde.

**O que saiu do lugar**

| Hoje | Agora |
|---|---|
| Título + menu em duas linhas, com "Aventura/Heróis/Comércio" | Uma barra; traços verticais separam os grupos |
| Cabeçalho de cada tela (ícone, frase, "Voltar à vila") | Título no cabeçalho da caixa; voltar é o item Vila ou Esc; a frase sai |
| Botão "Modo energia" e "Sair" no topo | Diálogo do perfil |
| Fichas de todos os heróis empilhadas | Lista + um herói por vez |
| Faixa de aviso que empurra a tela | Aviso flutuante (seção 2) |
| Peças separadas por classe | Grade única com filtros |

## 2. Peças comuns

**Barra do topo** (54 px; 50 px no notebook): logo, menu, ouro, essência, retrato.
- Ordem: Vila, Caçada, Masmorras, Chefes | Heróis, Inventário, Forja, Alquimia, Templo | Loja, Mercado, Ranking. A Loja usa o ícone do baú, como no print.
- Tela atual: fundo `#43351d`, linha dourada embaixo e `aria-current="page"`.
- Chefes, Mercado e Ranking: desabilitados, com `title` e `aria-label` "…, em breve".
- **Correção do protótipo:** a barra larga precisa de uns 1660 px, e mais com números grandes. Usar a barra compacta (ícone sobre o nome, sem nome do rei) até **1800 px** de largura. O resto da tela segue o corte de 1500 px.
- Ouro e essência: número completo até 10 milhões, depois curto (`whole()`). Têm `title` e nome para leitor de tela.
- Nome do rei: até 120 px, com reticências. O retrato abre o perfil.
- Antes de entrar no jogo: só o logo e, na criação do rei e na escolha da vocação, "Sair".

**Caixa** `.box`: cabeçalho de 38/32 px, corpo `.in`. **Botões**: 32/28 px, pequenos 26 px. No máximo uma ação dourada por grupo; filtro ou opção ativa também fica dourada e tem `aria-pressed`.

**Espaço** `.slot`: 66 px (52 no notebook). Borda = cor da raridade, nível no canto de cima, quantidade no de baixo.

| Estado do espaço | Aparência |
|---|---|
| Escolhido | contorno dourado de 2 px |
| Vazio | borda tracejada, desenho da peça comum a 18%, sem nível |
| Duas mãos | tracejado, arma apagada, texto "2 mãos"; é um `<div>`, sem clique nem foco |
| Foco do teclado | contorno **branco** de 2 px, para não se confundir com o escolhido |

**Aviso** (`#message`, `role="status"`): flutua logo abaixo da barra, no centro, até 560 px de largura. Não move o layout nem bloqueia cliques. Verde ou neutro some em 5 s; erro, em 8 s. Um aviso novo troca o anterior.

**Sem conexão**: faixa de 28 px entre a barra e a tela; a área de baixo encolhe, sem rolagem.

**Rolagem interna**: a posição tem que sobreviver às atualizações do servidor. Hoje `paint()` só guarda a rolagem da raiz; cada lista que rola precisa ser a própria raiz do `paint` ou ter a posição guardada.

**Diálogos**: caixa de até 480 px (100% menos 20 px no celular), altura máxima da janela menos 48 px. O corpo rola e os botões ficam fixos embaixo. Esc fecha; o foco volta ao botão que abriu.

## 3. Heróis

Colunas: 236 px | mínimo 440 px | resto (notebook: 186 | 380 | resto).

**Lista** (7 linhas de altura igual, sempre as 7 classes na ordem do print)
- Linha: retrato, nome, "Nível N", etiqueta "Time". Nome longo quebra em 2 linhas, nunca corta.
- Rodapé fixo da caixa: "Vence até o andar **38**" e "Cada um recebe **45%** da XP". Valem para o time e a masmorra atuais.
- **Sem herói ainda**: retrato apagado e "Chega no nível 20" (o nível do próximo herói; é o mesmo em todas as que faltam).
- **Já dá para chamar**: retrato normal e etiqueta dourada "Chamar".
- Abre no último herói visto; na primeira vez, no primeiro do time. Clicar em um herói na Vila abre aqui já nele.

**Herói**, de cima para baixo: XP, boneco, 4 números, peça escolhida, botões. O boneco ocupa a altura que sobra.
- Coluna esquerda: capacete, armadura, calças, botas. Direita: arma, escudo ou orbe, anel, acessório.
- Guerreiro: "Escudo". Mago, Druida, Mago das Trevas e Sacerdote: "Orbe". Arqueiro e Besteiro: "2 mãos" (o print de notebook mostra "Escudo" por engano).
- Números: Dano, Vida, Usa, Protege de. O rótulo do dano informa a reação do monstro atual: "Dano, na fraqueza", "Dano, resiste" ou "Dano, imune".
- **Peça escolhida**: altura fixa de 3 linhas; se passar, rola dentro. Começa na arma.

| Escolha | O que mostra | Botão |
|---|---|---|
| Peça vestida | nome, raridade por escrito, nível, força (Dano ou Vida ×N) e atributos | Tirar |
| Espaço vazio | "Capacete: vazio. Conta como ×0,7 e não dá atributos." | Ver peças (filtra a grade) |
| Peça da grade | o mesmo, com ▲ ganho, ▼ perda ou "igual" contra a que está em uso | Equipar |
| Peça de nível alto | igual, com "Exige nível 25. Está no 10." | nenhum |

- Tirar uma peça que o herói não poderia vestir de novo pede confirmação, como hoje.
- **Botão do time**: "Tirar do time"; "Levar" se há vaga; "Levar no lugar de…" com 3 no time. Único herói do time: desabilitado, com "O time precisa de 1 herói" ao lado.
- **Trocar**: diálogo com os 3 do time (retrato, nome, nível e o que cada um protege). Um clique troca e fecha. Se o time estiver na masmorra, avisa "O andar recomeça da onda 1."
- **Equipar os melhores** vale para **todos** os heróis; dizer isso no `title` e no `aria-label`.

**Habilidades**: primeiro a passiva (ícone, nome, "Passiva, sempre ativa" e o que ela vale), sem moldura nem botões. Em janela baixa, só os números dela. Depois as 4 habilidades do herói, uma por linha: ícone, nome, maestria que a fortalece, o que faz e os números de agora (dano, duração, recarga, lançamento). As 2 em uso têm moldura dourada.
- Botões "1" e "2": põem a habilidade naquele lugar. Se ela já está no outro, as duas trocam. O `title` e o `aria-label` dizem qual sai.
- No meio de um andar, a que entra começa descarregada.
- Cabeçalho, à direita: "1 passiva, e leva 2 das 4".

As skills treinadas saíram daqui em 26/12/2026: agora se chamam **maestrias** e ficam na tela Treino (seção 3.1).

**Atributos das peças**: rola dentro da caixa e **não pode aumentar a linha**: quem define a altura é a caixa de Habilidades (usar `contain:size` na lista). Vazio: "Nenhuma peça com atributos."

**Peças de [classe]**: abas Todas, Arma, Capacete, Armadura, Calças, Botas, Escudo/Orbe (não existe para Arqueiro e Besteiro), Anel, Acessório. A grade rola.
- Ordem: raridade, depois nível, do maior para o menor. Clicar escolhe a peça; nada é equipado sem o botão.
- Vazio: "Nenhuma peça guardada. Faça na Forja ou cace nas masmorras." Aba vazia: "Nenhuma peça deste tipo."

**Classe sem herói escolhida**: silhueta sem espaços; no lugar dos números, o papel dela e do que protege; as 4 habilidades sem números nem botões. Embaixo, "Chamar Mago" ou "Chega no nível 20. O seu mais forte está no 12."

## 3.1 Treino

Uma caixa, com um cartão por herói recrutado (até 7). No cabeçalho, à direita: o que o time está fazendo e o botão "Trazer para treinar" ou "Voltar à masmorra".
- Cartão: retrato, nome, nível e "Treinando na vila" ou "Na masmorra: ganha XP, não treina". Depois, uma linha por maestria, com nome, nível, barra e efeito (Defesa e Resistência também dizem "Agora segura N%").
- "Focar"/"Focada": clicar na focada volta a dividir o treino. Não aparece quando a maestria não tem com quem dividir.
- "Varinha"/"Com varinha": só aparece se houver cargas. Clicar na ativa guarda a varinha.
- Linha final: "**120** cargas, 2 h de treino. Treinando Fogo." Sem cargas: "Sem varinha de treino." e o botão "Ir à loja".
- Os cartões rolam dentro da caixa em janelas baixas.

## 4. Inventário

Colunas: 1,15 | 1 | 340 px (notebook: 1,3 | 1 | 270 px).

**Equipado**: 7 linhas por 8 colunas, na ordem do print (arma, escudo/orbe, capacete, armadura, calças, botas, anel, acessório).
- **Correção do protótipo**: coluna do nome com 124 px (112 no notebook, nome em 12 px) e retrato com `flex:none`. Hoje "Sacerdote" entra por baixo do espaço. "Escudo/Orbe" quebra em 2 linhas.
- Classe sem herói: linha apagada, com "Chega no nível 20" no lugar dos espaços.
- Clicar em um espaço mostra a peça em "Peça escolhida".

**Peças guardadas**
- "Todas" limpa os filtros. "Vocação" e "Espaço" são `<select>` com cara de botão; os dois se somam e ficam dourados quando ativos.
- Mesma ordem da grade de Heróis. Só a grade rola; o quadro de baixo fica fixo.
- Vazio: "Nenhuma peça guardada. Junte material nas masmorras e faça a primeira na Forja." Filtro vazio: "Nenhuma peça com esse filtro."
- Quadro de baixo, com no máximo 2 linhas visíveis: abas **Materiais**, **Elixires** e **Varinhas**; as duas últimas só aparecem se houver estoque. Material zerado fica apagado. O uso vai no `title` e no `aria-label`; no celular, por escrito.
- Elixir mostra grau, "até o andar N" e doses. Varinha mostra nome, cargas e quantidade.

**Peça escolhida**

| Estado | Conteúdo |
|---|---|
| Nada escolhido | "Escolha uma peça para equipar, vender ou desmontar." Nada é escolhido sozinho |
| Guardada | ficha com comparação; Equipar; Levar à forja; Quantidade e Todas; Vender; Desmontar |
| Vestida | ficha e só "Tirar" |
| Espaço vazio | "Vazio" e "Ver peças" (liga os dois filtros) |
| Igual à vestida | Equipar desabilitado: "Já está usando" |
| Herói não serve | no lugar de Equipar: "Exige nível 25…" ou "Só Druida usa, e ainda não foi recrutado." |
| Celestial | sem "Levar à forja" |

- Vender e Desmontar mostram o que rendem, e mudam enquanto se digita: "Vender por 24 de ouro", "Desmontar: 18 de essência, 6 de pele". O botão cresce até 2 linhas.
- De Lendário para cima, vender e desmontar pedem confirmação.
- Quando a pilha acaba, a caixa volta a "nada escolhido". A escolha e a quantidade não passam para outra peça.

## 5. Masmorras

Colunas: 1,15 | 1. À esquerda, 7 faixas de nível (do 1 ao 80) com 4 cartões. À direita, a ficha.

**Cartões**: nome, tipo, elementos das alas, monstro e "Aqui" (só se o time estiver caçando lá).
- Fechada: apagada, mas **clicável**, para ver a ficha. `aria-label` inclui "fechada, exige nível 20".
- Filtro: os outros cartões somem, e os que ficam **não mudam de lugar**.
- Janela com menos de 700 px de altura: "Aqui" vai para a linha do tipo.

**Ficha**: faixa de 150/104 px, corpo que rola e rodapé fixo.
- Faixa: nome, tipo, nível, XP, ouro, material e a frase do tipo.
- Alas: monstro, andares, fraco a, imune ou resiste a, quem protege. A do andar escolhido fica marcada. Em 12 px sob os andares: "Em área: Rugido, 30% do ataque (resistência)" e, se for o caso, "Não causa dano aqui: Guerreiro".
- Quem protege: "No time: recebe ×0,7", "Fora do time: recebe ×1,5" ou "Não recrutado: recebe ×1,5".
- "Andar N", com dois botões:
  - **Monstros**: uma linha por função que aparece no andar, mais chefe e dourado, com a descrição da função. Chefe e dourado dizem o nível da peça pronta que soltam.
  - **Ondas**: "Onda 1: 3× Besouro comum…". No fim, as regras de hoje (a vida não volta entre as ondas, quanto os monstros crescem, para que serve o material).
- Rodapé: "Seu time vence até o andar 38, com elixir" (ou "ainda não vence aqui"), campo Andar, "de 1 a 17" e Entrar.
- Masmorra de XP ganha uma linha acima do rodapé: verde, "Elixir de grau 2: 40 doses, cerca de 12 por hora"; vermelha, "Sem elixir para o andar 16: metade do dano. Faça o grau 2 na Alquimia."
- Fechada: no lugar do campo e do botão, "Exige um herói no nível 20. O seu mais forte está no 10."
- Já está nesse andar: o botão vira "Ver a caçada".
- Digitar o andar atualiza alas, monstros e ondas na hora. Enter confirma e abre a Caçada.

## 6. Caçada

O canvas ocupa tudo entre a barra e o painel de baixo (cerca de 118 px).
- A largura visível em pontos passa a seguir a proporção da área: `480 × largura ÷ altura`, entre 520 e 1704. Nada estica nem ganha faixa preta.
- O quadro do canto esquerdo passa a ser HTML. O canvas deixa de desenhar o dele nesta tela, mas mantém barra do chefe, dano/s, nomes e números.
- A barra do chefe desce para baixo dos quadros quando o canvas tiver menos de 1400 pontos, para não encostar nos controles.

**Quadro esquerdo**: masmorra; "Andar 41 · onda 3 de 5" (ou "chefe"); e, em 12 px, a situação: "Vença o chefe para subir", "O grupo fica no andar 41" ou "O grupo desceu. 1 de 3 chefes para subir". Soma "Caiu 2 de 3 vezes seguidas" quando houver, e o recorde.
- Ar pesado sem elixir: faixa vermelha logo abaixo, "Sem elixir para o andar 41: metade do dano".

**Quadro direito**: Andar, Ir, Travar, Trocar de masmorra, Sair. Travado: botão dourado "Travado". Andar inválido: o servidor recusa e o aviso explica.

**Painel de baixo**: 3 heróis, elementos, acontecimentos.
- Herói: retrato, nome, nível, vida, XP e "Vida 399 de 540". A vida segue a luta encenada; atualizar só a barra e o texto, no máximo 4 vezes por segundo. Caído: retrato cinza e "Caiu".
- Time com 1 ou 2 heróis: o lugar que sobra vira "Espaço livre", que abre Heróis.
- Elementos: "Agora: Orc, fraco a Fogo" e "No andar 46: Esqueleto, fraco a Luz". Cada um diz quem protege: "Druida protege (×0,7)" ou "sem Druida (×1,5)".
- Acontecimentos: até 12, com o mais novo em cima; rola dentro. Vazio: "Nada de novo por enquanto." Não anunciar cada linha no leitor de tela.

| Estado | Área da luta | Quadro direito |
|---|---|---|
| Treinando | os heróis e as skills que sobem | "Entrar: Toca" e "Escolher outra masmorra" |
| Modo energia | onda e vida em números, sobre o cenário parado | igual |

## 7. Forja (sem print)

Colunas: 1,1 | 1 | 340 px (notebook: 300 px).

1. **Peça**. Cabeçalho: Fazer | Fundir.
   - 7 vocações (retrato de 44 px e nome; não recrutada fica apagada, mas clicável).
   - Espaços na ordem do boneco: 8, ou 7 para Arqueiro e Besteiro. Mostra quantas há guardadas.
   - Nível (1, 10, 25, 40, 55, 70, 100) e raridade (4 para fazer, 6 para fundir). Nível que ninguém alcançou fica apagado, mas clicável.
   - Embaixo: a ficha da peça comparada com a que o herói usa.
2. **Receita** (Fazer): material e ouro "tem / precisa", onde cada material cai, tempo, pontos, Quantidade, Máximo e Fazer. O que falta aparece em vermelho e por escrito ao lado do botão. Nota: "De Mítico para cima, só fundindo."
   **Fusão** (Fundir): 3 espaços › resultado; chance em destaque e bônus das falhas; custo em ouro e escamas; essência (sem, +5% a +20%, com o preço); "Fundir 3" e "Fundir tudo que der" (desabilitado com essência). Nota: se falhar, perde 1 das 3. De Lendário para cima, confirma.
3. **Forja, nível N**: barra da skill, onde o rei está, fila (até 10 pedidos, rola) e "Trabalhar aqui agora" quando ele está em outro lugar e há fila.
   - Pedido: desenho, nome, quantidade, tempo e Cancelar. O primeiro mostra relógio e barra.
   - Vazia: "Nada na fila. O material e o ouro saem quando você manda fazer."

- Trocar de peça zera quantidade e essência. "Levar à forja" abre em Fundir com a peça certa.
- Resultado da fusão: o resultado pula ou a fileira treme, e o aviso diz por escrito.

## 8. Alquimia (sem print)

Mesmas colunas da Forja.
1. **Elixir de Proteção**: uma frase sobre o ar pesado e a lista de graus (rola): grau, "até o andar N", doses ou "nível 5" se fechado. Abre no grau do andar atual, com a marca "Do seu andar".
2. **Receita do grau N**: doses e quanto duram de caçada, e a mesma receita da Forja em "Lotes de 10 doses".
3. **Alquimia, nível N**: igual à fila da Forja.

## 9. Templo (sem print)

Uma caixa, com 6 prédios em 3 × 2 (2 colunas no tablet, 1 no celular). Cada um mostra o nome e as 3 fases, imagem sobre nome. Frase no topo: as evoluções ainda não estão abertas. Sem botões.

## 10. Loja (sem print)

Uma caixa. Cabeçalho: "Comprar de" 1 | 5 | 10 "por vez". Uma linha por herói recrutado (até 7): herói e cargas, depois 3 ofertas lado a lado.
- Oferta: varinha, nome, cargas e tempo, "Fogo iria de 49 para 53", "Tem N" e o preço no botão. Sem ouro: botão desabilitado.
- Compra de mais da metade do ouro pede confirmação, com o título "Confirmar compra" (hoje diz "Peça valiosa").
- Rodapé: "A loja não compra de volta. Escolha a maestria em Treino." e "Ir para Treino".

## 11. Vila (sem print)

Mantém o desenho escolhido em `interface-novo-ashoria.md`: grupo | mapa | caçada, agora em `.box`.
- O mapa ganha a altura que o menu liberou: `altura da janela − barra − margens`, com laterais de no mínimo 200 px.
- **Grupo**: o rei, o que ele faz e o relógio (abre a oficina); o time com nível e XP (abre o herói).
- **Quadro ao vivo**: luta ou treino, "Ver a caçada"/"Ver o treino", "Sair da masmorra"/"Ir para a masmorra" e Recolher/Abrir. Mínimo de 320 px, sobre o canto de baixo do mapa, como hoje.
- Seguem iguais: placas, "Entrar: Forja", andar com setas, WASD ou clique, tecla E, "trabalhando" na placa, dia e noite, mapa parado no modo energia.

## 12. Entrada e diálogos (sem print)

- **Carregando**: texto no centro.
- **Entrar/Criar conta**: caixa de 400 px no centro. Erro dentro da caixa, acima do botão; o que foi digitado fica.
- **Quem governa**: caixa de até 640 px; Rei | Rainha, nome (2 a 16 letras ou números), "Assumir o trono".
- **Primeiro herói**: lista das 7 vocações à esquerda (como em Heróis) e a ficha à direita: boneco, papel, 3 barras, magias, "Recrutar Guerreiro". Cabe sem rolar.
- **Perfil**: retrato, nome, recorde, abates, heróis, time, mais forte; **Modo energia** (ligado ou desligado, "Desliga as animações. O progresso não muda."); Fechar; Sair da conta.
- **Enquanto você esteve fora**: o mesmo resumo de hoje. As peças rolam com o corpo; "Guardar tudo" fica sempre visível. Esc faz o mesmo que o botão.
- **Confirmar**: o foco começa em "Voltar".

## 13. Tamanhos de tela

| | Grande | Notebook | Tablet e celular |
|---|---|---|---|
| Quando | acima de 1500 × 820 | 1100 a 1500 de largura, ou até 820 de altura | menos de 1100 de largura |
| Referência | 1920 × 930 | 1366 × 720 | 375 × 667 |
| Espaço / letra | 66 / 14 px | 52 / 13 px | 52 / 14 px |
| Página | não rola | não rola | rola só para baixo |

- **Altura mínima de 620 px** nos dois primeiros. Abaixo disso a página rola, em vez de amassar o boneco.
- **Menos de 1100 px**: botões, campos, abas e espaços com 40 px ou mais; caixas em uma coluna, na ordem da tela, sem rolagem interna, exceto a fila e os acontecimentos.
  - Barra: logo, ouro, essência e retrato rolam com a página. O menu fica preso no alto (56 px), rola de lado e mostra o item atual.
  - Heróis: a lista vira uma faixa de 7 retratos com nível e "Time" embaixo.
  - Inventário: nome do herói em cima dos 8 espaços. Escolher uma peça leva até "Peça escolhida".
  - Masmorras: "Nível N" e cartões em 2 colunas; escolher leva até a ficha; o rodapé fica preso embaixo dela. Nas tabelas, cada monstro vira nome em cima e números embaixo.
  - Caçada: luta em cima, depois controles, heróis, elementos e acontecimentos.
  - Forja, Alquimia, Loja: uma coluna; na Loja, uma oferta por linha.

## 14. Acessibilidade (suposição: nível básico)

O projeto não tem nível definido. Esta tela assume:
- Tudo se faz só com teclado. A ordem do foco segue a leitura; o foco sempre aparece.
- Escolher uma peça **com o teclado** leva o foco ao botão principal dela; depois de equipar, tirar, vender ou desmontar, o foco volta para a grade. Com mouse o foco não pula.
- Trocar de tela põe o foco no título da tela, que fica escondido na Caçada. Esc fecha o diálogo aberto; sem diálogo, volta à Vila.
- Cada espaço diz: lugar, nome, raridade, nível e quantidade. Ex.: "Capacete: Elmo Aberto, Incomum, nível 1".
- Raridade sempre por escrito na ficha; ganho e perda com ▲ e ▼; time com a palavra "Time".
- Contraste de 4,5:1 nos textos e letra mínima de 12 px. Alvo mínimo de 24 px no computador.
- `prefers-reduced-motion` e Modo energia: boneco parado, sem pulo, tremor nem rolagem suave.

## 15. Lista de conferência

Em 1920×930 e 1366×720:
- [ ] Nenhuma das 9 telas rola a página (`scrollHeight <= innerHeight`), com 7 heróis, 60 pilhas de peças e 10 pedidos na fila.
- [ ] Em 1100, 1501, 1700 e 1800 px de largura, nada da barra se sobrepõe ou corta, com 9.999.999 de ouro.
- [ ] Boneco com 8 lugares na ordem certa. Guerreiro: Escudo. Mago: Orbe. Arqueiro: "2 mãos", sem clique nem foco.
- [ ] Rolar a grade de peças e esperar uma atualização do servidor: a posição não muda.
- [ ] Peça com atributos que somam 12 linhas: a caixa de Atributos rola e a de Habilidades não cresce.
- [ ] "Mago das Trevas" e "Sacerdote" aparecem inteiros em Heróis, Inventário e Caçada.
- [ ] Um aviso aparece e some sem mover nada.
- [ ] A luta preenche a área sem esticar; na onda do chefe, a barra dele não encosta nos quadros.

Funções:
- [ ] Heróis: focar, desfocar, varinha, ir à loja, tirar, equipar, levar, trocar com 3 no time, tirar do time, chamar herói novo, equipar os melhores.
- [ ] Com 1 herói na conta: 6 classes com "Chega no nível 8", e "Tirar do time" desabilitado com o motivo.
- [ ] Inventário: os dois filtros juntos, vender parte da pilha, desmontar, levar à forja, confirmação no Lendário, estoque de elixires e varinhas.
- [ ] Masmorras: filtro, ficha de uma fechada, andar digitado muda monstros e ondas, aviso de elixir nos dois casos, entrar.
- [ ] Caçada: ir, travar, trocar, sair, voltar do treino, falta de elixir, próxima ala.
- [ ] Forja e Alquimia: fazer, máximo, cancelar, trabalhar aqui, fundir com essência, fundir tudo.
- [ ] Perfil: liga e desliga o modo energia; sai da conta. Com ele ligado, todas as telas funcionam.

Em 375×667:
- [ ] Nenhuma tela rola para o lado; só o menu.
- [ ] Todo botão, campo, aba e espaço tem 40 px ou mais.
- [ ] Escolher peça ou masmorra leva até a ficha.

Teclado:
- [ ] Do login até equipar uma peça e entrar em uma masmorra sem mouse, com o foco sempre visível.
- [ ] O foco de um espaço escolhido se distingue do contorno de escolhido.

## 16. Depende de outros

- **Regras do jogo**: hoje `SLOTS` tem 3 espaços por classe (4 no Guerreiro). Faltam nomes, atributos, receita e queda das peças novas (calças, botas, anel, acessório e orbe). A tela usa uma ordem própria de exibição, porque a de `SLOTS` é a do save.
- **Arte**: as folhas `novas-a/b/c` têm 3 desenhos para 7 raridades e nenhum por nível. A tela não depende disso: borda e número diferenciam.
