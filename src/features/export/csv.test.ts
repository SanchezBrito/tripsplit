import { describe, expect, it } from '@jest/globals';

import { buildExpensesCsv, csvCell, csvFormat, fileSlug, type CsvLabels } from './csv';

const labels: CsvLabels = {
  date: 'Fecha',
  description: 'Concepto',
  type: 'Tipo',
  expense: 'Gasto',
  payment: 'Pago',
  block: 'Bloque',
  paidBy: 'Pagó',
  amount: 'Importe',
  currency: 'Moneda',
  tripAmount: 'Importe en EUR',
  rate: 'Cambio',
};

describe('csvCell', () => {
  it('neutralises formulas so a spreadsheet never runs them', () => {
    expect(csvCell('=HYPERLINK("http://evil")', ';')).toBe('"\'=HYPERLINK(""http://evil"")"');
    expect(csvCell('+34 600', ';')).toBe("'+34 600");
    expect(csvCell('-5', ';')).toBe("'-5");
    expect(csvCell('@SUM(A1)', ';')).toBe("'@SUM(A1)");
  });

  it('quotes separators, quotes and line breaks', () => {
    expect(csvCell('Cena; postre', ';')).toBe('"Cena; postre"');
    expect(csvCell('Cena, postre', ';')).toBe('Cena, postre');
    expect(csvCell('Bar "Lua"', ',')).toBe('"Bar ""Lua"""');
    expect(csvCell('a\nb', ',')).toBe('"a\nb"');
  });
});

describe('csvFormat', () => {
  it('uses ; and a decimal comma for Spanish, , and a point for English', () => {
    expect(csvFormat('es')).toEqual({ separator: ';', decimal: ',' });
    expect(csvFormat('en')).toEqual({ separator: ',', decimal: '.' });
  });
});

describe('buildExpensesCsv', () => {
  it("writes one row per expense with each person's part", () => {
    const csv = buildExpensesCsv({
      expenses: [
        {
          spentOn: '2027-03-12',
          description: 'Cena',
          kind: 'expense',
          blockName: 'Comidas',
          paidBy: 'ana',
          amountMinor: 6000,
          currency: 'EUR',
          tripAmountMinor: 6000,
          rate: 1,
          shares: new Map([
            ['ana', 3000],
            ['ben', 3000],
          ]),
        },
      ],
      people: [
        { id: 'ana', name: 'Ana' },
        { id: 'ben', name: 'Ben' },
      ],
      tripCurrency: 'EUR',
      locale: 'es',
      labels,
    });
    expect(csv.startsWith('﻿')).toBe(true);
    expect(csv.slice(1).split('\r\n')).toEqual([
      'Fecha;Concepto;Tipo;Bloque;Pagó;Importe;Moneda;Importe en EUR;Cambio;Ana;Ben',
      '2027-03-12;Cena;Gasto;Comidas;Ana;60,00;EUR;60,00;1;30,00;30,00',
      '',
    ]);
  });
});

describe('fileSlug', () => {
  it('makes a safe file name', () => {
    expect(fileSlug('Lisboa con amigos ✈️')).toBe('lisboa-con-amigos');
    expect(fileSlug('Málaga / 2027')).toBe('malaga-2027');
    expect(fileSlug('../../etc')).toBe('etc');
    expect(fileSlug('✈️')).toBe('tripsplit');
  });
});
