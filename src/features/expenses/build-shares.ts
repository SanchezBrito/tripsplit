import {
  splitByAmounts,
  splitByPercentages,
  splitEqually,
  SplitError,
  splitProportionally,
} from './split';
import type { ExpenseShare } from './types';

export type SplitInput =
  | { mode: 'equal'; participants: string[] }
  | { mode: 'percent'; parts: { userId: string; basisPoints: number }[] }
  | { mode: 'amount'; parts: { userId: string; amount: number }[] };

export function buildShares(
  amountMinor: number,
  tripAmountMinor: number,
  input: SplitInput,
): ExpenseShare[] {
  switch (input.mode) {
    case 'equal':
      return splitEqually(tripAmountMinor, input.participants).map((share) => ({
        userId: share.userId,
        shareMinor: share.amount,
        weight: 1,
      }));

    case 'percent': {
      const parts = input.parts.filter((part) => part.basisPoints > 0);
      if (parts.length === 0) throw new SplitError('split.errors.noParticipants');
      return splitByPercentages(tripAmountMinor, parts).map((share, index) => ({
        userId: share.userId,
        shareMinor: share.amount,
        weight: (parts[index] as { basisPoints: number }).basisPoints,
      }));
    }

    case 'amount': {
      const parts = input.parts.filter((part) => part.amount > 0);
      if (parts.length === 0) throw new SplitError('split.errors.noParticipants');
      const typed = splitByAmounts(amountMinor, parts);
      return splitProportionally(tripAmountMinor, typed).map((share, index) => ({
        userId: share.userId,
        shareMinor: share.amount,
        weight: (typed[index] as { amount: number }).amount,
      }));
    }
  }
}
