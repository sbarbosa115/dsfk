/**
 * CSV files for a spreadsheet in Spanish (es-CO): cells split by ";" and decimals written with a comma, which is
 * what Excel expects there, and a byte-order mark so it reads the accents as UTF-8.
 */
export type CsvCell = string | number | null | undefined;

const SEPARATOR = ';';

/** A cell a spreadsheet would run as a formula ("=", "+", "-", "@") is kept as text instead. */
function cell(value: CsvCell): string {
  if (value === null || value === undefined) return '';
  let text = String(value);
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }

  return /[";\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(rows: ReadonlyArray<ReadonlyArray<CsvCell>>): string {
  return rows.map((row) => row.map(cell).join(SEPARATOR)).join('\r\n');
}

/** An API amount ("1500000.50") as a spreadsheet in Spanish reads a number: "1500000,50". */
export function csvAmount(amount: string): string {
  return amount.replace('.', ',');
}

/** Saves `rows` as `<name>-<YYYY-MM-DD>.csv` through the browser's download. */
export function downloadCsv(
  name: string,
  rows: ReadonlyArray<ReadonlyArray<CsvCell>>,
  today: Date = new Date(),
): void {
  const blob = new Blob([`\ufeff${toCsv(rows)}`], {
    type: 'text/csv;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const pad = (n: number) => String(n).padStart(2, '0');
  link.href = url;
  link.download = `${name}-${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
