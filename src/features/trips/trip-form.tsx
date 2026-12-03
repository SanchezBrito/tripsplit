import { Landmark, MapPin, Search } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';

import { Button } from '@/components/button';
import { CoverPicker } from '@/components/cover-picker';
import { DateRangePicker } from '@/components/date-range-picker';
import { Disclosure } from '@/components/disclosure';
import { Flag } from '@/components/flag';
import { ListGroup } from '@/components/list-group';
import { OptionList } from '@/components/option-list';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { TextField } from '@/components/text-field';
import type { DestinationResult } from '@/features/destinations/search';
import { useDestinationSearch } from '@/features/destinations/use-destination-search';
import { usePreferences } from '@/features/settings/preferences-store';
import {
  currencyFlagCode,
  currencyForCountry,
  currencyName,
  SUPPORTED_CURRENCIES,
  type Currency,
} from '@/lib/currencies';
import { daysBetween, formatDateRange } from '@/lib/date';
import { haptics } from '@/lib/haptics';
import { colors, motion, radius, screenPadding, sizes, spacing } from '@/theme';

import { TripError } from './api';
import { fieldErrors, tripFormSchema, type TripFormInput, type TripFormValues } from './schemas';
import { TRIP_COVERS, type Destination, type TripCover } from './types';

type Props = {
  /** Values to start from (editing). Empty for a new trip. */
  initial?: TripFormInput;
  submitLabel: string;
  onSubmit: (values: TripFormValues) => Promise<void>;
  /** Extra content below the submit button, e.g. "Delete trip". */
  footer?: ReactNode;
  header: ReactNode;
};

type Errors = Partial<Record<'name' | 'destination' | 'dates' | 'currency' | 'form', string>>;

const LAYOUT = LinearTransition.duration(motion.duration.base);

export function TripForm({ initial, submitLabel, onSubmit, footer, header }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const preferredCurrency = usePreferences((state) => state.currency);

  const [destination, setDestination] = useState<Destination | null>(initial?.destination ?? null);
  const [query, setQuery] = useState('');
  const [name, setName] = useState(initial?.name ?? '');
  // Until the user types a name, it follows the destination ("Viaje a Lisboa").
  const [nameTouched, setNameTouched] = useState(Boolean(initial));
  const [dates, setDates] = useState({
    start: initial?.startDate ?? null,
    end: initial?.endDate ?? null,
  });
  const [currency, setCurrency] = useState<Currency>(
    (initial?.currency as Currency | undefined) ?? preferredCurrency,
  );
  const [currencyTouched, setCurrencyTouched] = useState(Boolean(initial));
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [cover, setCover] = useState<TripCover>(initial?.cover ?? 'route');
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);

  const search = useDestinationSearch(destination ? '' : query, locale);
  const results = search.data ?? [];

  const chooseDestination = (picked: Destination) => {
    haptics.select();
    setDestination(picked);
    setQuery('');
    setErrors(({ destination: _cleared, ...rest }) => rest);
    if (!nameTouched) setName(t('trips.defaultName', { destination: picked.name }));
    if (!currencyTouched) setCurrency(currencyForCountry(picked.countryCode, preferredCurrency));
  };

  const submit = async () => {
    const parsed = tripFormSchema.safeParse({
      name,
      destination,
      startDate: dates.start,
      endDate: dates.end,
      currency,
      cover,
    });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      await onSubmit(parsed.data);
      haptics.success();
    } catch (error) {
      setErrors({ form: error instanceof TripError ? error.key : 'trips.errors.generic' });
    } finally {
      setSubmitting(false);
    }
  };

  const translate = (key: string | undefined) =>
    key ? t(key as 'trips.errors.generic') : undefined;

  const datesSummary =
    dates.start && dates.end
      ? `${formatDateRange(dates.start, dates.end, locale)} · ${t('trips.nights', {
          count: daysBetween(dates.start, dates.end),
        })}`
      : t(dates.start ? 'trips.pickEnd' : 'trips.pickStart');

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      {header}

      {/* Destination: search, then a fixed row with a "Change" button. */}
      <Animated.View layout={LAYOUT} style={styles.section}>
        {destination ? (
          <Animated.View entering={FadeIn.duration(motion.duration.base)} style={styles.section}>
            <Text variant="captionStrong" color={colors.textSecondary}>
              {t('trips.destination')}
            </Text>
            <View style={styles.chosen}>
              <Flag code={destination.countryCode} size={sizes.flagLarge} />
              <Text variant="headline" style={styles.flex} numberOfLines={1}>
                {destination.name}
              </Text>
              <PressableScale
                haptic="select"
                accessibilityRole="button"
                onPress={() => setDestination(null)}
                style={styles.change}
              >
                <Text variant="label" color={colors.accentText}>
                  {t('trips.change')}
                </Text>
              </PressableScale>
            </View>
          </Animated.View>
        ) : (
          <>
            <TextField
              label={t('trips.destination')}
              placeholder={t('trips.destinationPlaceholder')}
              icon={Search}
              value={query}
              onChangeText={setQuery}
              autoCorrect={false}
              returnKeyType="search"
              error={translate(errors.destination)}
            />
            <SearchResults
              query={query}
              isFetching={search.isFetching}
              isError={search.isError}
              results={results}
              onPick={chooseDestination}
            />
          </>
        )}
      </Animated.View>

      <Animated.View layout={LAYOUT}>
        <TextField
          label={t('trips.name')}
          value={name}
          onChangeText={(text) => {
            setName(text);
            setNameTouched(true);
          }}
          maxLength={80}
          error={translate(errors.name)}
        />
      </Animated.View>

      <Animated.View layout={LAYOUT} style={styles.section}>
        <Text variant="captionStrong" color={colors.textSecondary}>
          {t('trips.dates')}
        </Text>
        <View style={[styles.panel, errors.dates ? styles.panelInvalid : null]}>
          <Text
            variant="bodyStrong"
            color={dates.start && dates.end ? colors.textPrimary : colors.accentText}
            accessibilityLiveRegion="polite"
          >
            {datesSummary}
          </Text>
          <DateRangePicker
            value={dates}
            onChange={(range) => {
              setDates(range);
              setErrors(({ dates: _cleared, ...rest }) => rest);
            }}
            locale={locale}
            labels={{ previousMonth: t('trips.previousMonth'), nextMonth: t('trips.nextMonth') }}
          />
        </View>
        {errors.dates ? (
          <Text variant="caption" color={colors.danger} accessibilityLiveRegion="polite">
            {translate(errors.dates)}
          </Text>
        ) : null}
      </Animated.View>

      <Animated.View layout={LAYOUT}>
        <ListGroup title={t('trips.currency')} footer={t('trips.currencyHint')}>
          <Disclosure
            title={currencyName(currency, locale)}
            value={currency}
            leading={<Flag code={currencyFlagCode(currency)} />}
            open={currencyOpen}
            onToggle={() => setCurrencyOpen((open) => !open)}
          >
            <OptionList
              accessibilityLabel={t('trips.currency')}
              selected={currency}
              onSelect={(value) => {
                setCurrency(value);
                setCurrencyTouched(true);
                setCurrencyOpen(false);
              }}
              options={SUPPORTED_CURRENCIES.map((code) => ({
                value: code,
                label: currencyName(code, locale),
                detail: code,
                leading: <Flag code={currencyFlagCode(code)} />,
              }))}
            />
          </Disclosure>
        </ListGroup>
      </Animated.View>

      <Animated.View layout={LAYOUT} style={styles.section}>
        <Text variant="captionStrong" color={colors.textSecondary}>
          {t('trips.cover')}
        </Text>
        <CoverPicker
          value={cover}
          onChange={setCover}
          labels={
            Object.fromEntries(TRIP_COVERS.map((key) => [key, t(`trips.covers.${key}`)])) as Record<
              TripCover,
              string
            >
          }
        />
      </Animated.View>

      <Animated.View layout={LAYOUT} style={styles.section}>
        {errors.form ? (
          <Text variant="body" color={colors.danger} accessibilityLiveRegion="polite">
            {translate(errors.form)}
          </Text>
        ) : null}
        <Button label={submitLabel} size="lg" onPress={submit} loading={submitting} />
        {footer}
      </Animated.View>
    </ScrollView>
  );
}

