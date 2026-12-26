// Entrar e criar conta.
import { login, register, setToken } from "../api/client.js";
import { byId } from "./dom.js";

function messageOf(err: any): string {
  if (!err.status) return "Sem conexão com o servidor. Tente de novo.";
  return Array.isArray(err.details) ? err.details.join(". ") : err.message;
}

export function setupLogin(onSignedIn: () => void): void {
  const form = byId<HTMLFormElement>("login-form");
  const name = byId<HTMLInputElement>("login-name");
  const email = byId<HTMLInputElement>("login-email");
  const password = byId<HTMLInputElement>("login-password");
  const submit = byId<HTMLButtonElement>("login-submit");
  let creating = false;

  function showMode(): void {
    byId("login-title").textContent = submit.textContent = creating ? "Criar conta" : "Entrar";
    byId("login-toggle").textContent = creating ? "Já tenho conta" : "Criar uma conta";
    byId("login-name-label").querySelector("span")!.textContent = creating ? "Usuário (3 a 20 letras ou números)" : "Usuário ou e-mail";
    byId("login-email-label").hidden = !creating;
    email.required = creating;
    password.autocomplete = creating ? "new-password" : "current-password";
    byId("login-error").textContent = "";
  }

  byId("login-toggle").addEventListener("click", () => {
    creating = !creating;
    showMode();
    name.focus();
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    submit.disabled = true;
    byId("login-error").textContent = "";
    try {
      const answer = creating
        ? await register({ email: email.value, username: name.value, password: password.value })
        : await login({ login: name.value, password: password.value });
      setToken(answer.token);
      form.reset();
      onSignedIn();
    } catch (err) {
      byId("login-error").textContent = messageOf(err);
    } finally {
      submit.disabled = false;
    }
  });
}
