// Modo energia: desliga as animações. O progresso não muda, porque quem joga é o servidor.
const KEY = "ashoria-energia";

function read(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

let saving = read();

export const isSaving = (): boolean => saving;

export function toggleSaving(): void {
  saving = !saving;
  try {
    localStorage.setItem(KEY, saving ? "1" : "0");
  } catch {
    // Sem armazenamento, a escolha vale só até fechar a página.
  }
}
