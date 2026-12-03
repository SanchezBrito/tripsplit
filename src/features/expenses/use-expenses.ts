import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';

import i18n from '@/i18n';
import { showMessage } from '@/lib/confirm';
import { mutationKeys } from '@/lib/query-client';

import { TripError } from '@/features/trips/api';
import { tripKeys } from '@/features/trips/use-trips';

import * as api from './api';
import type { Expense } from './types';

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

/**
 * Saving an expense must survive having no connection and the app being closed: the
 * function is registered once on the client (not per screen), so a saved-for-later
 * expense can be sent after a restart.
 */
export function registerOfflineMutations(client: QueryClient) {
  client.setMutationDefaults(mutationKeys.saveExpense, {
    mutationFn: (input: api.SaveExpenseInput) => api.saveExpense(input),
    onSettled: () => client.invalidateQueries({ queryKey: tripKeys.all }),
    onError: (error) => {
      // A pending expense the server refused (e.g. the trip was deleted meanwhile).
      const key = error instanceof TripError ? error.key : 'trips.errors.generic';
      showMessage(i18n.t('offline.failedTitle'), i18n.t(key as 'trips.errors.generic'));
    },
  });
}

/** The expense as the list shows it, before the server has it. */
export function pendingExpense(input: api.SaveExpenseInput & { id: string }): Expense {
  return { ...input, kind: 'expense', pending: true };
}

/**
 * Saves an expense. It appears in the list at once (marked as pending); without
 * connection it waits and is sent when the connection comes back.
 * The id must be chosen by the caller, so sending it twice never creates two expenses.
 */
export function useSaveExpense() {
  const queryClient = useQueryClient();
  return useMutation<string, Error, api.SaveExpenseInput & { id: string }>({
    mutationKey: mutationKeys.saveExpense,
    onMutate: async (input) => {
      const key = expenseKeys.list(input.tripId);
      await queryClient.cancelQueries({ queryKey: key });
      queryClient.setQueryData<Expense[]>(key, (old = []) => [
        pendingExpense(input),
        ...old.filter((expense) => expense.id !== input.id),
      ]);
    },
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
