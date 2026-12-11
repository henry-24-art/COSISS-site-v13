/** Runs once when a server instance starts, before it answers any request. With Redis (on Vercel), every saved
 *  document is read here, so the first page an instance serves already sees all the records. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { STORAGE, EPHEMERAL, preloadRemote } = await import("./lib/data/persist");
  if (STORAGE === "redis") {
    try { await preloadRemote(); } catch (e) { console.error("[data] Could not load from Redis at start; will retry on the first request:", e); }
  }
  if (EPHEMERAL) console.warn("[data] No database is connected, so records are kept in /tmp and are lost when this instance stops. Add Upstash Redis to the project in Vercel.");
}