function SearchResults({
  query,
  isFetching,
  isError,
  results,
  onPick,
}: {
  query: string;
  isFetching: boolean;
  isError: boolean;
  results: DestinationResult[];
  onPick: (destination: Destination) => void;
}) {
  const { t } = useTranslation();
  if (query.trim().length < 2) return null;

  let status: string | null = null;
  if (isError) status = t('trips.searchError');
  else if (isFetching && results.length === 0) status = t('trips.searching');
  else if (!isFetching && results.length === 0)
    status = t('trips.noResults', { query: query.trim() });

  if (status) {
    return (
      <Animated.View entering={FadeIn} exiting={FadeOut}>
        <Text variant="caption" accessibilityLiveRegion="polite">
          {status}
        </Text>
      </Animated.View>
    );
  }

  return (
    <Animated.View entering={FadeIn.duration(motion.duration.base)}>
      <ListGroup>
        {results.map((place) => (
          <PressableScale
            key={place.id}
            haptic={false}
            accessibilityRole="button"
            accessibilityLabel={place.detail ? `${place.name}, ${place.detail}` : place.name}
            onPress={() =>
              onPick({
                name: place.name,
                countryCode: place.countryCode,
                lat: place.lat,
                lng: place.lng,
              })
            }
            style={styles.result}
          >
            <Flag code={place.countryCode} />
            <View style={styles.flex}>
              <Text variant="bodyStrong" numberOfLines={1}>
                {place.name}
              </Text>
              {place.detail ? (
                <Text variant="caption" numberOfLines={1}>
                  {place.detail}
                </Text>
              ) : null}
            </View>
            <PlaceIcon kind={place.kind} />
          </PressableScale>
        ))}
      </ListGroup>
    </Animated.View>
  );
}

/** Towns get a pin; parks, monuments and other famous places a landmark. */
function PlaceIcon({ kind }: { kind: 'place' | 'landmark' }) {
  const Icon = kind === 'landmark' ? Landmark : MapPin;
  return <Icon size={sizes.icon.sm} color={colors.textSecondary} strokeWidth={sizes.iconStroke} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    padding: screenPadding,
    paddingTop: spacing.xxxl,
    paddingBottom: spacing.huge,
    gap: spacing.xxl,
  },
  section: { gap: spacing.sm },
  flex: { flex: 1 },
  chosen: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: sizes.row,
    paddingLeft: spacing.lg,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  change: {
    minHeight: sizes.touchTarget,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
  },
  panel: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  panelInvalid: { borderColor: colors.danger },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: sizes.row,
    paddingHorizontal: spacing.lg,
  },
});
