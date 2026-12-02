import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { fetchDestinationPhoto, normalizeName } from './photo';

const DAY = 24 * 60 * 60 * 1000;

type Destination = { name: string; lat: number; lng: number };

/**
 * Emblematic photo of a trip's destination (Wikimedia). It doesn't change, so it is
 * fetched once per app session and destination; the image file itself is cached on disk
 * by expo-image. While it loads (or if there is none) the screen shows the drawn cover.
 * Pass null while the trip is still loading.
 */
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
