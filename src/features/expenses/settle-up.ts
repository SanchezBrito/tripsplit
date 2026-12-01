import type { Share } from './split';

/** A paid expense and how it was divided. An individual expense has one share: the payer. */
export type ExpenseForBalance = {
  paidBy: string;
  amount: number;
  shares: readonly Share[];
};

/** Positive: others owe this person. Negative: this person owes others. */
export type Balance = { userId: string; net: number };

export type Transfer = { from: string; to: string; amount: number };

/**
 * Net balance of each person: what they paid minus what they consumed.
 * Balances always add up to 0 (every cent paid was consumed by someone).
 */
export function computeBalances(expenses: readonly ExpenseForBalance[]): Balance[] {
  const net = new Map<string, number>();
  const add = (userId: string, delta: number) => net.set(userId, (net.get(userId) ?? 0) + delta);

  for (const expense of expenses) {
    add(expense.paidBy, expense.amount);
    for (const share of expense.shares) add(share.userId, -share.amount);
  }
  return [...net].map(([userId, value]) => ({ userId, net: value }));
}

/**
 * Settles a group whose balances add up to 0 with at most (size - 1) transfers:
 * repeatedly the biggest debtor pays the biggest creditor.
 */
function settleGreedy(group: readonly Balance[]): Transfer[] {
  const creditors = group.filter((b) => b.net > 0).map((b) => ({ ...b }));
  const debtors = group.filter((b) => b.net < 0).map((b) => ({ ...b, net: -b.net }));
  const transfers: Transfer[] = [];

  while (creditors.length > 0 && debtors.length > 0) {
    creditors.sort((a, b) => b.net - a.net || a.userId.localeCompare(b.userId));
    debtors.sort((a, b) => b.net - a.net || a.userId.localeCompare(b.userId));
    const creditor = creditors[0] as Balance;
    const debtor = debtors[0] as Balance;
    const amount = Math.min(creditor.net, debtor.net);

    transfers.push({ from: debtor.userId, to: creditor.userId, amount });
    creditor.net -= amount;
    debtor.net -= amount;
    if (creditor.net === 0) creditors.shift();
    if (debtor.net === 0) debtors.shift();
  }
  return transfers;
}

/**
 * Splits people into the largest possible number of groups whose balances add up to 0.
 * Each group of size k needs k - 1 transfers, so more groups = fewer transfers:
 * total = people - groups. This is the true minimum.
 *
 * Finding it is exponential (it is NP-hard in general), but with bitmask dynamic
 * programming it takes 2^n steps: instant for the group sizes of a trip.
 */
function zeroSumGroups(balances: readonly Balance[]): Balance[][] {
  const n = balances.length;
  const size = 1 << n;
  const sum = new Array<number>(size).fill(0);
  const best = new Array<number>(size).fill(0);

  for (let mask = 1; mask < size; mask++) {
    const lowest = 31 - Math.clz32(mask & -mask);
    sum[mask] = (sum[mask & (mask - 1)] as number) + (balances[lowest] as Balance).net;
    let max = 0;
    for (let i = 0; i < n; i++) {
      if (mask & (1 << i)) max = Math.max(max, best[mask ^ (1 << i)] as number);
    }
    best[mask] = max + (sum[mask] === 0 ? 1 : 0);
  }

  // Walk back to recover an order in which people were added; every time the running
  // sum hits 0, a group is complete.
  const removed: number[] = [];
  let mask = size - 1;
  while (mask) {
    const bonus = sum[mask] === 0 ? 1 : 0;
    for (let i = 0; i < n; i++) {
      const bit = 1 << i;
      if (mask & bit && (best[mask ^ bit] as number) + bonus === best[mask]) {
        removed.push(i);
        mask ^= bit;
        break;
      }
    }
  }

  const groups: Balance[][] = [];
  let current: Balance[] = [];
  let running = 0;
  for (const index of removed.reverse()) {
    const balance = balances[index] as Balance;
    current.push(balance);
    running += balance.net;
    if (running === 0) {
      groups.push(current);
      current = [];
    }
  }
  return groups;
}

/** Above this many people with a non-zero balance we fall back to the greedy method. */
const EXACT_LIMIT = 16;

/**
 * "Who owes whom" with the minimum number of transfers.
 * Exact for groups up to 16 people with something pending; greedy (at most n - 1) above that.
 */
export function settleUp(balances: readonly Balance[]): Transfer[] {
  const pending = balances
    .filter((b) => b.net !== 0)
    .sort((a, b) => a.userId.localeCompare(b.userId));
  if (pending.reduce((acc, b) => acc + b.net, 0) !== 0) {
    throw new Error('Balances must add up to 0');
  }
  if (pending.length === 0) return [];
  if (pending.length > EXACT_LIMIT) return settleGreedy(pending);
  return zeroSumGroups(pending).flatMap(settleGreedy);
}
