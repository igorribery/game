# Masmorras: ficha na coluna da direita

> **Template**: UX Spec · **Status**: construído a pedido do Igor · **Platform Target**: Web (mouse, teclado, toque)

## Necessidade do jogador
Antes de entrar, saber o que mora no andar, o que fere cada bicho e o que ele solta, sem abrir janela.

## Layout (tudo na coluna da direita, sem modal)
```
[ nome, paga, mapa dos andares ]            (já existe)
[ Ala 1-3 | Ala 4-6 | Ala 7-10 ]            troca o andar mostrado
[ Criaturas: cartões ]                       um fica escolhido
[ Vida Ataque Defesa XP Ouro ]               do escolhido
[ Elementos: os 7, com % de dano que entra ] do andar
[ Loot possível: espaços + chance ]          do escolhido
[ quem protege / ar pesado / Entrar ]        (rodapé já existe)
```
Inspiração: painel de hunt e bestiário do Stonegy; o desenho é nosso.

## Estados
- Masmorra fechada: mostra tudo do andar 1; o botão explica o nível exigido.
- Boss: um só cartão; loot é só essência.
- Sem carregamento nem erro próprios: os dados são locais; recusa do servidor aparece na mensagem de sempre.

## Interação
Cartões e alas são botões (`aria-pressed`), na ordem do Tab. Um clique escolhe; nada é gasto. Toque igual ao clique.

## Dados (dono: `shared/`)
- Elemento: `matchup()`: fraco de 105% a 120% (só Luz contra Trevas dá 125%), normal 100%, resiste de 85% a 95%, imune 0%.
- Loot por abate, com `f = min(1, 1,06^(força do andar − força do último aberto))`:
  material `0,05 × f` por sorteio (comum: `× valor do bicho`; capitão: um sorteio por valor, 6);
  chave `1/3500 × valor × f`; peça pronta: capitão `0,025 × f`, dourado `1/2000 × valor` (2 peças).

## Acessibilidade e texto
Cor nunca é a única pista: cada elemento tem ícone, nome, número e a palavra (Fraco, Imune, Resiste). Nomes até 24 letras quebram em duas linhas.

## Critérios de aceite
1. A 1280 px nada abre por cima; tudo se lê rolando a coluna direita.
2. Os 7 elementos aparecem, e os números batem com `matchup`.
3. Escolher um bicho muda números e loot.
4. A 375 px não há rolagem horizontal.
5. Tab alcança alas e cartões; o foco não se perde no redesenho.
