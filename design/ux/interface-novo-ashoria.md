# UX Spec: Interface do novo Ashoria

> **Status**: In Design
> **Author**: Igor + Claude
> **Last Updated**: 2026-12-26
> **Journey Phase(s)**: não definido (não há mapa de jornada)
> **Platform Target**: navegador no computador (mouse e teclado) e celular (toque) — a confirmar
> **Template**: UX Spec
> **Objetivo**: ajustar o visual da interface já construída

---

## Purpose & Player Need

[To be designed]

---

## Player Context on Arrival

[To be designed]

---

## Navigation Position

[To be designed]

---

## Entry & Exit Points

[To be designed]

---

## Layout Specification

### ASCII Wireframe

Vila no computador (1100 px de largura ou mais), escolhido por Igor em 26/12/2026:

```
+--------+----------------------+--------+
| SEU    |      [Masmorras]     | CAÇADA |
| GRUPO  | [Forja]     [Treino] |  orc   |
|        |      [Templo]        | andar  |
| Guerr. |        fonte         |  34    |
| Druida | [Depós.]  [Alquimia] |        |
| Mago   |        lago          | [Ver]  |
+--------+----------------------+--------+
```

### Layout Zones

- **Centro:** a vila inteira, sem corte e sem câmera. A altura da janela define o tamanho.
- **Laterais:** grupo à esquerda e caçada à direita. Nenhum quadro cobre o mapa.
- **Menos de 1100 px:** os quadros descem para baixo do mapa. No celular a câmera segue o herói.

### Component Inventory

[To be designed]

### Information Hierarchy

[To be designed]


---

## States & Variants

| Estado | Quando | O que muda |
|---|---|---|
| Dia | 7h às 17h | Cores originais do desenho. Luz só na forja e na fonte. |
| Entardecer | 17h às 20h | Fica alaranjado e escurece; postes e janelas acendem. |
| Noite | 20h às 5h | Azul escuro, postes e janelas acesos, vaga-lumes. |
| Amanhecer | 5h às 7h | Volta aos poucos às cores do dia. |

A hora é a do relógio do jogador. É só visual: não muda nenhuma regra do jogo. A escolha é de Igor; os horários são proposta do Claude.

---

## Interaction Map

[To be designed]

---

## Data Requirements

[To be designed]

---

## Events Fired

[To be designed]

---

## Transitions & Animations

[To be designed]

---

## Input Method Completeness Checklist

[To be designed]

---

## Accessibility

[To be designed]

---

## Localization Considerations

[To be designed]

---

## Acceptance Criteria

[To be designed]

---

## Open Questions

[To be designed]
