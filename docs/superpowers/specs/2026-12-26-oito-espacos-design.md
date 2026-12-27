# Oito espaços de equipamento e menus compactos

**Estado:** layout aprovado por Igor em 2026-12-26 (prints em `prototipo/layout-novo/prints/`). As telas estão descritas em `design/ux/menus-compactos.md`. Este arquivo guarda as regras e os números.

## 1. Espaços

Arma, escudo ou orbe, capacete, armadura, calças, botas, anel e acessório.

- Guerreiro usa escudo. Sacerdote, Mago, Druida e Mago das Trevas usam orbe.
- Arqueiro e Besteiro usam arma de duas mãos: 7 peças, sem escudo nem orbe.
- São 54 tipos de peça e 378 itens (7 níveis cada: 1, 10, 25, 40, 55, 70 e 100), todos nas 7 raridades. Cada item serve a uma classe só, com nome e desenho próprios.

## 2. Força

O time não ficou mais forte nem mais fraco: a força que cabia em 3 ou 4 peças foi dividida em 7 ou 8.

```
Dano da classe = soma de (parte da peça × força da peça)
Vida da classe = média da força das outras peças
força da peça  = powerOf(nível, raridade); espaço vazio conta ×0,7
```

| Peça | Com orbe | Sem orbe |
|---|---|---|
| Arma | 50% do dano | 75% do dano |
| Orbe | 25% do dano | - |
| Anel | 25% do dano | 25% do dano |
| As demais | partes iguais da vida | partes iguais da vida |

Os atributos (`SLOT_STATS` em `shared/stats.ts`) também foram só repartidos: a soma por classe é a mesma de antes.

## 3. Economia

Há cerca de 2,5 vezes mais peças para vestir, então cada peça custa 2,5 vezes menos e cai 2,5 vezes mais. Vestir o time inteiro custa o mesmo que antes.

| | Antes | Agora |
|---|---|---|
| Material, ouro, tempo e pontos para fazer uma peça | 1 | ÷ 2,5 |
| Ouro e escamas para fundir | 1 | ÷ 2,5 |
| Venda e desmonte | 1 | ÷ 2,5 |
| Chance de peça no chefe | 1% | 2,5% |
| Peças do monstro dourado | 1 | 2 |

**Entra na economia:** o mesmo valor em peças, em pedaços menores. **Sai:** o mesmo ouro e material por conjunto completo.

O ritmo foi conferido pelas três simulações (`tests/shared/pace-*.test.ts`), sem mudar as metas.

## 4. Jogos salvos (versão 7 → 8)

Cada peça antiga vira a peça dela mais as companheiras que dividem a mesma força, com o mesmo nível e a mesma raridade. Vale para o que está vestido, na bolsa e na fila da Forja.

| Peça antiga | Vem junto |
|---|---|
| Arma | anel e orbe |
| Capacete | botas |
| Armadura | calças; e o acessório, para quem não é Guerreiro |
| Escudo | acessório |

## 5. Arte

Tudo sai de `prototipo/tools/arte3d` (`items*.go`). `go run . prova ARQUIVO.png 22 54` mostra os itens novos em segundos.
