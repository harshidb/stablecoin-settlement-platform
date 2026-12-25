declare module 'sql.js' {
  interface Statement { bind(values: unknown[]): void; step(): boolean; getAsObject(): Record<string, unknown>; free(): void; }
  class Database { constructor(data?: Uint8Array); run(sql: string, params?: unknown[]): void; exec(sql: string): Array<{ values: unknown[][] }>; prepare(sql: string): Statement; export(): Uint8Array; }
  function initSqlJs(): Promise<{ Database: typeof Database }>;
  export default initSqlJs;
}
