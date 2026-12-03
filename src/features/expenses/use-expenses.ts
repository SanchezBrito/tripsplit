import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { tripKeys } from '@/features/trips/use-trips';

import * as api from './api';

/** Lives under ['trips'], so any trip invalidation (or realtime event) refreshes it too. */
export const expenseKeys = {
  list: (tripId: string) => [...tripKeys.all, 'expenses', tripId] as const,
};

export function useExpenses(tripId: string) {
  return useQuery({
    queryKey: expenseKeys.list(tripId),
    queryFn: () => api.fetchExpenses(tripId),
  });
}

export function useSaveExpense() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.saveExpense,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tripKeys.all }),
  });
}

export function useSettleDebt(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ from, to, amountMinor }: { from: string; to: string; amountMinor: number }) =>
      api.settleDebt(tripId, from, to, amountMinor),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tripKeys.all }),
  });
}

export function useDeleteExpense() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.deleteExpense,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tripKeys.all }),
  });
}
