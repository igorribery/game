import { HttpError } from "./errors.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;
const CHAR_NAME_RE = /^[a-zA-Z0-9_À-ÿ ]{2,16}$/;

export const VALID_CLASSES = ["warrior", "mage", "druid", "paladin"] as const;
export type ClassId = (typeof VALID_CLASSES)[number];

export function validateRegister(body: {
  email?: string;
  username?: string;
  password?: string;
}): { email: string; username: string; password: string } {
  const errors: string[] = [];
  const e = String(body.email || "").trim().toLowerCase();
  const u = String(body.username || "").trim();
  const p = String(body.password || "");

  if (!EMAIL_RE.test(e)) errors.push("Email inválido");
  if (!USERNAME_RE.test(u)) {
    errors.push("Username: 3-20 chars, letras, números ou _");
  }
  if (p.length < 6) errors.push("Senha deve ter no mínimo 6 caracteres");
  if (p.length > 72) errors.push("Senha muito longa");

  if (errors.length) throw new HttpError(400, "Dados inválidos", errors);
  return { email: e, username: u, password: p };
}

export function validateLogin(body: {
  login?: string;
  password?: string;
}): { login: string; password: string } {
  const l = String(body.login || "").trim();
  const p = String(body.password || "");
  if (!l || !p) throw new HttpError(400, "Login e senha são obrigatórios");
  return { login: l, password: p };
}

export function validateCharacterCreate(body: {
  name?: string;
  classId?: string;
}): { name: string; classId: ClassId } {
  const n = String(body.name || "").trim();
  const c = String(body.classId || "").trim();
  const errors: string[] = [];

  if (!CHAR_NAME_RE.test(n)) {
    errors.push("Nome do personagem: 2-16 letras/números");
  }
  if (!VALID_CLASSES.includes(c as ClassId)) {
    errors.push("Vocação inválida");
  }
  if (errors.length) throw new HttpError(400, "Dados inválidos", errors);
  return { name: n, classId: c as ClassId };
}
