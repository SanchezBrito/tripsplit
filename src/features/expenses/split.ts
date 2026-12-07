export type Share = { userId: string; amount: number };

export class SplitError extends Error {
  constructor(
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

export function splitEqually(total: number, userIds: readonly string[]): Share[] {
  assertValidTotal(total);
  assertUnique(userIds);
  return distribute(
    total,
    userIds,
    userIds.map(() => 1),
  );
}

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

export function splitByAmounts(total: number, parts: readonly Share[]): Share[] {
  assertValidTotal(total);
  assertUnique(parts.map((part) => part.userId));
  const valid = parts.every((part) => Number.isSafeInteger(part.amount) && part.amount >= 0);
  const sum = parts.reduce((acc, part) => acc + part.amount, 0);
  if (!valid || sum !== total) throw new SplitError('split.errors.amountsMustSumTotal');
  return parts.map((part) => ({ ...part }));
}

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
