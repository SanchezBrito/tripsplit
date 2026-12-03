import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { tripKeys } from '@/features/trips/use-trips';

import * as api from './api';
import type { PlanFormValues } from './plan';

/** Under ['trips'], so realtime changes from trip mates refresh it too. */
const planKey = (tripId: string) => [...tripKeys.all, 'plan', tripId] as const;

export function usePlan(tripId: string) {
  return useQuery({ queryKey: planKey(tripId), queryFn: () => api.fetchPlan(tripId) });
}

export function useSavePlan(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, values }: { id?: string; values: PlanFormValues }) =>
      id ? api.updatePlan(id, values) : api.addPlan(tripId, values),
    onSettled: () => queryClient.invalidateQueries({ queryKey: planKey(tripId) }),
  });
}

export function useDeletePlan(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.deletePlan(id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: planKey(tripId) }),
  });
}
