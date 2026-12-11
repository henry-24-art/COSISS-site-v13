/** Shared formatting. Dates are shown in Malawi time, money in Malawi kwacha. */
export const mwk = (n: number) => `MWK ${Math.round(n).toLocaleString("en-GB")}`;
export const day = (d: string) => new Date(d.length === 10 ? `${d}T12:00:00` : d).toLocaleDateString("en-GB", { dateStyle: "medium", timeZone: "Africa/Blantyre" });
export const dayTime = (d: string | number) => new Date(d).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Blantyre" });
export const shortDay = (d: string) => new Date(d.length === 10 ? `${d}T12:00:00` : d).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Blantyre" });
export const daysUntil = (d: string) => Math.ceil((new Date(d.length === 10 ? `${d}T23:59:59` : d).getTime() - Date.now()) / 86_400_000);
export const pct = (a: number, b: number) => (b === 0 ? "0%" : `${Math.round((a / b) * 100)}%`);
export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-GB")} ${n === 1 ? one : many}`;
