# UX Spec: Inventário com baús, chaves e varinhas, analisador e boss em sequência

> **Status**: Construída
> **Author**: Igor + Claude
> **Last Updated**: 2027-01-01
> **Issues**: 21, 22, 23, 24, 25 e 26
> **Platform Target**: navegador no computador, mouse e teclado; toque em telas estreitas

## Purpose & Player Need
Saber, sem sair do Inventário, tudo o que se tem: peças, baús, chaves de boss e varinhas. E gastar cada coisa de uma vez ou aos poucos.

## Navigation Position
Vila > Inventário > aba Itens. A mesma grade aparece em Heróis e, sem painel, ao lado da Caçada. A aba Treino sai: as varinhas passam para Itens.

## Layout Specification
```
[Itens] [Materiais]                             | Chave escolhida
[baú][baú de varinhas][chave][varinha][peça]... | desenho, nome, etiquetas
                                                | onde serve
                                                | [ Ir para a masmorra ]
```
Ordem da grade: baús, baús de varinhas, chaves, varinhas, peças. Um filtro de vocação ou espaço mostra só peças.

| Espaço | Canto de cima | Canto de baixo | Painel | Ação principal |
|--------|---------------|----------------|--------|----------------|
| Baú de boss ou de chefe | nível da peça | quantidade | chance de cada raridade | Abrir; Abrir todos |
| Baú de varinhas | vazio | quantidade | as varinhas do reino, para escolher 3 | Abrir, ligado com 3 escolhidas |
| Chave do boss | nível da masmorra | quantidade | a masmorra e se o boss já abriu | Ir para a masmorra, com o boss escolhido |
| Varinha fechada | vazio | quantidade | cargas, tempo e quem treina | Ir para o Treino |
| Varinha aberta | vazio | cargas que sobram | o mesmo | Ir para o Treino |

**Analisador:** cada quadro mostra o total e, ao lado, o ritmo por hora: Abates, Ouro, Loot e Total. A XP fica só na tabela dos heróis. A tabela dos heróis ganha a coluna da XP já ganha.

**Ficha das Masmorras:** o chefe do andar e o boss soltam "Baú do nível N", com o desenho do baú. O dourado, e o monstro comum quando vem dourado, soltam "Peça de nível N", com uma armadura e uma espada (opção A, aprovada em 2027-01-01).

**Botão Repetir (aprovado em 2027-01-01):** na luta com o boss, fica no lugar de "Travado", já ligado, com o número de chaves que restam. Desligado, a luta de agora termina e o time volta ao andar 10.

## States & Variants
| Estado | O que aparece |
|--------|---------------|
| Nada guardado | a cena do depósito vazio |
| Andar 10 ainda não vencido | a ficha da chave diz "Vença o andar 10" |
| Menos de 3 varinhas escolhidas | o botão fica desligado e diz quantas faltam |
| A última de um tipo foi usada | o painel volta a "Clique em uma peça" |
| Boss em sequência, sem mais chaves | o time volta ao andar 10 |
| Servidor recusa ou sem conexão | o aviso do jogo diz o motivo; nada é gasto e as varinhas escolhidas ficam como estavam |

## Interaction Map
| Ação | Mouse | Teclado | Resultado |
|------|-------|---------|-----------|
| Escolher um espaço | clique | Tab, Enter | a ficha abre ao lado |
| Escolher varinha do baú | clique em + e − | Tab, Enter | soma ou tira uma; a mesma pode repetir |
| Abrir o baú de varinhas | clique | Tab, Enter | as 3 entram no Inventário |
| Ligar ou desligar o Repetir | clique | Tab, Enter | a luta de agora não muda; só decide se há outra depois |
| Clique na Caçada | clique | Tab, Enter | baú e baú de varinhas abrem o Inventário; chave leva às Masmorras; varinha leva ao Treino |

## Data Requirements
| Dado | Origem | Escrita |
|------|--------|---------|
| Baús, chaves, varinhas | `GameView` | `/open`, `/open-wands` |
| Conteúdo de um baú fechado | só no servidor | nunca vai ao navegador |
| Sequência do boss | `GameView.hunt.repeat` | `/boss`, `/repeat` |

## Accessibility
- Cada espaço diz nome, quantidade e destino no `aria-label`. A cor da chave nunca é a única pista: o nome da masmorra está escrito.
- Os botões + e − dizem de qual varinha são. O foco fica no botão usado depois do clique.
- Alvos de pelo menos 24 pontos no computador e 40 no celular.

## Acceptance Criteria
- [ ] Ter uma chave, uma varinha ou um baú mostra um espaço em Itens, com a quantidade certa.
- [ ] O botão da chave abre as Masmorras naquela masmorra, com o boss escolhido.
- [ ] A primeira vitória sobre um chefe dá um baú de varinhas, e não 3 varinhas sorteadas.
- [ ] O baú de varinhas só abre com exatamente 3 varinhas que os heróis treinam.
- [ ] O chefe do andar deixa um baú; o dourado continua soltando peças soltas.
- [ ] O analisador mostra abates e XP totais, além do ritmo por hora.
- [ ] Com a sequência ligada, cada luta gasta uma chave, até acabarem ou o jogador desligar, mesmo depois de uma derrota.
