import { splitEqually, type Share } from '@/features/expenses/split';
import { parseAmountInput } from '@/lib/money';

type ScannedItem = { name: string; quantity: number; amount: string };

export type ReceiptLine = {
  id: string;
  name: string;
  quantity: number;
  amountMinor: number;
};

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
