/**
 * Cliente HTTP da API Ashoria.
 * Token JWT fica no localStorage (só o token — personagem fica no servidor).
 */

const TOKEN_KEY = "ashoria_token";
const CHAR_KEY = "ashoria_active_character";
// legado BarHero → migra 1x
const LEGACY_TOKEN_KEY = "barhero_token";
const LEGACY_CHAR_KEY = "barhero_active_character";

function migrateLegacyStorage() {
  if (!localStorage.getItem(TOKEN_KEY)) {
    const old = localStorage.getItem(LEGACY_TOKEN_KEY);
    if (old) {
      localStorage.setItem(TOKEN_KEY, old);
      localStorage.removeItem(LEGACY_TOKEN_KEY);
    }
  }
  if (!localStorage.getItem(CHAR_KEY)) {
    const old = localStorage.getItem(LEGACY_CHAR_KEY);
    if (old) {
      localStorage.setItem(CHAR_KEY, old);
      localStorage.removeItem(LEGACY_CHAR_KEY);
    }
  }
}

migrateLegacyStorage();

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(LEGACY_TOKEN_KEY);
}

export function getActiveCharacterId() {
  const v = localStorage.getItem(CHAR_KEY);
  return v ? Number(v) : null;
}

export function setActiveCharacterId(id) {
  if (id != null) localStorage.setItem(CHAR_KEY, String(id));
  else localStorage.removeItem(CHAR_KEY);
  localStorage.removeItem(LEGACY_CHAR_KEY);
}

export function clearSession() {
  setToken(null);
  setActiveCharacterId(null);
  localStorage.removeItem(LEGACY_TOKEN_KEY);
  localStorage.removeItem(LEGACY_CHAR_KEY);
}

async function request(path: string, options: any = {}) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      ...options,
      headers,
      body: options.body != null ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    const err: any = new Error(
      "Servidor offline. Rode npm start e abra http://localhost:3000"
    );
    err.status = 0;
    throw err;
  }

  let data: any = null;
  try {
    data = await res.json();
  } catch {
    data = { ok: false, error: "Resposta inválida do servidor" };
  }

  if (!res.ok) {
    const err: any = new Error(data.error || `HTTP ${res.status}`);
    err.status = res.status;
    err.details = data.details;
    throw err;
  }

  return data;
}

// ===== Auth =====
export function register({ email, username, password }) {
  return request("/auth/register", {
    method: "POST",
    body: { email, username, password },
  });
}

export function login({ login, password }) {
  return request("/auth/login", {
    method: "POST",
    body: { login, password },
  });
}

export function me() {
  return request("/auth/me");
}

// ===== Characters =====
export function listCharacters() {
  return request("/characters");
}

export function createCharacter({ name, classId }) {
  return request("/characters", {
    method: "POST",
    body: { name, classId },
  });
}

export function getCharacter(id) {
  return request(`/characters/${id}`);
}

export function saveCharacter(id, { player, zoneKills }) {
  return request(`/characters/${id}/save`, {
    method: "PUT",
    body: { player, zoneKills },
  });
}

export function deleteCharacter(id) {
  return request(`/characters/${id}`, { method: "DELETE" });
}

export function health() {
  return request("/health");
}

// ===== Friends =====
export function listFriends() {
  return request("/friends");
}

export function addFriend(characterName: string) {
  return request("/friends", {
    method: "POST",
    body: { characterName },
  });
}

export function removeFriend(friendCharacterId: number) {
  return request(`/friends/${friendCharacterId}`, { method: "DELETE" });
}

// ===== Novo Ashoria =====
const GAME_TIMEOUT_MS = 20_000;

export function readGame() {
  return request("/game", { signal: AbortSignal.timeout(GAME_TIMEOUT_MS) });
}

export function readRanking(board: string, cls: string | null) {
  return request(`/ranking?board=${board}${cls ? `&cls=${cls}` : ""}`, { signal: AbortSignal.timeout(GAME_TIMEOUT_MS) });
}

export function readMarket() {
  return request("/market", { signal: AbortSignal.timeout(GAME_TIMEOUT_MS) });
}

export function readMarketBook(good: string) {
  return request(`/market/book?good=${encodeURIComponent(good)}`, { signal: AbortSignal.timeout(GAME_TIMEOUT_MS) });
}

export function readMarketMine() {
  return request("/market/mine", { signal: AbortSignal.timeout(GAME_TIMEOUT_MS) });
}

export function gameAction(path: string, body: object) {
  return request(`/game${path}`, { method: "POST", body, signal: AbortSignal.timeout(GAME_TIMEOUT_MS) });
}
