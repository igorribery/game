# Ashoria

MMORPG com **contas reais**, **personagens no servidor** e combate visual (inspiração Tibia).

## Stack

| Camada | Tecnologia |
|--------|------------|
| Frontend | TypeScript · HTML/CSS · Canvas (bundle esbuild) |
| Backend | Node.js · TypeScript · Express |
| Banco | SQLite (`better-sqlite3`) |
| Auth | JWT + bcrypt |

## Como rodar

```bash
# na pasta do projeto
npm install
npm run build:client   # gera public/dist/main.js
npm start              # API + estáticos em :3000
```

Abra: **http://localhost:3000**

### Desenvolvimento (watch + hot reload)

```bash
npm run dev
```

Abre **http://localhost:3000** — o browser **recarrega sozinho** ao salvar:

- `dev:server` — `tsx watch` no backend
- `dev:client` — esbuild watch no frontend
- `dev:reload` — live reload (CSS, HTML, JS, assets em `public/`)

Sem `F5`. Se o reload não conectar, confira se a porta **35729** está livre.

### Produção

```bash
npm run build          # client + server (tsc → server/dist)
npm run start:prod     # node server/dist/index.js
```

Resetar banco (apaga todas as contas):

```bash
npm run db:reset
```

## Scripts

| Comando | Descrição |
|---------|-----------|
| `npm run dev` | Server + client watch + live reload no browser |
| `npm start` | Sobe API com `tsx` (TS direto) |
| `npm run build` | Build client + server |
| `npm run typecheck` | `tsc` no server |
| `npm run db:reset` | Recria SQLite |

## Estrutura

```
game/
  package.json
  client/                 # Frontend TypeScript (fonte)
    src/
      main.ts
      api/
      data/
      systems/
      visual/
    tsconfig.json
  public/                 # Estáticos servidos
    index.html
    css/
    assets/
    dist/main.js          # Bundle gerado pelo esbuild
  server/
    src/                  # Backend TypeScript
      index.ts
      config.ts
      db/
      middleware/
      routes/
      services/
      types/
    dist/                 # Saída do tsc (build:server)
    data/                 # ashoria.db
```

## Fluxo do jogador

1. **Criar conta** (email + username + senha)
2. **Login**
3. **Criar personagem** (nome + vocação) — até 4 por conta
4. **Jogar** — progresso salva no servidor (auto-save)

## API (resumo)

| Método | Rota | Auth | Descrição |
|--------|------|------|-----------|
| GET | `/api/health` | não | Status |
| POST | `/api/auth/register` | não | Criar conta |
| POST | `/api/auth/login` | não | Login |
| GET | `/api/auth/me` | sim | Usuário atual |
| GET | `/api/characters` | sim | Listar chars |
| POST | `/api/characters` | sim | Criar char |
| GET | `/api/characters/:id` | sim | Carregar save |
| PUT | `/api/characters/:id/save` | sim | Salvar progresso |
| DELETE | `/api/characters/:id` | sim | Apagar char |

## Produção

1. Defina `JWT_SECRET` forte no `.env`
2. `npm run build && npm run start:prod`
