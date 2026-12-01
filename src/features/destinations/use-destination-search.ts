import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { searchDestinations } from './search';

const DEBOUNCE_MS = 300;
const MIN_LENGTH = 2;

/** Waits until the user stops typing before searching, to avoid one request per key. */
function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export function useDestinationSearch(query: string, language: string) {
  const term = useDebouncedValue(query.trim(), DEBOUNCE_MS);
  return useQuery({
    queryKey: ['destinations', language, term.toLowerCase()],
    enabled: term.length >= MIN_LENGTH,
    queryFn: ({ signal }) => searchDestinations(term, language, signal),
    staleTime: Infinity,
  });
}
