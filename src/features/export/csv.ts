import { currencyDecimals, fromMinorUnits } from '@/lib/money';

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
  shares: Map<string, number>;
};

export function csvFormat(locale: string): { separator: string; decimal: string } {
  const decimal = new Intl.NumberFormat(locale).format(1.5).includes(',') ? ',' : '.';
  return { separator: decimal === ',' ? ';' : ',', decimal };
}

export function csvCell(value: string, separator: string): string {
  let text = value;
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  if (text.includes(separator) || /["\r\n]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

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
  return `﻿${[header, ...lines].join('\r\n')}\r\n`;
}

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
