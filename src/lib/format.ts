/** Shared formatting. Dates are shown in Malawi time, money in Malawi kwacha. */
/** Times without a zone ("2027-01-20T14:00", as a datetime-local field gives them) are Malawi time (UTC+2, no DST). */
export const toDate = (d: string | number) =>
  typeof d === "number" ? new Date(d)
  : d.length === 10 ? new Date(`${d}T12:00:00+02:00`)
  : /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(d) ? new Date(`${d.length === 16 ? `${d}:00` : d}+02:00`)
  : new Date(d);
/** "Now" as a zone-less Malawi time, the same shape the forms and records use. */
export const localStamp = () => new Date(Date.now() + 2 * 3600_000).toISOString().slice(0, 16);
export const mwk = (n: number) => `MWK ${Math.round(n).toLocaleString("en-GB")}`;
export const day = (d: string) => toDate(d).toLocaleDateString("en-GB", { dateStyle: "medium", timeZone: "Africa/Blantyre" });
export const dayTime = (d: string | number) => toDate(d).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Blantyre" });
export const shortDay = (d: string) => toDate(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Blantyre" });
export const daysUntil = (d: string) => Math.ceil((toDate(d.length === 10 ? `${d}T23:59` : d).getTime() - Date.now()) / 86_400_000);
export const pct = (a: number, b: number) => (b === 0 ? "0%" : `${Math.round((a / b) * 100)}%`);
export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-GB")} ${n === 1 ? one : many}`;
