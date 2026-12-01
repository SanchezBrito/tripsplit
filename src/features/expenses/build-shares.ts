import {
  splitByAmounts,
  splitByPercentages,
  splitEqually,
  SplitError,
  splitProportionally,
} from './split';
import type { ExpenseShare } from './types';

/** What the form collected, per split mode. */
export type SplitInput =
  | { mode: 'equal'; participants: string[] }
  /** basisPoints: 33.33 % = 3333. People with 0 don't take part. */
  | { mode: 'percent'; parts: { userId: string; basisPoints: number }[] }
  /** amount: minor units of the expense currency. People with 0 don't take part. */
  | { mode: 'amount'; parts: { userId: string; amount: number }[] };

/**
 * Turns the form's split into the shares stored in the database: in the trip currency,
 * adding up exactly to `tripAmountMinor`, plus the typed weight to edit it later.
 *
 * @param amountMinor     total in the expense currency (what the receipt says)
 * @param tripAmountMinor the same total converted to the trip currency
 * @throws SplitError with an i18n key when the split doesn't add up
 */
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
      // The typed amounts must add up to the receipt, in the receipt's currency...
      const typed = splitByAmounts(amountMinor, parts);
      // ...and are then carried to the trip currency keeping their proportions.
      return splitProportionally(tripAmountMinor, typed).map((share, index) => ({
        userId: share.userId,
        shareMinor: share.amount,
        weight: (typed[index] as { amount: number }).amount,
      }));
    }
  }
}
