// The smallest interface both databases can offer: JSON records in named collections.
export const COLLECTIONS = ['settings', 'sessions', 'places', 'docs', 'texts'] as const;
export type Collection = (typeof COLLECTIONS)[number];
export interface Row { id: string; value: unknown }
export interface KV {
  all(c: Collection): Promise<Row[]>;
  get(c: Collection, id: string): Promise<unknown>;
  /** Writes every row or none. */
  put(rows: ({ c: Collection } & Row)[]): Promise<void>;
  del(rows: { c: Collection; id: string }[]): Promise<void>;
  clear(): Promise<void>;
}
