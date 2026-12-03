import { router, useLocalSearchParams } from 'expo-router';
import { onlineManager } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';
import { Camera, Images, ScanLine } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { ChoiceChips } from '@/components/choice-chips';
import { ListGroup } from '@/components/list-group';
import { PressableScale } from '@/components/pressable-scale';
import { ScreenHeader } from '@/components/screen-header';
import { Skeleton, SkeletonBox } from '@/components/skeleton';
import { Text } from '@/components/text';
import { useAuth } from '@/features/auth/auth-provider';
import { buildShares } from '@/features/expenses/build-shares';
import { SplitError } from '@/features/expenses/split';
import { useSaveExpense } from '@/features/expenses/use-expenses';
import { useRate } from '@/features/rates/use-rate';
import { scanReceipt } from '@/features/receipts/api';
import { toReceiptLines, totalsByPerson, type ReceiptLine } from '@/features/receipts/assign';
import { ReceiptError } from '@/features/receipts/errors';
import { pickReceiptPhoto, PhotoPermissionError } from '@/features/receipts/photo';
import { TripError } from '@/features/trips/api';
import type { TripSummary } from '@/features/trips/types';
import { useTrip } from '@/features/trips/use-trips';
import { isSupportedCurrency } from '@/lib/currencies';
import { today } from '@/lib/date';
import { haptics } from '@/lib/haptics';
import { convertMinor, formatMoney, parseAmountInput } from '@/lib/money';
import { colors, radius, screenPadding, sizes, spacing } from '@/theme';

type Scanned = {
  merchant: string;
  currency: string;
  date: string;
  /** Total printed on the receipt, to compare with the sum of the lines. */
  printedTotal: number | null;
  lines: ReceiptLine[];
};

