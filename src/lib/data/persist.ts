import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** Saves the prototype's records to local disk (TRD 3.5: local storage), so accounts, invoices and the audit log
 *  survive a restart. One JSON file per area under CONTENT_DIR (default ./.data). Writes are batched: every change
 *  in the same request is flushed together a moment later. The Go API and Postgres replace this. */

export const DATA_DIR = process.env.CONTENT_DIR ?? join(process.cwd(), ".data");

export function loadJson<T>(name: string): T | null {
  try { return JSON.parse(readFileSync(join(DATA_DIR, `${name}.json`), "utf8")) as T; } catch { return null; }
}

export function saveJson(name: string, value: unknown) {
  mkdirSync(DATA_DIR, { recursive: true });
  const file = join(DATA_DIR, `${name}.json`);
  writeFileSync(`${file}.tmp`, JSON.stringify(value));
  renameSync(`${file}.tmp`, file);
}

type Reg = { savers: Map<string, () => unknown>; timer: ReturnType<typeof setTimeout> | null };
const g = globalThis as unknown as { __cosissPersist?: Reg };
const reg = (g.__cosissPersist ??= { savers: new Map(), timer: null });

/** Each store registers how to read its current state. */
export function registerSaver(name: string, read: () => unknown) { reg.savers.set(name, read); }

/** Ask for a save. Several calls in one request become one write per file. */
export function scheduleSave() {
  if (reg.timer) return;
  reg.timer = setTimeout(() => {
    reg.timer = null;
    for (const [name, read] of reg.savers) {
      try { saveJson(name, read()); } catch (e) { console.error(`[data] Could not save ${name}:`, e); }
    }
  }, 50);
}
