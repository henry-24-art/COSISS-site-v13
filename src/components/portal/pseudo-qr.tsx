/** A QR-style pattern drawn from a string, so cards and tickets look right in the prototype.
 *  It is NOT a scannable code: real signed QR codes come from the API (TKT-01, DOC-05). */
export function PseudoQr({ value, size = 120, className = "" }: { value: string; size?: number; className?: string }) {
  const n = 21;
  let h = 2166136261;
  for (const c of value) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  const bit = (x: number, y: number) => { let v = (h ^ Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263)) >>> 0; v = Math.imul(v ^ (v >>> 13), 1274126177) >>> 0; return (v & 7) < 3; };
  const finder = (x: number, y: number) => {
    for (const [fx, fy] of [[0, 0], [n - 7, 0], [0, n - 7]]) {
      const dx = x - fx, dy = y - fy;
      if (dx >= 0 && dx < 7 && dy >= 0 && dy < 7) return dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4) ? 1 : 0;
      if (dx >= -1 && dx <= 7 && dy >= -1 && dy <= 7) return 0;
    }
    return -1;
  };
  const cells: string[] = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const f = finder(x, y); if (f === 1 || (f === -1 && bit(x, y))) cells.push(`M${x} ${y}h1v1h-1z`); }
  return (
    <svg viewBox={`-1 -1 ${n + 2} ${n + 2}`} width={size} height={size} className={className} role="img" aria-label="Sample code, not scannable">
      <rect x="-1" y="-1" width={n + 2} height={n + 2} fill="#fff" />
      <path d={cells.join("")} fill="#0b1d45" />
    </svg>
  );
}
