import { describe, expect, it } from '@jest/globals';

import { buildReportHtml, escapeHtml } from './report-html';

describe('escapeHtml', () => {
  it('turns markup into plain text', () => {
    expect(escapeHtml('<script>alert("x")</script> & \'y\'')).toBe(
      '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;y&#39;',
    );
  });
});

describe('buildReportHtml', () => {
  const html = buildReportHtml({
    title: 'Lisboa <b>2027</b>',
    subtitle: 'Lisboa · 12–16 mar 2027',
    figures: [['Gastado', '1.240,00 €']],
    tables: [
      {
        title: 'Gastos',
        headers: ['Fecha', 'Concepto', 'Importe'],
        rows: [['2027-03-12', '<img src=x onerror=alert(1)>', '60,00 €']],
        numeric: [2],
      },
      { title: 'Vacía', headers: ['A'], rows: [] },
    ],
    footer: 'Hecho con TripSplit',
    lang: 'es',
  });

  it('escapes every text from the trip', () => {
    expect(html).toContain('Lisboa &lt;b&gt;2027&lt;/b&gt;');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).not.toContain('<img');
    expect(html).not.toContain('<b>');
  });

  it('aligns amounts and leaves out empty tables', () => {
    expect(html).toContain('<td class="num">60,00 €</td>');
    expect(html).not.toContain('Vacía');
    expect(html).toContain('<html lang="es">');
  });
});
