# UX Spec: Caçada (analisador, inventário em abas, ordem dos heróis)

> **Status**: Aprovado em conversa · **Last Updated**: 2026-12-29 · **Plataforma**: navegador (mouse, teclado e toque)

## Objetivo
Ver quanto a caçada rende e decidir quem vai na frente, sem sair da luta.

## Wireframe
```
┌─ luta ─────────────────────┐┌ [Itens][Materiais][Elixires][Treino] Abrir ┐
│                    mapa    ││ grade da aba                               │
│                            │├ Analisador da caçada              [Zerar] ─┤
│                            ││ Tempo · Ouro/h · Abates/h                  │
├────────────────────────────┤│ Rosto e herói · Dano · XP/h · Próx. nível  │
│ [1 ◀▶] [2 ◀▶] [3 ◀▶]       ││ Itens que caíram                           │
└────────────────────────────┘└────────────────────────────────────────────┘
```

## Regras
- O analisador conta só a sessão atual: zera ao sair para a vila, ao mudar o time, ao entrar em outra masmorra e no botão Zerar. Subir de andar e trocar a ordem não zeram.
- Na luta com um boss ou chefe, o quadro é outro: ver `analisador-chefe.md`.
- Dano (total e parte do time, sem contar o que passa da morte), XP/h, o XP que falta e o tempo para o próximo nível aparecem por herói (antes do nível 20 o bônus de XP muda o ritmo de cada um). Ouro/h e Abates/h são do grupo.
- O número 1 vai na frente; o cartão dele fica à esquerda (na luta desenhada ele continua do lado dos monstros).
- Cartões compactos: as habilidades são só ícones, com o nome na dica.
- Trocar a ordem reinicia a onda atual, mantém a vida de cada um e trava novas trocas por 60 s.
- Entrar ou sair do time não usa o intervalo; quem entra ocupa o lugar padrão da vocação.

## Interação
- Arrastar um cartão sobre outro troca os dois (mouse).
- Botões ◀ ▶ em cada cartão fazem o mesmo (teclado e toque).
- Durante o intervalo, os botões ficam desligados e a tela mostra quantos segundos faltam.

## Estados
- Sem itens: "Nada caiu ainda." · Treinando: sem contagem. · Um herói só: sem botões de ordem.

## Aceite
1. Mago na posição 1 leva os golpes dos monstros.
2. Segunda troca antes de 60 s é recusada pelo servidor.
3. XP/h, Ouro/h, Abates/h e itens batem com o que o servidor entregou.
4. Materiais, elixires e treino ficam nas abas do mesmo painel das peças.
