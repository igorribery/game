// Folhas de animação já abertas na memória. O navegador abre uma imagem comum só na primeira vez que ela é desenhada,
// e uma folha de chefe travava a luta por um terço de segundo; aqui ela abre antes, fora do caminho do desenho.

/** Quanto as folhas abertas ocupam juntas, em bytes: cabem o time, o cenário, os monstros do andar e um chefe dos maiores. */
const MAX_BYTES = 240e6;
const RETRY_MS = 3000;
/** Sem uso por mais que isto, a folha pode fechar quando a luta sai da tela. */
const IDLE_MS = 20_000;

interface Open { sheet: ImageBitmap; usedAt: number }
/** Nulo: ainda abrindo. Na ordem do uso, a mais antiga primeiro. */
const sheets = new Map<string, Open | null>();
const bytesOf = ({ sheet }: Open): number => sheet.width * sheet.height * 4;

/** A folha, se já abriu. Se não, começa a abrir. */
export function openSheet(url: string): ImageBitmap | null {
  const open = sheets.get(url);
  if (open === undefined) {
    sheets.set(url, null);
    void load(url);
    return null;
  }
  if (!open) return null;
  open.usedAt = performance.now();
  sheets.delete(url); // a usada por último vai para o fim da fila
  sheets.set(url, open);
  return open.sheet;
}

async function load(url: string): Promise<void> {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url}: ${response.status}`);
    const sheet = await createImageBitmap(await response.blob());
    sheets.delete(url); // entra no fim da fila, como a mais nova
    sheets.set(url, { sheet, usedAt: performance.now() });
    closeOldest();
  } catch {
    setTimeout(() => sheets.delete(url), RETRY_MS); // tenta de novo no próximo desenho
  }
}

function close(url: string, { sheet }: Open): void {
  sheet.close();
  sheets.delete(url);
}

/** Fecha as menos usadas até caber. A que acabou de abrir fica. */
function closeOldest(): void {
  const open = [...sheets].filter((entry): entry is [string, Open] => entry[1] !== null);
  let total = open.reduce((sum, [, one]) => sum + bytesOf(one), 0);
  for (const [url, one] of open.slice(0, -1)) {
    if (total <= MAX_BYTES) return;
    total -= bytesOf(one);
    close(url, one);
  }
}

/** Fecha as que ninguém desenha há algum tempo. */
export function closeIdleSheets(): void {
  for (const [url, open] of [...sheets]) if (open && performance.now() - open.usedAt > IDLE_MS) close(url, open);
}
