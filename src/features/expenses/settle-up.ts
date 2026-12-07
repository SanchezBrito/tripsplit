import type { Share } from './split';

export type ExpenseForBalance = {
  paidBy: string;
  amount: number;
  shares: readonly Share[];
};

export type Balance = { userId: string; net: number };

export type Transfer = { from: string; to: string; amount: number };

export function computeBalances(expenses: readonly ExpenseForBalance[]): Balance[] {
  const net = new Map<string, number>();
  const add = (userId: string, delta: number) => net.set(userId, (net.get(userId) ?? 0) + delta);

  for (const expense of expenses) {
    add(expense.paidBy, expense.amount);
    for (const share of expense.shares) add(share.userId, -share.amount);
  }
  return [...net].map(([userId, value]) => ({ userId, net: value }));
}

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

const EXACT_LIMIT = 16;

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
