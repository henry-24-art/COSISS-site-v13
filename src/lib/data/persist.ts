import "server-only";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { after } from "next/server";
import { Redis } from "@upstash/redis";

/** Where the site keeps its records (accounts, invoices, donations, the audit log, website content).
 *
 *  - "redis": a hosted Upstash Redis database, used when its REST URL and token are set (on Vercel, adding Upstash
 *    from the Marketplace sets them). Needed on Vercel, whose own disk doesn't keep files.
 *  - "disk": JSON files under CONTENT_DIR (default ./.data). For running on a computer or a server with a disk.
 *
 *  Each area is one JSON document ("records", "audit", "content", "verify"). The stores keep the documents in
 *  memory and call scheduleSave() after a change; every changed document is written once, a moment later. With Redis,
 *  each document also has a version number, so a server instance notices another one's changes (syncFromRemote) and
 *  reloads that document. The Go API and Postgres in the TRD replace this. */

const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
export const STORAGE: "redis" | "disk" = REDIS_URL && REDIS_TOKEN ? "redis" : "disk";
/** On Vercel without a database only /tmp can be written, and it is lost when the instance stops. */
export const EPHEMERAL = STORAGE === "disk" && !!process.env.VERCEL;
export const DATA_DIR = process.env.CONTENT_DIR || (process.env.VERCEL ? "/tmp/cosiss-data" : join(process.cwd(), ".data"));
const DOCS = ["records", "audit", "content", "verify"] as const;
const docKey = (n: string) => `cosiss:doc:${n}`;
const verKey = (n: string) => `cosiss:ver:${n}`;
const sha = (s: string) => createHash("sha1").update(s).digest("hex");

type Saver = { read: () => unknown; apply?: (value: unknown) => void };
type Reg = {
  savers: Map<string, Saver>; timer: ReturnType<typeof setTimeout> | null;
  // Redis only
  client?: Redis; cache: Map<string, unknown>; versions: Map<string, number>; loaded: Set<string>; hashes: Map<string, string>;
  flushing: Promise<void> | null; dirty: boolean; syncedAt: number; preloading: Promise<void> | null;
};
const g = globalThis as unknown as { __cosissPersist?: Reg };
const reg: Reg = (g.__cosissPersist ??= {
  savers: new Map(), timer: null, cache: new Map(), versions: new Map(), loaded: new Set(), hashes: new Map(),
  flushing: null, dirty: false, syncedAt: 0, preloading: null,
});

const redis = () => (reg.client ??= new Redis({ url: REDIS_URL!, token: REDIS_TOKEN!, automaticDeserialization: false }));

/** A document as last saved, or null. With Redis it comes from what preloadRemote() fetched. */
export function loadJson<T>(name: string): T | null {
  if (STORAGE === "redis") return (reg.cache.get(name) as T | undefined) ?? null;
  try { return JSON.parse(readFileSync(join(DATA_DIR, `${name}.json`), "utf8")) as T; } catch { return null; }
}

export function saveJson(name: string, value: unknown) {
  mkdirSync(DATA_DIR, { recursive: true });
  const file = join(DATA_DIR, `${name}.json`);
  writeFileSync(`${file}.tmp`, JSON.stringify(value));
  renameSync(`${file}.tmp`, file);
}

/** Each store registers how to read its current state and, for Redis, how to take a newer copy from elsewhere. */
export function registerSaver(name: string, read: () => unknown, apply?: (value: unknown) => void) { reg.savers.set(name, { read, apply }); }

/** Ask for a save. Several calls in one request become one write per changed document. */
export function scheduleSave() {
  if (STORAGE === "redis") return flushSoon();
  if (reg.timer) return;
  reg.timer = setTimeout(() => {
    reg.timer = null;
    for (const [name, s] of reg.savers) {
      try { saveJson(name, s.read()); } catch (e) { console.error(`[data] Could not save ${name}:`, e); }
    }
  }, 50);
}

/* ---------------- Redis ---------------- */

function flushSoon() {
  reg.dirty = true;
  if (!reg.flushing) {
    reg.flushing = (async () => {
      await new Promise((r) => setTimeout(r, 25));
      while (reg.dirty) { reg.dirty = false; await flushRemote(); }
    })().catch((e) => console.error("[data] Could not save to Redis:", e)).finally(() => { reg.flushing = null; });
  }
  // On Vercel the function would otherwise be frozen right after the response, before the save ran.
  try { after(reg.flushing); } catch { /* not inside a request */ }
}

async function flushRemote() {
  const changed: { name: string; body: string; hash: string }[] = [];
  for (const [name, s] of reg.savers) {
    // Never write a document this instance hasn't read first: that would replace the saved one with an empty copy.
    if (!reg.loaded.has(name)) { console.warn(`[data] Not saving ${name}: it was never loaded from Redis.`); continue; }
    const body = JSON.stringify(s.read());
    const hash = sha(body);
    if (reg.hashes.get(name) !== hash) changed.push({ name, body, hash });
  }
  if (!changed.length) return;
  const p = redis().pipeline();
  for (const c of changed) { p.set(docKey(c.name), c.body); p.incr(verKey(c.name)); }
  const res = await p.exec<unknown[]>();
  changed.forEach((c, i) => { reg.hashes.set(c.name, c.hash); reg.versions.set(c.name, Number(res[i * 2 + 1])); });
}

/** Reads every document once when a server instance starts (instrumentation.ts), before any page runs. */
export async function preloadRemote() {
  if (STORAGE !== "redis") return;
  reg.preloading ??= (async () => {
    const vals = await redis().mget<(string | null)[]>(...DOCS.flatMap((n) => [docKey(n), verKey(n)]));
    DOCS.forEach((name, i) => take(name, vals[i * 2], Number(vals[i * 2 + 1] ?? 0)));
    reg.syncedAt = Date.now();
    console.info(`[data] Loaded ${DOCS.length} documents from Redis.`);
  })().catch((e) => { reg.preloading = null; throw e; });
  return reg.preloading;
}

function take(name: string, json: string | null, version: number) {
  const value = json ? JSON.parse(json) : null;
  reg.cache.set(name, value);
  reg.versions.set(name, version);
  reg.hashes.set(name, json ? sha(json) : "");
  reg.loaded.add(name);
  if (value !== null) reg.savers.get(name)?.apply?.(value);
}

/** Picks up changes another server instance saved. Cheap: one request for four version numbers, and the documents
 *  only when they changed. Call it at the start of anything that reads records. */
export async function syncFromRemote() {
  if (STORAGE !== "redis") return;
  if (DOCS.some((n) => !reg.loaded.has(n))) {
    try { await preloadRemote(); } catch (e) { console.error("[data] Could not load from Redis:", e); }
    return;
  }
  if (Date.now() - reg.syncedAt < 500 || reg.flushing) return;
  try {
    const vers = (await redis().mget<(string | null)[]>(...DOCS.map(verKey))).map((v: string | null) => Number(v ?? 0));
    const stale = DOCS.filter((n, i) => vers[i] !== (reg.versions.get(n) ?? 0));
    if (stale.length) {
      const docs = await redis().mget<(string | null)[]>(...stale.map(docKey));
      stale.forEach((n, i) => take(n, docs[i], vers[DOCS.indexOf(n)]));
    }
    reg.syncedAt = Date.now();
  } catch (e) {
    console.error("[data] Could not check Redis for changes:", e);
  }
}
