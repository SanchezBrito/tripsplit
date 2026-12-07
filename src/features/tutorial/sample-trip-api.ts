import { useMutation, useQueryClient } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';
import { useTranslation } from 'react-i18next';

import { useAuth } from '@/features/auth/auth-provider';
import { saveExpense } from '@/features/expenses/api';
import { buildShares } from '@/features/expenses/build-shares';
import { addPlan } from '@/features/itinerary/api';
import { addGuest, createBlock, createTrip, fetchTrip } from '@/features/trips/api';
import { tripKeys } from '@/features/trips/use-trips';
import { today } from '@/lib/date';

import { SAMPLE_GUESTS, sampleTrip, type SamplePerson } from './sample-trip';

export function useCreateSampleTrip() {
  const { t } = useTranslation();
  const { session } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const me = session?.user.id;
      if (!me) throw new Error('Not signed in');
      const sample = sampleTrip(
        {
          tripName: t('tutorial.sampleData.tripName'),
          lodging: t('tutorial.sampleData.lodging'),
          food: t('tutorial.sampleData.food'),
          transport: t('tutorial.sampleData.transport'),
          dinner: t('tutorial.sampleData.dinner'),
          taxi: t('tutorial.sampleData.taxi'),
          museum: t('tutorial.sampleData.museum'),
          flat: t('tutorial.sampleData.flat'),
          planTram: t('tutorial.sampleData.planTram'),
          planDinner: t('tutorial.sampleData.planDinner'),
        },
        today(),
      );

      const tripId = await createTrip(sample.trip);
      const guests: string[] = [];
      for (const name of SAMPLE_GUESTS) guests.push(await addGuest(tripId, name));
      for (const [position, block] of sample.blocks.entries()) {
        await createBlock(
          tripId,
          { name: block.name, category: block.category, amount: block.amountMinor },
          position,
        );
      }

      const trip = await fetchTrip(tripId, me);
      const blockOf = new Map(trip.blocks.map((block) => [block.category, block.id]));
      const who = (person: SamplePerson) => (person === 'me' ? me : (guests[person] ?? me));

      for (const expense of sample.expenses) {
        await saveExpense({
          id: randomUUID(),
          tripId,
          blockId: blockOf.get(expense.category) ?? null,
          paidBy: who(expense.paidBy),
          description: expense.description,
          amountMinor: expense.amountMinor,
          currency: sample.trip.currency,
          tripAmountMinor: expense.amountMinor,
          rate: 1,
          splitMode: 'equal',
          spentOn: sample.trip.startDate ?? today(),
          shares: buildShares(expense.amountMinor, expense.amountMinor, {
            mode: 'equal',
            participants: expense.between.map(who),
          }),
        });
      }
      for (const plan of sample.plans) {
        await addPlan(tripId, { ...plan, note: null });
      }
      return tripId;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: tripKeys.all }),
  });
}
