export type RankingEntry = {
  userId: string;
  name: string;
  countries: number;
  trips: number;
  isMe: boolean;
};

export function rankPositions(entries: RankingEntry[]): number[] {
  return entries.map((entry, index) => {
    let first = index;
    while (first > 0) {
      const previous = entries[first - 1]!;
      if (previous.countries !== entry.countries || previous.trips !== entry.trips) break;
      first -= 1;
    }
    return first + 1;
  });
}
