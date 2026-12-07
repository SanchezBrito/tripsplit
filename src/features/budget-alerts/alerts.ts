import type { TripSummary } from '@/features/trips/types';

export const NEAR_LIMIT = 0.8;

export type AlertLevel = 'near' | 'over';

export type BudgetAlert = {
  id: string;
  blockName: string | null;
  level: AlertLevel;
  spentMinor: number;
  budgetMinor: number;
};

export function alertLevel(spentMinor: number, budgetMinor: number): AlertLevel | null {
  if (budgetMinor <= 0) return null;
  if (spentMinor > budgetMinor) return 'over';
  if (spentMinor >= budgetMinor * NEAR_LIMIT) return 'near';
  return null;
}

type Spending = Pick<TripSummary, 'budgetMinor' | 'spentMinor' | 'blocks'>;

export function budgetAlerts(trip: Spending): BudgetAlert[] {
  const alerts: BudgetAlert[] = [];
  const total = alertLevel(trip.spentMinor, trip.budgetMinor);
  if (total) {
    alerts.push({
      id: 'trip',
      blockName: null,
      level: total,
      spentMinor: trip.spentMinor,
      budgetMinor: trip.budgetMinor,
    });
  }
  for (const block of trip.blocks) {
    const level = alertLevel(block.spentMinor, block.amountMinor);
    if (level) {
      alerts.push({
        id: block.id,
        blockName: block.name,
        level,
        spentMinor: block.spentMinor,
        budgetMinor: block.amountMinor,
      });
    }
  }
  return alerts.sort((a, b) => (a.level === b.level ? 0 : a.level === 'over' ? -1 : 1));
}

export type BudgetChange = { blockId: string | null; amountMinor: number };

export function applyChange(
  trip: Spending,
  before: BudgetChange | null,
  after: BudgetChange,
): Spending {
  const delta = (blockId: string) =>
    (after.blockId === blockId ? after.amountMinor : 0) -
    (before?.blockId === blockId ? before.amountMinor : 0);
  return {
    budgetMinor: trip.budgetMinor,
    spentMinor: trip.spentMinor + after.amountMinor - (before?.amountMinor ?? 0),
    blocks: trip.blocks.map((block) => ({
      ...block,
      spentMinor: block.spentMinor + delta(block.id),
    })),
  };
}

export function newAlerts(
  trip: Spending,
  before: BudgetChange | null,
  after: BudgetChange,
): BudgetAlert[] {
  const previous = new Map(budgetAlerts(trip).map((alert) => [alert.id, alert.level]));
  return budgetAlerts(applyChange(trip, before, after)).filter(
    (alert) => previous.get(alert.id) !== alert.level && !(previous.get(alert.id) === 'over'),
  );
}
