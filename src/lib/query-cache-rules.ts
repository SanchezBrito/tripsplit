/**
 * Queries that are not worth keeping: searches are typed live, and Storage links of
 * cover photos expire after an hour.
 */
const NOT_SAVED = new Set(['destinations', 'trip-cover']);

export function shouldSaveQuery(query: {
  queryKey: readonly unknown[];
  state: { status: string };
}): boolean {
  const first = query.queryKey[0];
  return query.state.status === 'success' && !(typeof first === 'string' && NOT_SAVED.has(first));
}
