# UX Spec: Luta de chefe (custo da invocação e silêncio)

> **Status**: Revisado em 2027-01-01 (sem bloqueios; acessibilidade não avaliada, falta definir o nível do projeto) · **Author**: Igor + Claude · **Last Updated**: 2027-01-01
> **Journey Phase**: meio e fim de jogo · **Platform Target**: navegador (mouse, teclado e toque)
> **Template**: UX Spec · **Origem**: issues 11 e 12

## Purpose & Player Need
Tentar o chefe quantas vezes quiser sem medo de perder os abates guardados, e entender na hora por que as habilidades pararam.

## Player Context on Arrival
Aba Chefes: juntou os abates e quer arriscar. Na luta: olha os cartões dos heróis embaixo da cena.

## Navigation Position
Masmorras › Chefes › ficha do chefe › luta. A luta usa a tela Caçada.

## Entry & Exit Points
Entra por **Invocar**. Sai por vitória, derrota ou **Sair**; só a vitória gasta os abates.

## Layout Specification
### Wireframe
```
Ficha do chefe                         Cartão do herói, silenciado
┌───────────────────────────┐          ┌ Druida 42 ───────────────────────┐
│ Dificuldade [..][..][..]  │          │ vida ▓▓▓▓▓▓▓░░                   │
│ Prêmios                   │          │ (passiva) [X 8][X 8]  Silenciado │
│ Elementos                 │          └──────────────────────────────────┘
│ [ Invocar (2.000 abates) ]  [Só gasta se vencer]
└───────────────────────────┘
```
### Layout Zones
Ficha: o quadro **Habilidades** sai de todos os bosses. Cartão: a linha de habilidades que já existe.
### Component Inventory
`button`, `tags`, `.kit` (ganha o estado silenciado). Nenhum padrão novo.
### Information Hierarchy
Ficha: prêmio, dificuldade, custo condicionado. Cartão: vida, silêncio, recarga.

## States & Variants
| Estado | O que muda |
|---|---|
| Abates de sobra | Invocar ligado; etiqueta do custo |
| Faltam abates | botão desligado, barra com o que falta |
| Derrota ou saída | abates intactos; pode invocar de novo |
| Silenciado | habilidades ativas cinza, com X e segundos; etiqueta "Silenciado" |
| Silêncio acabou | volta a recarga normal |
| Herói caído | sem silêncio: o estado caído manda |
| Passiva | não muda |
| Carregando | o jogo inteiro só aparece depois da primeira resposta do servidor; depois disso, `data-saving` enquanto a ordem vai e volta |
| Sem resposta ou recusa | aviso vermelho com o motivo por 8 s; nada é gasto nem vendido |

## Interaction Map
Invocar e Sair por clique, toque, Enter ou Espaço. O silêncio só informa: o clique na habilidade continua servindo para trocar a da próxima luta.

## Data Requirements
Abates e invocações: `shared/state.ts`. Silêncio: a deixa `bossSkill` da luta, com alvo e duração.

## Events Fired
`POST /summon` (só confere o preço). A cobrança acontece junto com o prêmio, na vitória.

## Transitions & Animations
O X aparece sem animação; o número cai de segundo em segundo com o passo da luta.

## Input Method Completeness Checklist
- [x] Teclado · [x] Toque · [x] Nada só no mouse parado

## Accessibility
Silêncio tem X, número e palavra, não só cor. O nome da habilidade para leitor de tela ganha "silenciada".

## Localization Considerations
"Silenciado" (10 letras) é a maior palavra da linha; em cartão estreito ela quebra para a linha de baixo.

## Acceptance Criteria
1. Perder ou sair deixa os abates e a invocação do Lord como estavam.
2. Vencer desconta exatamente o preço, uma vez.
3. Quem estava no meio de uma luta já paga recebe o preço de volta na atualização e paga se vencer.
4. Nenhum boss mostra o quadro Habilidades.
5. No silêncio, toda habilidade ativa dos heróis atingidos mostra X e segundos em até 0,1 s depois do golpe.
6. Os cartões não mudam de altura ao silenciar, em 1366×768 e 1920×1080.

## Open Questions
- Não há mapa de jornada nem `design/accessibility-requirements.md`.
