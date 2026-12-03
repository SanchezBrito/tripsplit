/**
 * The trip's summary as a printable page (turned into a PDF on the phone). Pure: it gets
 * the texts already translated and formatted, and only puts them in place.
 * Everything is escaped: a trip or expense name can never become HTML or script.
 */

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export type ReportTable = {
  title: string;
  headers: string[];
  rows: string[][];
  /** Columns aligned to the right (amounts), by index. */
  numeric?: number[];
};

export type ReportInput = {
  title: string;
  subtitle: string;
  /** Big figures under the title: [label, value]. */
  figures: [string, string][];
  tables: ReportTable[];
  footer: string;
  lang: string;
};

/** Ink colors of the printed page (paper, not the app's theme). */
const INK = { text: '#14202E', soft: '#5B6B7D', line: '#D9E0E8', accent: '#B5651D' } as const;

function table({ title, headers, rows, numeric = [] }: ReportTable): string {
  const align = (index: number) => (numeric.includes(index) ? ' class="num"' : '');
  const head = headers.map((cell, i) => `<th${align(i)}>${escapeHtml(cell)}</th>`).join('');
  const body = rows
    .map(
      (row) =>
        `<tr>${row.map((cell, i) => `<td${align(i)}>${escapeHtml(cell)}</td>`).join('')}</tr>`,
    )
    .join('');
  return `<section><h2>${escapeHtml(title)}</h2><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></section>`;
}

export function buildReportHtml(input: ReportInput): string {
  const figures = input.figures
    .map(
      ([label, value]) =>
        `<div class="figure"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`,
    )
    .join('');
  const lang = /^[a-z]{2}$/.test(input.lang) ? input.lang : 'en';
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(input.title)}</title>
<style>
  @page { margin: 18mm 14mm; }
  body { font-family: -apple-system, 'Helvetica Neue', Arial, sans-serif; color: ${INK.text}; font-size: 11pt; margin: 0; }
  h1 { font-size: 22pt; margin: 0 0 2pt; }
  .subtitle { color: ${INK.soft}; margin: 0 0 14pt; }
  .figures { display: flex; gap: 18pt; flex-wrap: wrap; padding: 10pt 0 14pt; border-bottom: 2pt solid ${INK.accent}; margin-bottom: 8pt; }
  .figure span { display: block; color: ${INK.soft}; font-size: 9pt; }
  .figure strong { font-size: 15pt; }
  h2 { font-size: 12pt; margin: 16pt 0 6pt; }
  table { width: 100%; border-collapse: collapse; }
  th, td { text-align: left; padding: 4pt 6pt 4pt 0; border-bottom: 0.5pt solid ${INK.line}; vertical-align: top; }
  th { font-size: 9pt; color: ${INK.soft}; font-weight: 600; }
  .num { text-align: right; white-space: nowrap; }
  footer { margin-top: 20pt; color: ${INK.soft}; font-size: 8pt; }
  section { break-inside: avoid; }
</style>
</head>
<body>
<h1>${escapeHtml(input.title)}</h1>
<p class="subtitle">${escapeHtml(input.subtitle)}</p>
<div class="figures">${figures}</div>
${input.tables
  .filter((t) => t.rows.length > 0)
  .map(table)
  .join('\n')}
<footer>${escapeHtml(input.footer)}</footer>
</body>
</html>`;
}
