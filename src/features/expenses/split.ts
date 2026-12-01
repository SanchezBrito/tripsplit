/**
 * How a shared expense is divided between people.
 * Everything works in integer minor units (cents), so no amount is ever lost or invented:
 * the shares always add up exactly to the expense amount.
 */

export type Share = { userId: string; amount: number };

export class SplitError extends Error {
  constructor(
    /** i18n key explaining the problem to the user. */
    public readonly key:
      | 'split.errors.noParticipants'
      | 'split.errors.invalidAmount'
      | 'split.errors.percentagesMustSum100'
      | 'split.errors.amountsMustSumTotal'
      | 'split.errors.duplicateParticipant',
  ) {
    super(key);
    this.name = 'SplitError';
  }
}

function assertValidTotal(total: number) {
  if (!Number.isSafeInteger(total) || total <= 0)
    throw new SplitError('split.errors.invalidAmount');
}

function assertUnique(userIds: readonly string[]) {
  if (userIds.length === 0) throw new SplitError('split.errors.noParticipants');
  if (new Set(userIds).size !== userIds.length) {
    throw new SplitError('split.errors.duplicateParticipant');
  }
}

/**
 * Distributes `total` proportionally to integer `weights` using the largest remainder
 * method: everyone gets the rounded-down part, and the leftover cents go one by one to
 * the biggest fractional parts (ties: list order). The result always sums to `total`.
 */
function distribute(
  total: number,
  userIds: readonly string[],
  weights: readonly number[],
): Share[] {
  const weightSum = weights.reduce((sum, weight) => sum + weight, 0);
  const exact = weights.map((weight) => (total * weight) / weightSum);
  const shares = exact.map((value, index) => ({
    userId: userIds[index] as string,
    amount: Math.floor(value),
  }));

  let leftover = total - shares.reduce((sum, share) => sum + share.amount, 0);
  const byRemainder = exact
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index);

  for (const { index } of byRemainder) {
    if (leftover === 0) break;
    (shares[index] as Share).amount += 1;
    leftover -= 1;
  }
  return shares;
}

/** 10,00 € between 3 people -> 3,34 + 3,33 + 3,33. */
export function splitEqually(total: number, userIds: readonly string[]): Share[] {
  assertValidTotal(total);
  assertUnique(userIds);
  return distribute(
    total,
    userIds,
    userIds.map(() => 1),
  );
}

/**
 * Percentages in basis points (integers: 33,33 % = 3333) so they can add up to exactly 10000.
 */
export function splitByPercentages(
  total: number,
  parts: readonly { userId: string; basisPoints: number }[],
): Share[] {
  assertValidTotal(total);
  assertUnique(parts.map((part) => part.userId));
  const valid = parts.every((part) => Number.isInteger(part.basisPoints) && part.basisPoints >= 0);
  const sum = parts.reduce((acc, part) => acc + part.basisPoints, 0);
  if (!valid || sum !== 10_000) throw new SplitError('split.errors.percentagesMustSum100');
  return distribute(
    total,
    parts.map((part) => part.userId),
    parts.map((part) => part.basisPoints),
  );
}

/** Each person's exact amount. They must add up to the total. */
export function splitByAmounts(total: number, parts: readonly Share[]): Share[] {
  assertValidTotal(total);
  assertUnique(parts.map((part) => part.userId));
  const valid = parts.every((part) => Number.isSafeInteger(part.amount) && part.amount >= 0);
  const sum = parts.reduce((acc, part) => acc + part.amount, 0);
  if (!valid || sum !== total) throw new SplitError('split.errors.amountsMustSumTotal');
  return parts.map((part) => ({ ...part }));
}

/**
 * Splits a total in proportion to some weights, without losing a cent. Used to move a
 * split typed in one currency (the receipt) into another (the trip): the shares keep
 * their proportions and still add up exactly to the converted total.
 */
export function splitProportionally(total: number, weights: readonly Share[]): Share[] {
  assertValidTotal(total);
  assertUnique(weights.map((weight) => weight.userId));
  const valid = weights.every(
    (weight) => Number.isSafeInteger(weight.amount) && weight.amount >= 0,
  );
  const sum = weights.reduce((acc, weight) => acc + weight.amount, 0);
  if (!valid || sum <= 0) throw new SplitError('split.errors.noParticipants');
  return distribute(
    total,
    weights.map((weight) => weight.userId),
    weights.map((weight) => weight.amount),
  );
}
