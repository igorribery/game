// O descanso da cena: com a aba escondida ela para; na volta, a última imagem só sai com a luta já andando lisa.

/** Escondida ou sem quadros por mais que isto, a aba dormiu. */
export const ASLEEP_MS = 2000;
/** Na volta, quanto a última imagem espera a resposta do servidor antes de seguir com a visão antiga. */
const WAKE_MS = 1500;
/** A luta já anda por este tempo antes de aparecer: os primeiros quadros são os mais pesados. */
const WARM_MS = 200;
/** E só aparece depois de tantos quadros lisos seguidos, sem esperar mais que o limite. */
const SMOOTH_FRAMES = 5;
const SMOOTH_MS = 40;
const COVERED_MAX_MS = 1000;

/** `wait`: nada anda neste quadro. `wake`: entrar na luta no ponto em que ela está. `play`: um quadro comum. */
export type Turn = "wait" | "wake" | "play";

export interface Rest {
  /** A aba está escondida há tempo bastante. */
  doze(): void;
  /** O que fazer neste quadro. `seenAt`: quando a visão mais nova chegou. */
  frame(time: number, last: number, hidden: boolean, seenAt: number): Turn;
  /** A cena acordou e espera uma visão nova. */
  readonly waiting: boolean;
  /** A luta entrou no ponto certo e anda por baixo da imagem até ficar lisa. */
  warm(time: number): void;
  /** Esquece o descanso e mostra a luta. */
  clear(): void;
}

/** `cover` segura a última imagem por cima da cena ou a dissolve. */
export function createRest(cover: (on: boolean) => void): Rest {
  let asleep = false;
  let wakingSince: number | null = null;
  let warmingSince: number | null = null;
  let smooth = 0;

  function uncover(time: number, last: number): void {
    if (warmingSince === null) return;
    smooth = time - last < SMOOTH_MS ? smooth + 1 : 0;
    const covered = time - warmingSince;
    if (covered < COVERED_MAX_MS && (covered < WARM_MS || smooth < SMOOTH_FRAMES)) return;
    warmingSince = null;
    cover(false);
  }

  return {
    get waiting() { return wakingSince !== null; },
    doze() {
      asleep = true;
      cover(true); // antes da volta, com a tela ainda escondida
    },
    frame(time, last, hidden, seenAt) {
      if (asleep && hidden) return "wait";
      // A visão de antes do sono está velha: refazer a luta a partir dela travava a tela, e a nova chega logo.
      if (asleep || time - last > ASLEEP_MS) {
        asleep = false;
        wakingSince = time;
        cover(true);
      }
      if (wakingSince !== null) return time - seenAt < ASLEEP_MS || time - wakingSince > WAKE_MS ? "wake" : "wait";
      uncover(time, last);
      return "play";
    },
    warm(time) {
      wakingSince = null;
      warmingSince = time;
      smooth = 0;
    },
    clear() {
      asleep = false;
      wakingSince = warmingSince = null;
      cover(false);
    },
  };
}
