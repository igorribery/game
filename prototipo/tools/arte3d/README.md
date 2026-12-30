# arte3d

Desenha a vila, as fases dos prédios e os 378 itens nas 7 raridades (uma folha por classe) e as varinhas de treino. Precisa de Go e de Python com Pillow. Na pasta deste arquivo:

```
go run . vila SAIDA
go run . predios SAIDA
go run . itens SAIDA
go run . varinhas SAIDA
python publicar.py SAIDA ../../..
```

Depois, `npm run build:client`. `SAIDA` é uma pasta que já existe.

`vila` leva uns 3 minutos: desenha o mapa sem os seis prédios e depois a vila inteira em cada fase. De cada uma saem os recortes `predio-<lugar>-<0 a 2>.png`, com a sombra e fundo transparente, que o jogo põe por cima do mapa. As `inteira-<1 a 3>.png` servem só para conferir. O último número de cada prédio em `raise` (`village.go`) é quantas formas ele conta, seja qual for a fase: ele sorteia as folhas das árvores. Mudar esse número muda as árvores.

`go run . prova ARQUIVO.png 22 54` desenha só os itens dessa faixa da lista `pieces`, um em cada raridade, para conferir em segundos. As formas ficam em `items.go` (as 22 primeiras), `items_legs.go`, `items_boots.go` e `items_trinkets.go`. A ordem de `pieces` é a de `SLOTS`, em `shared/catalog.ts`.

## Luta

Heróis, monstros, chefes e magias também saem daqui. Os bonecos são modelos 3D de perfil, gravados em folhas de 16 colunas com uma linha por movimento (parado, corrida, golpe, lançamento, dano e queda). No golpe, o acerto fica no meio da linha.

```
go run . luta PASTA_BONECOS todos 3
go run . magias PASTA_MAGIAS
python ../fight_publish.py PASTA_BONECOS PASTA_MAGIAS
```

O último passo pinta cada monstro nos elementos usados em `shared/dungeons.ts` e grava em `public/assets/novo/luta`. Se mudar o tamanho de um quadro, mude também `client/src/novo/sheets.ts`.

## Cenários da luta

As 28 masmorras. Cada cenário tem três camadas que se repetem na horizontal (céu, longe e perto) e a lista de chamas e luzes:

```
go run . cenario SAIDA [masmorras...]
python ceu.py SAIDA [masmorras...]
python ../cenario_publish.py SAIDA
```

Sem nomes, saem todas, em uns 3 minutos. O último passo precisa da pasta com as 28 e grava as camadas, o cartão da tela de masmorras e as chamas em `public/assets/novo/fase`, e as luzes em `client/src/novo/stage-marks.ts`.

- `stagekit.go`: chão, névoa, luz e a repetição sem emenda.
- `stageparts.go`: peças que vários cenários usam.
- `stage.go`: fortaleza orc. `stages_earth.go`, `stages_tombs.go`, `stages_fire.go`, `stages_ice.go` e `stages_ruins.go`: as outras 27.
