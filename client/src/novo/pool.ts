// Objetos reaproveitados: tudo é criado uma vez, e nada é jogado fora no meio da luta.

export interface Pool<T> {
  /** Um objeto livre, com os valores do uso anterior. Se todos estão em uso, devolve o mais antigo. */
  take(): T;
  /** Passa pelos que estão em uso, do mais antigo ao mais novo; quem devolve falso fica livre. */
  sweep(keep: (item: T) => boolean): void;
  clear(): void;
  readonly size: number;
}

export function createPool<T>(capacity: number, make: () => T): Pool<T> {
  const items = Array.from({ length: capacity }, make);
  let live = 0;

  const swap = (a: number, b: number): void => {
    const item = items[a];
    items[a] = items[b];
    items[b] = item;
  };

  return {
    take() {
      if (live < capacity) return items[live++];
      for (let i = 1; i < capacity; i++) swap(i - 1, i);
      return items[capacity - 1];
    },
    sweep(keep) {
      let kept = 0;
      for (let i = 0; i < live; i++) {
        if (!keep(items[i])) continue;
        if (i !== kept) swap(i, kept);
        kept++;
      }
      live = kept;
    },
    clear() {
      live = 0;
    },
    get size() {
      return live;
    },
  };
}
