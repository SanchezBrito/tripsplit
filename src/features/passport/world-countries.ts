import world from '@/features/globe/world.json';

/**
 * The 195 countries the "% of the world" counts: the 193 UN members plus the two UN
 * observer states (Vatican City and Palestine). Territories (Greenland, Puerto Rico...)
 * still get a stamp and are painted on the map, but don't change the percentage.
 */
export const COUNTRIES_OF_THE_WORLD = new Set(
  (
    'AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA ' +
    'CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM ' +
    'FR GA GB GD GE GH GM GN GQ GR GT GW GY HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE ' +
    'KG KH KI KM KN KP KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM ' +
    'MN MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PK PL PT PW PY QA ' +
    'RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN ' +
    'TO TR TT TV TZ UA UG US UY UZ VC VE VN VU WS YE ZA ZM ZW VA PS'
  ).split(' '),
);

export const WORLD_COUNTRY_COUNT = COUNTRIES_OF_THE_WORLD.size;

/** The six inhabited continents; Antarctica (AN) is a bonus and never required. */
export const CONTINENTS = ['EU', 'AS', 'AF', 'NA', 'SA', 'OC'] as const;
export type Continent = (typeof CONTINENTS)[number] | 'AN';

const CONTINENT_OF = world.continents as Record<string, Continent | undefined>;

export function continentOf(iso: string): Continent | null {
  return CONTINENT_OF[iso.toUpperCase()] ?? null;
}
