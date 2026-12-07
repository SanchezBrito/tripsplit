import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { fetchDestinationPhoto, normalizeName } from './photo';

const DAY = 24 * 60 * 60 * 1000;

type Destination = { name: string; lat: number; lng: number };

export function useDestinationPhoto(destination: Destination | null) {
  const { i18n } = useTranslation();
  const language = i18n.language;
  return useQuery({
    queryKey: [
      'destination-photo',
      normalizeName(destination?.name ?? ''),
      destination?.lat.toFixed(2),
      destination?.lng.toFixed(2),
      language,
    ],
    queryFn: ({ signal }) =>
      destination ? fetchDestinationPhoto(destination, language, signal) : null,
    enabled: destination !== null && destination.name.trim().length > 0,
    staleTime: Infinity,
    gcTime: DAY,
    retry: 1,
  });
}
