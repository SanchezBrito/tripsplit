import { formatAmountInput, parseAmountInput } from '@/lib/money';

import type { SplitInput } from './build-shares';
import { SplitError } from './split';
import type { Expense, SplitMode } from './types';

/** What the split editor holds while the user types. Texts are parsed on save. */
export type SplitState = {
  mode: SplitMode;
  /** Equal mode: who takes part. */
  included: string[];
  /** Percent mode: "33,33" per person. */
  percents: Record<string, string>;
  /** Amount mode: "12,50" per person, in the expense currency. */
  amounts: Record<string, string>;
};

/** Percentages are read like an amount with 2 decimals: "33,33" -> 3333 basis points. */
export function parsePercent(text: string): number | null {
  if (text.trim() === '') return 0;
  return parseAmountInput(text, 'EUR');
}

function parseOptionalAmount(text: string, currency: string): number | null {
  if (text.trim() === '') return 0;
  return parseAmountInput(text, currency);
}

/** Converts the editor state to the input of `buildShares`. */
export function toSplitInput(state: SplitState, memberIds: string[], currency: string): SplitInput {
  switch (state.mode) {
    case 'equal':
      return { mode: 'equal', participants: memberIds.filter((id) => state.included.includes(id)) };
    case 'percent':
      return {
        mode: 'percent',
        parts: memberIds.map((userId) => {
          const basisPoints = parsePercent(state.percents[userId] ?? '');
          if (basisPoints === null) throw new SplitError('split.errors.invalidAmount');
          return { userId, basisPoints };
        }),
      };
    case 'amount':
      return {
        mode: 'amount',
        parts: memberIds.map((userId) => {
          const amount = parseOptionalAmount(state.amounts[userId] ?? '', currency);
          if (amount === null) throw new SplitError('split.errors.invalidAmount');
          return { userId, amount };
        }),
      };
  }
}

/** Starting state: everyone in equal parts, or what an existing expense had. */
export function initialSplitState(
  memberIds: string[],
  locale: string,
  expense?: Expense,
): SplitState {
  const state: SplitState = { mode: 'equal', included: memberIds, percents: {}, amounts: {} };
  if (!expense) return state;

  state.mode = expense.splitMode;
  state.included = expense.shares.map((share) => share.userId);
  for (const share of expense.shares) {
    if (expense.splitMode === 'percent') {
      state.percents[share.userId] = formatAmountInput(share.weight, 'EUR', locale);
    } else if (expense.splitMode === 'amount') {
      state.amounts[share.userId] = formatAmountInput(share.weight, expense.currency, locale);
    }
  }
  return state;
}
