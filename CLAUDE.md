# HUNT Analyzer / Idle Tibia Game - Project Rules

## Visão Geral do Jogo
Estamos criando um jogo **IDLE** fortemente inspirado em Tibia.
O jogador progressa mesmo offline, com hunts, skills, loot, levels e economia.

O foco é:
- Progressão lenta e satisfatória
- Sistema de hunt profundo
- Economia viva (loot, NPCs, market)
- Skills clássicas de Tibia (sword, club, axe, distance, magic level, shielding, etc.)
- Sistema de vocações (Knight, Paladin, Sorcerer, Druid + possíveis variações)

## Regras de Desenvolvimento
- Sempre priorize código limpo, legível e bem organizado.
- Use TypeScript se o projeto já estiver em TS.
- Prefira soluções simples e eficientes (é um idle game, performance importa).
- Nunca invente mecânicas novas sem perguntar antes.
- Mantenha o visual e a sensação o mais próximo possível de Tibia clássico (mas adaptado para idle).
- Toda mecânica nova deve ser balanceada pensando em progresso de longo prazo (sem power creep exagerado).

## Sistemas Principais
- **Hunt System**: tempo de hunt, XP/h, loot, dano causado/recebido, kills, etc.
- **Skill System**: treinamento offline + online
- **Level & Experience**
- **Inventory & Loot**
- **Economy / Market / NPCs**
- **Party / Guild** (futuro)

## Estilo de Código
- Funções pequenas e com responsabilidade única
- Comentários claros quando a lógica for complexa
- Nomes de variáveis e funções em inglês
- Evite over-engineering

## Comportamento do Assistente
- Sempre explique o que vai fazer antes de alterar arquivos importantes
- Quando for mexer em cálculos de XP, loot ou balance, mostre a fórmula
- Se algo estiver quebrado (tipo o HUNT Analyzer), priorize diagnosticar a causa raiz
- Mantenha consistência com as mecânicas de Tibia