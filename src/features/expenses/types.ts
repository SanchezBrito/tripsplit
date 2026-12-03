export const SPLIT_MODES = ['equal', 'percent', 'amount'] as const;
export type SplitMode = (typeof SPLIT_MODES)[number];

export type ExpenseKind = 'expense' | 'settlement';

export type ExpenseShare = {
  userId: string;
  /** This person's part, in minor units of the trip currency. */
  shareMinor: number;
  /** What was typed: 1 (equal), basis points (percent) or minor units of the expense currency (amount). */
  weight: number;
};

export type Expense = {
  id: string;
  tripId: string;
  blockId: string | null;
  paidBy: string;
  description: string;
  /** What was paid, in the receipt's currency. */
  amountMinor: number;
  currency: string;
  /** The same amount in the trip currency (converted with `rate` on the day of the expense). */
  tripAmountMinor: number;
  rate: number;
  splitMode: SplitMode;
  /** "settlement": a recorded payment between two people (not spending). */
  kind: ExpenseKind;
  /** "YYYY-MM-DD" */
  spentOn: string;
  shares: ExpenseShare[];
  /** Saved on this phone without connection; not on the server yet. */
  pending?: boolean;
};
