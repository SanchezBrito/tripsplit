import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/features/auth/auth-provider';

import * as api from './api';
import type { BlockFormValues, TripFormValues } from './schemas';

/**
 * Query keys. Everything about trips lives under ['trips'], so one
 * invalidation (after a change, or a realtime event) refreshes list and detail.
 */
export const tripKeys = {
  all: ['trips'] as const,
  list: (userId: string | undefined) => ['trips', 'list', userId] as const,
  detail: (id: string, userId: string | undefined) => ['trips', 'detail', id, userId] as const,
};

function useUserId() {
  return useAuth().session?.user.id;
}

export function useTrips() {
  const userId = useUserId();
  return useQuery({
    queryKey: tripKeys.list(userId),
    queryFn: () => api.fetchTrips(userId),
  });
}

export function useTrip(id: string) {
  const userId = useUserId();
  return useQuery({
    queryKey: tripKeys.detail(id, userId),
    queryFn: () => api.fetchTrip(id, userId),
  });
}

/** Shared mutation setup: refresh every trip query when it succeeds. */
function useTripMutation<TVariables, TResult>(fn: (variables: TVariables) => Promise<TResult>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tripKeys.all }),
  });
}

export function useCreateTrip() {
  return useTripMutation((values: TripFormValues) => api.createTrip(values));
}

export function useUpdateTrip(id: string) {
  return useTripMutation((values: TripFormValues) => api.updateTrip(id, values));
}

export function useSetTripCompleted() {
  return useTripMutation(({ id, completed }: { id: string; completed: boolean }) =>
    api.setTripCompleted(id, completed),
  );
}

export function useDeleteTrip() {
  return useTripMutation((id: string) => api.deleteTrip(id));
}

export function useJoinTrip() {
  return useTripMutation((code: string) => api.joinTrip(code));
}

export function useRegenerateInviteCode() {
  return useTripMutation((tripId: string) => api.regenerateInviteCode(tripId));
}

export function useTransferOwnership() {
  return useTripMutation(({ tripId, userId }: { tripId: string; userId: string }) =>
    api.transferOwnership(tripId, userId),
  );
}

export function useAddGuest() {
  return useTripMutation(({ tripId, name }: { tripId: string; name: string }) =>
    api.addGuest(tripId, name),
  );
}

export function useRenameGuest() {
  return useTripMutation(({ guestId, name }: { guestId: string; name: string }) =>
    api.renameGuest(guestId, name),
  );
}

export function useClaimGuest() {
  return useTripMutation((guestId: string) => api.claimGuest(guestId));
}

/** The organiser removes someone from the trip. */
export function useRemoveMember() {
  return useTripMutation(({ tripId, userId }: { tripId: string; userId: string }) =>
    api.leaveTrip(tripId, userId),
  );
}

export function useLeaveTrip() {
  const userId = useUserId();
  return useTripMutation((tripId: string) => api.leaveTrip(tripId, userId ?? ''));
}

export function useSaveBlock(tripId: string) {
  return useTripMutation(
    ({ id, values, position }: { id?: string; values: BlockFormValues; position: number }) =>
      id ? api.updateBlock(id, values) : api.createBlock(tripId, values, position),
  );
}

export function useDeleteBlock() {
  return useTripMutation((id: string) => api.deleteBlock(id));
}
