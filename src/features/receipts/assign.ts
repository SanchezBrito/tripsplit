import { splitEqually, type Share } from '@/features/expenses/split';
import { parseAmountInput } from '@/lib/money';

/** A line as the AI returns it (see api.ts). */
type ScannedItem = { name: string; quantity: number; amount: string };

export type ReceiptLine = {
  id: string;
  name: string;
  quantity: number;
  /** Minor units of the receipt currency. */
  amountMinor: number;
};

/** Turns the AI's lines into amounts we can trust; lines without a valid amount are dropped. */
export function toReceiptLines(items: readonly ScannedItem[], currency: string): ReceiptLine[] {
  return items.flatMap((item, index) => {
    const amountMinor = parseAmountInput(item.amount, currency);
    if (!amountMinor || amountMinor <= 0) return [];
    return [
      {
        id: String(index),
        name: item.name.trim().slice(0, 80) || '—',
        quantity: Math.max(1, Math.round(item.quantity)),
        amountMinor,
      },
    ];
  });
}

/**
 * What each person consumed: every line is split equally between the people
 * assigned to it (without losing a cent), and the parts are added up per person.
 * Lines nobody is assigned to are ignored.
 */
export function totalsByPerson(
  lines: readonly ReceiptLine[],
  assignees: Readonly<Record<string, readonly string[]>>,
): Share[] {
  const totals = new Map<string, number>();
  for (const line of lines) {
    const people = assignees[line.id] ?? [];
    if (people.length === 0) continue;
    for (const share of splitEqually(line.amountMinor, people)) {
      totals.set(share.userId, (totals.get(share.userId) ?? 0) + share.amount);
    }
  }
  return [...totals].map(([userId, amount]) => ({ userId, amount }));
}
