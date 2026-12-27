// Folhas de animação já abertas na memória. O navegador abre uma imagem comum só na primeira vez que ela é desenhada,
// e uma folha de chefe travava a luta por um terço de segundo; aqui ela abre antes, fora do caminho do desenho.

/** Quantas folhas ficam abertas: o time, uma onda, a próxima, o chefe e as três camadas do cenário. */
const MAX_OPEN = 15;
const RETRY_MS = 3000;

const sheets = new Map<string, ImageBitmap | null>();

/** A folha, se já abriu. Se não, começa a abrir. */
export function openSheet(url: string): ImageBitmap | null {
  const sheet = sheets.get(url);
  if (sheet === undefined) {
    sheets.set(url, null);
    void load(url);
    return null;
  }
  if (sheet) { // a usada por último vai para o fim da fila
    sheets.delete(url);
    sheets.set(url, sheet);
  }
  return sheet;
}

async function load(url: string): Promise<void> {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url}: ${response.status}`);
    const sheet = await createImageBitmap(await response.blob());
    sheets.delete(url); // entra no fim da fila, como a mais nova
    sheets.set(url, sheet);
    closeOldest();
  } catch {
    setTimeout(() => sheets.delete(url), RETRY_MS); // tenta de novo no próximo desenho
  }
}

function closeOldest(): void {
  let extra = [...sheets.values()].filter(Boolean).length - MAX_OPEN;
  for (const [url, sheet] of sheets) {
    if (extra <= 0) return;
    if (!sheet) continue;
    sheet.close();
    sheets.delete(url);
    extra--;
  }
}