export default function ScanScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: trip } = useTrip(id);
  const { t, i18n } = useTranslation();
  const [scanned, setScanned] = useState<Scanned | null>(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!trip) return <View style={styles.screen} />;

  const scan = async (source: 'camera' | 'library') => {
    setError(null);
    try {
      const image = await pickReceiptPhoto(source);
      if (!image) return;
      setScanning(true);
      const receipt = await scanReceipt({ tripId: trip.id, image, language: i18n.language });
      const currency = isSupportedCurrency(receipt.currency) ? receipt.currency : trip.currency;
      const lines = toReceiptLines(receipt.items, currency);
      if (lines.length === 0) throw new ReceiptError('receipts.errors.unreadable');
      haptics.success();
      setScanned({
        merchant: receipt.merchant.trim(),
        currency,
        date:
          /^\d{4}-\d{2}-\d{2}$/.test(receipt.date) && receipt.date <= today()
            ? receipt.date
            : today(),
        printedTotal: parseAmountInput(receipt.total, currency),
        lines,
      });
    } catch (caught) {
      if (caught instanceof PhotoPermissionError) setError('receipts.errors.permission');
      else if (caught instanceof ReceiptError) setError(caught.key);
      else setError('receipts.errors.generic');
    } finally {
      setScanning(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <ScreenHeader
        title={t('receipts.title')}
        dismiss="close"
        dismissLabel={t('common.close')}
        onDismiss={() => router.back()}
      />

      {scanned ? (
        <AssignLines trip={trip} scanned={scanned} />
      ) : scanning ? (
        <View style={styles.section}>
          <Text variant="bodyStrong" accessibilityLiveRegion="polite">
            {t('receipts.reading')}
          </Text>
          <Skeleton>
            <View style={styles.section}>
              <SkeletonBox height={sizes.row} />
              <SkeletonBox height={sizes.row} />
              <SkeletonBox height={sizes.row} />
            </View>
          </Skeleton>
        </View>
      ) : (
        <Animated.View entering={FadeIn} style={styles.section}>
          <View style={styles.hero}>
            <ScanLine
              size={sizes.icon.lg * 2}
              color={colors.accentText}
              strokeWidth={sizes.iconStroke}
            />
            <Text variant="body" color={colors.textSecondary} style={styles.center}>
              {t('receipts.intro')}
            </Text>
          </View>
          <Button
            label={t('receipts.takePhoto')}
            icon={Camera}
            size="lg"
            onPress={() => void scan('camera')}
          />
          <Button
            label={t('receipts.fromLibrary')}
            icon={Images}
            variant="glass"
            onPress={() => void scan('library')}
          />
          <Text variant="caption" style={styles.center}>
            {t('receipts.privacy')}
          </Text>
          {error ? (
            <Text variant="body" color={colors.danger} accessibilityLiveRegion="polite">
              {t(error as 'receipts.errors.generic')}
            </Text>
          ) : null}
        </Animated.View>
      )}
    </ScrollView>
  );
}

function AssignLines({ trip, scanned }: { trip: TripSummary; scanned: Scanned }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const { session } = useAuth();
  const saveExpense = useSaveExpense();
  const memberIds = trip.members.map((member) => member.id);
  const [paidBy, setPaidBy] = useState(session?.user.id ?? memberIds[0] ?? '');
  // Every line starts shared by everyone; tap an avatar to take someone out.
  const [assignees, setAssignees] = useState<Record<string, string[]>>(() =>
    Object.fromEntries(scanned.lines.map((line) => [line.id, memberIds])),
  );
  const [error, setError] = useState<string | null>(null);

  const money = (minor: number) => formatMoney(minor, scanned.currency, locale);
  const totals = totalsByPerson(scanned.lines, assignees);
  const amountMinor = totals.reduce((sum, share) => sum + share.amount, 0);

  const needsRate = scanned.currency !== trip.currency;
  const rateQuery = useRate(scanned.currency, trip.currency, scanned.date);
  const rate = needsRate ? rateQuery.data?.value : 1;

  const toggle = (lineId: string, userId: string) => {
    setAssignees((current) => {
      const people = current[lineId] ?? [];
      return {
        ...current,
        [lineId]: people.includes(userId)
          ? people.filter((id) => id !== userId)
          : [...people, userId],
      };
    });
  };

  const save = async () => {
    setError(null);
    if (amountMinor <= 0) return setError('receipts.errors.nothingAssigned');
    if (!rate) return setError('expenses.errors.rateUnavailable');
    const tripAmount = convertMinor(amountMinor, scanned.currency, trip.currency, rate);
    try {
      const shares = buildShares(amountMinor, tripAmount, { mode: 'amount', parts: totals });
      const input = {
        id: randomUUID(),
        tripId: trip.id,
        blockId: null,
        paidBy,
        description: (scanned.merchant || t('receipts.defaultDescription')).slice(0, 80),
        amountMinor,
        currency: scanned.currency,
        tripAmountMinor: tripAmount,
        rate,
        splitMode: 'amount' as const,
        spentOn: scanned.date,
        shares,
      };
      if (onlineManager.isOnline()) await saveExpense.mutateAsync(input);
      // Without connection it is kept on the phone and sent later.
      else saveExpense.mutate(input);
      haptics.success();
      router.back();
    } catch (caught) {
      if (caught instanceof SplitError) setError(caught.key);
      else setError(caught instanceof TripError ? caught.key : 'trips.errors.generic');
    }
  };

  const differs = scanned.printedTotal !== null && scanned.printedTotal !== amountMinor;

  return (
    <Animated.View entering={FadeIn} style={styles.section}>
      <View style={styles.summary}>
        <Text variant="captionStrong" color={colors.textSecondary}>
          {scanned.merchant || t('receipts.defaultDescription')}
        </Text>
        <Text variant="display">{money(amountMinor)}</Text>
        {differs && scanned.printedTotal !== null ? (
          <Text variant="caption" color={colors.accentText}>
            {t('receipts.printedTotal', { total: money(scanned.printedTotal) })}
          </Text>
        ) : null}
        <Text variant="caption">{t('receipts.assignHint')}</Text>
      </View>

      <ListGroup>
        {scanned.lines.map((line) => (
          <View key={line.id} style={styles.line}>
            <View style={styles.lineTop}>
              <Text variant="bodyStrong" style={styles.flex} numberOfLines={2}>
                {line.quantity > 1 ? `${line.quantity} × ${line.name}` : line.name}
              </Text>
              <Text variant="bodyStrong">{money(line.amountMinor)}</Text>
            </View>
            <View style={styles.people}>
              {trip.members.map((member) => {
                const on = (assignees[line.id] ?? []).includes(member.id);
                return (
                  <PressableScale
                    key={member.id}
                    haptic="select"
                    accessibilityRole="checkbox"
                    accessibilityLabel={`${member.name}: ${line.name}`}
                    accessibilityState={{ checked: on }}
                    hitSlop={spacing.xs}
                    onPress={() => toggle(line.id, member.id)}
                    style={[styles.avatarToggle, on ? styles.avatarOn : styles.avatarOff]}
                  >
                    <Avatar person={member} size="sm" />
                  </PressableScale>
                );
              })}
            </View>
          </View>
        ))}
      </ListGroup>

      <ListGroup title={t('receipts.perPerson')}>
        {trip.members.map((member) => (
          <View key={member.id} style={styles.row}>
            <Avatar person={member} size="sm" />
            <Text variant="body" style={styles.flex} numberOfLines={1}>
              {member.name}
            </Text>
            <Text variant="bodyStrong">
              {money(totals.find((share) => share.userId === member.id)?.amount ?? 0)}
            </Text>
          </View>
        ))}
      </ListGroup>

      <View style={styles.section}>
        <Text variant="captionStrong" color={colors.textSecondary}>
          {t('expenses.paidBy')}
        </Text>
        <ChoiceChips
          accessibilityLabel={t('expenses.paidBy')}
          value={paidBy}
          onChange={setPaidBy}
          options={trip.members.map((member) => ({
            value: member.id,
            label: member.id === session?.user.id ? t('trip.you') : member.name,
          }))}
        />
      </View>

      {needsRate ? (
        <Text variant="caption">
          {rate
            ? t('rates.approx', {
                amount: formatMoney(
                  convertMinor(amountMinor, scanned.currency, trip.currency, rate),
                  trip.currency,
                  locale,
                ),
              })
            : t('expenses.loadingRate')}
        </Text>
      ) : null}

      {error ? (
        <Text variant="body" color={colors.danger} accessibilityLiveRegion="polite">
          {t(error as 'receipts.errors.generic')}
        </Text>
      ) : null}

      <Button
        label={t('receipts.save')}
        size="lg"
        onPress={() => void save()}
        loading={saveExpense.isPending}
      />
    </Animated.View>
  );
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
    gap: spacing.xl,
  },
  section: { gap: spacing.md },
  hero: { alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.xxl },
  center: { textAlign: 'center' },
  summary: { gap: spacing.xs },
  flex: { flex: 1 },
  line: { gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  lineTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  people: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  avatarToggle: { borderRadius: radius.full, borderWidth: 2, padding: 2 },
  avatarOn: { borderColor: colors.accent },
  avatarOff: { borderColor: 'transparent', opacity: 0.35 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: sizes.row,
    paddingHorizontal: spacing.lg,
  },
});
