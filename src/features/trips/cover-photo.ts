import { useQuery } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import type { DestinationPhoto } from '@/features/destinations/photo';
import { useDestinationPhoto } from '@/features/destinations/use-destination-photo';
import { supabase } from '@/lib/supabase';

import { TripError, tripErrorKey } from './api';
import type { TripSummary } from './types';

export const COVER_BUCKET = 'trip-covers';
const MAX_SIDE = 1600;
const JPEG_QUALITY = 0.72;
const SIGNED_URL_SECONDS = 60 * 60;

export function useTripPhoto(trip: TripSummary | undefined) {
  const custom = useQuery({
    queryKey: ['trip-cover', trip?.coverPhotoPath],
    queryFn: async () => {
      if (!supabase || !trip?.coverPhotoPath) return null;
      const { data, error } = await supabase.storage
        .from(COVER_BUCKET)
        .createSignedUrl(trip.coverPhotoPath, SIGNED_URL_SECONDS);
      if (error) return null;
      return data.signedUrl;
    },
    enabled: Boolean(trip?.coverPhotoPath),
    staleTime: (SIGNED_URL_SECONDS / 2) * 1000,
  });
  const automatic = useDestinationPhoto(
    trip && !trip.coverPhotoPath
      ? { name: trip.destinationName, lat: trip.lat, lng: trip.lng }
      : null,
  );

  if (trip?.coverPhotoPath) {
    const photo: DestinationPhoto | null = custom.data
      ? { url: custom.data, author: '', license: '', sourceUrl: '' }
      : null;
    return { photo, isCustom: true };
  }
  return { photo: automatic.data ?? null, isCustom: false };
}

export async function pickCoverPhoto(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [4, 3],
    quality: 1,
  });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;

  const context = ImageManipulator.manipulate(asset.uri);
  if (Math.max(asset.width, asset.height) > MAX_SIDE) {
    context.resize(asset.width > asset.height ? { width: MAX_SIDE } : { height: MAX_SIDE });
  }
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: JPEG_QUALITY });
  return saved.uri;
}

export async function uploadCoverPhoto(trip: TripSummary, localUri: string): Promise<void> {
  if (!supabase) throw new TripError('trips.errors.demo');
  const path = `${trip.id}/${randomUUID()}.jpg`;
  const body = await (await fetch(localUri)).arrayBuffer();

  const upload = await supabase.storage
    .from(COVER_BUCKET)
    .upload(path, body, { contentType: 'image/jpeg', upsert: false });
  if (upload.error) throw new TripError('trips.errors.generic');

  const { error } = await supabase
    .from('trips')
    .update({ cover_photo_path: path })
    .eq('id', trip.id);
  if (error) {
    await supabase.storage.from(COVER_BUCKET).remove([path]);
    throw new TripError(tripErrorKey(error));
  }
  if (trip.coverPhotoPath) await supabase.storage.from(COVER_BUCKET).remove([trip.coverPhotoPath]);
}

export async function removeCoverPhoto(trip: TripSummary): Promise<void> {
  if (!supabase) throw new TripError('trips.errors.demo');
  const { error } = await supabase
    .from('trips')
    .update({ cover_photo_path: null })
    .eq('id', trip.id);
  if (error) throw new TripError(tripErrorKey(error));
  if (trip.coverPhotoPath) await supabase.storage.from(COVER_BUCKET).remove([trip.coverPhotoPath]);
}
