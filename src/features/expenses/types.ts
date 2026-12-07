export const SPLIT_MODES = ['equal', 'percent', 'amount'] as const;
export type SplitMode = (typeof SPLIT_MODES)[number];

export type ExpenseKind = 'expense' | 'settlement';

export type ExpenseShare = {
  userId: string;
  shareMinor: number;
  weight: number;
};

export type Expense = {
  id: string;
  tripId: string;
  blockId: string | null;
  paidBy: string;
  description: string;
  amountMinor: number;
  currency: string;
  tripAmountMinor: number;
  rate: number;
  splitMode: SplitMode;
  kind: ExpenseKind;
  spentOn: string;
  shares: ExpenseShare[];
  pending?: boolean;
};
