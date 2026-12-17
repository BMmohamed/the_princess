import type ar from "./dictionaries/ar";

/** Widens literal string types so every locale must match the Arabic dictionary's shape. */
type Widen<T> = T extends string
  ? string
  : T extends readonly (infer U)[]
    ? readonly Widen<U>[]
    : { readonly [K in keyof T]: Widen<T[K]> };

export type Dictionary = Widen<typeof ar>;
