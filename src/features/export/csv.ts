import { currencyDecimals, fromMinorUnits } from '@/lib/money';

/**
 * The trip's expenses as a spreadsheet (CSV) that opens in Excel, Numbers or Google
 * Sheets. Pure functions: everything visible comes in as `labels`, already translated.
 */

export type CsvLabels = {
  date: string;
  description: string;
  type: string;
  expense: string;
  payment: string;
  block: string;
  paidBy: string;
  amount: string;
  currency: string;
  /** "Importe en EUR": the amount in the trip currency. */
  tripAmount: string;
  rate: string;
};

export type CsvExpense = {
  spentOn: string;
  description: string;
  kind: 'expense' | 'settlement';
  blockName: string;
  paidBy: string;
  amountMinor: number;
  currency: string;
  tripAmountMinor: number;
  rate: number;
  /** Part of each person (by id), in minor units of the trip currency. */
  shares: Map<string, number>;
};

/**
 * Languages that write decimals with a comma ("12,50") use ";" between columns, which
 * is what Excel expects there. English uses "," and "12.50".
 */
export function csvFormat(locale: string): { separator: string; decimal: string } {
  const decimal = new Intl.NumberFormat(locale).format(1.5).includes(',') ? ',' : '.';
  return { separator: decimal === ',' ? ';' : ',', decimal };
}

/**
 * One cell, safe to open in a spreadsheet:
 *  - text that starts like a formula (=, +, -, @) gets a leading apostrophe, so a
 *    description such as "=HYPERLINK(...)" is shown as text and never runs (CSV injection);
 *  - cells with the separator, quotes or line breaks are quoted.
 */
export function csvCell(value: string, separator: string): string {
  let text = value;
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  if (text.includes(separator) || /["\r\n]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

/** A number for a spreadsheet: plain digits, the locale's decimal mark, no symbol. */
export function csvNumber(minor: number, currency: string, decimal: string): string {
  return fromMinorUnits(minor, currency).toFixed(currencyDecimals(currency)).replace('.', decimal);
}

export function buildExpensesCsv(input: {
  expenses: CsvExpense[];
  people: { id: string; name: string }[];
  tripCurrency: string;
  locale: string;
  labels: CsvLabels;
}): string {
  const { expenses, people, tripCurrency, locale, labels } = input;
  const { separator, decimal } = csvFormat(locale);
  const row = (cells: string[]) => cells.map((cell) => csvCell(cell, separator)).join(separator);

  const header = row([
    labels.date,
    labels.description,
    labels.type,
    labels.block,
    labels.paidBy,
    labels.amount,
    labels.currency,
    labels.tripAmount,
    labels.rate,
    ...people.map((person) => person.name),
  ]);
  const names = new Map(people.map((person) => [person.id, person.name]));
  const lines = expenses.map((expense) =>
    row([
      expense.spentOn,
      expense.description,
      expense.kind === 'settlement' ? labels.payment : labels.expense,
      expense.blockName,
      names.get(expense.paidBy) ?? '',
      csvNumber(expense.amountMinor, expense.currency, decimal),
      expense.currency,
      csvNumber(expense.tripAmountMinor, tripCurrency, decimal),
      String(expense.rate).replace('.', decimal),
      ...people.map((person) => {
        const share = expense.shares.get(person.id);
        return share === undefined ? '' : csvNumber(share, tripCurrency, decimal);
      }),
    ]),
  );
  // The BOM makes Excel read the accents (UTF-8) correctly.
  return `﻿${[header, ...lines].join('\r\n')}\r\n`;
}

/** "Lisboa con amigos" -> "lisboa-con-amigos": a safe file name. */
export function fileSlug(name: string): string {
  const slug = name
    .normalize('NFD')
    .replace(new RegExp(`[${String.fromCharCode(0x300)}-${String.fromCharCode(0x36f)}]`, 'g'), '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return slug || 'tripsplit';
}
