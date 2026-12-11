/** CSV with spreadsheet formula injection guarded: risky leading characters get a ' prefix. */
export function toCsv(head: string[], rows: (string | number)[][]) {
  const cell = (v: string | number) => { let s = String(v); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; };
  return [head.map(cell).join(","), ...rows.map((r) => r.map(cell).join(","))].join("\r\n");
}
