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

## Princípios da Economia (decididos pelo Igor, valem acima de qualquer mecânica)
- **Tudo tem um propósito.** Nenhum item, material ou moeda entra no jogo sem um uso claro.
- **Materiais e itens só vêm das masmorras.** Os materiais caem lá, e o rei/rainha os transforma em itens, poções e venenos. Nada disso é vendido por loja do jogo. Única exceção, aprovada pelo Igor: a Loja vende varinhas de treino, só por ouro ganho jogando, e não compra de volta.
- **O menos pay to win possível.** Na dúvida, a opção que não vende vantagem.
- **Economia totalmente liberal.** Quem define preço e troca são os jogadores, não o jogo.
- **A economia tem que girar, e muito.** Toda mecânica nova deve dizer o que ela coloca na economia e o que ela tira.
- **O rei/rainha é a representação do jogador:** não tem nível e não luta. A forja é na hora e a alquimia leva minutos; a skill de cada lugar só sobe fazendo itens.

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