# UX Spec: Inventário, abas Materiais e Elixires

> **Status**: Revisada: acessibilidade não avaliada (sem nível definido no projeto)
> **Author**: Igor + Claude
> **Last Updated**: 2026-12-29
> **Journey Phase(s)**: entre caçadas, na hora de fabricar (sem mapa de jornada no projeto)
> **Platform Target**: navegador no computador, mouse e teclado; toque em telas estreitas
> **Template**: UX Spec

## Purpose & Player Need
Ver o que há de material e elixir, o que ainda falta, e ir com um clique ao lugar que usa o item.

## Player Context on Arrival
Voltou de uma caçada ou quer fabricar algo. Sem pressa e sem perigo.

## Navigation Position
Vila > Inventário > aba Materiais ou Elixires. As mesmas abas existem em Heróis e na Caçada.

## Entry & Exit Points
| De | Para |
|----|------|
| Menu "Inventário" | aba Itens (padrão) |
| Clique em material de peça | Forja, modo Fazer |
| Clique em Escama | Forja, modo Fundir |
| Clique em Muco, Pó de chifre ou elixir | Alquimia, no grau |

## Layout Specification

### ASCII Wireframe
```
Inventário            [Itens] [Materiais] [Elixires]
[25 ▣ 18] [25 ▣ 524] [25 ▣ 577] [10 ▣ 1] [1 ▣ 58] [▣ 4]
```

### Layout Zones
Em Heróis e no Inventário há um painel à direita. Clicar em um material, elixir ou poção mostra a ficha dele ali, e só o botão "Ir para a Forja / Fusão / Alquimia" troca de tela. Na Caçada, sem painel, o clique leva direto.

**Ficha** (aprovada em 2026-12-30): sem repetir a quantidade e sem frase miúda.
- Material: onde cai (cenários das masmorras) e o que dá para criar com o estoque.
- Elixir: o que ele evita, onde serve e o que o lote leva.
- Poção: efeito, duração, quem do time aproveita e os ingredientes.

### Component Inventory
| Peça | Conteúdo | Padrão |
|------|----------|--------|
| Espaço de material | ícone, nível, quantidade; janelinha no mouse | o mesmo espaço das peças |
| Espaço de elixir | ícone, grau, doses | o mesmo espaço das peças |
| Abas | Itens, Materiais, Elixires, Treino | `toggle` |

A mesma grade vale em Heróis e na Caçada. A tabela por tipo foi testada e recusada pelo Igor.

### Information Hierarchy
Quantidade, depois ícone e nível. O nome e os detalhes ficam na janelinha que abre com o mouse. Só aparece o que há.

## States & Variants
| Estado | O que aparece |
|--------|---------------|
| Sem nenhum material | Sem grade, só "Eles caem dos monstros nas masmorras" |
| Sem elixir | A aba Elixires não aparece |
| Janela abaixo de 1100 px | A grade quebra em mais linhas |

## Interaction Map
| Ação | Mouse | Teclado | Resultado |
|------|-------|---------|-----------|
| Trocar de aba | clique | Tab, Enter | troca o conteúdo |
| Usar material | clique | Tab, Enter | abre a Forja com a peça |
| Usar Muco ou Pó de chifre | clique | Tab, Enter | abre a Alquimia no grau do andar atual, dentro da faixa do material |
| Usar elixir | clique | Tab, Enter | abre a Alquimia naquele grau |

**Qual peça a Forja abre:** do nível do material; primeiro os heróis do time, depois os outros; a raridade mais baixa que o usa.

**Qual peça a Fusão abre (Escama):** a maior pilha que já pede escama; sem nenhuma, a peça sugerida em Lendário.

## Data Requirements
| Dado | Origem | Escrita |
|------|--------|---------|
| Quantidades de material e elixir | `GameView` | nenhuma |
| Que peça usa cada material | `materialsOf` | nenhuma |
| Time | `GameView.team` | nenhuma |

## Events Fired
Nenhum pedido ao servidor. O clique só troca de tela.

## Transitions & Animations
As que já existem na troca de tela. Nada novo. Sem carregamento nem erro próprios: os dados já estão no jogo, e a conexão perdida é tratada pela tela inteira.

## Input Method Completeness Checklist
- [x] Tudo por mouse
- [x] Tudo por teclado (botões nativos)
- [x] Alvos de pelo menos 44 px no toque
- [ ] Controle: o jogo não tem suporte

## Accessibility
Cada botão diz nome, quantidade, uso e destino. O foco segue a ordem de leitura: abas, depois linha por linha, da esquerda para a direita. O foco é visível.

## Localization Considerations
Só português. Nome de material: até 18 letras hoje ("Aço da Tempestade"), em até duas linhas.

## Acceptance Criteria
- [ ] A aba Materiais mostra em grade só os materiais com quantidade, do nível mais alto ao mais baixo.
- [ ] Clicar em qualquer material de peça abre a Forja com uma peça cuja receita o contém.
- [ ] Clicar em Escama abre a Forja em Fundir.
- [ ] Clicar em um elixir abre a Alquimia naquele grau.
- [ ] Fora da aba Itens, o painel da direita mostra a ficha do suprimento escolhido.
- [ ] Em 1150×750 ou mais, a grade aparece sem rolar a página.
- [ ] Trocar de aba redesenha na hora, sem pedido ao servidor.

## Open Questions
Nenhuma.
