import { FileSpreadsheet, FileText } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { CenteredSheet } from '@/components/centered-sheet';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { computeBalances, settleUp } from '@/features/expenses/settle-up';
import { spendingOnly } from '@/features/expenses/spending';
import type { Expense } from '@/features/expenses/types';
import type { TripSummary } from '@/features/trips/types';
import { formatDateRange, today } from '@/lib/date';
import { haptics } from '@/lib/haptics';
import { formatMoney } from '@/lib/money';
import { colors, radius, sizes, spacing } from '@/theme';

import { buildExpensesCsv, fileSlug } from './csv';
import { buildReportHtml } from './report-html';
import { sharePdf, shareCsv } from './share-file';

type Props = {
  trip: TripSummary;
  expenses: Expense[];
  visible: boolean;
  onClose: () => void;
};

/** "Export": the expenses as a spreadsheet, or a printable summary (PDF). */
export function ExportSheet({ trip, expenses, visible, onClose }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const [busy, setBusy] = useState<'csv' | 'pdf' | null>(null);
  const [failed, setFailed] = useState(false);
  const money = (minor: number) => formatMoney(minor, trip.currency, locale);
  const fileName = fileSlug(trip.name);

  // Everyone who appears: current members and people who left (their expenses stay).
  const names = new Map(trip.members.map((member) => [member.id, member.name]));
  for (const expense of expenses) {
    for (const id of [expense.paidBy, ...expense.shares.map((share) => share.userId)]) {
      if (!names.has(id)) names.set(id, t('expenses.formerMember'));
    }
  }
  const people = [...names].map(([id, name]) => ({ id, name }));
  const nameOf = (id: string) => names.get(id) ?? t('expenses.formerMember');
  const blockName = (id: string | null) => trip.blocks.find((block) => block.id === id)?.name ?? '';
  // Oldest first: the order things happened.
  const ordered = [...expenses].sort((a, b) => a.spentOn.localeCompare(b.spentOn));

  const run = async (kind: 'csv' | 'pdf', task: () => Promise<void>) => {
    setBusy(kind);
    setFailed(false);
    try {
      await task();
      haptics.success();
    } catch {
      setFailed(true);
    } finally {
      setBusy(null);
    }
  };

  const exportCsv = () =>
    run('csv', () =>
      shareCsv(
        fileName,
        buildExpensesCsv({
          expenses: ordered.map((expense) => ({
            ...expense,
            blockName: blockName(expense.blockId),
            shares: new Map(expense.shares.map((share) => [share.userId, share.shareMinor])),
          })),
          people,
          tripCurrency: trip.currency,
          locale,
          labels: {
            date: t('expenses.date'),
            description: t('expenses.description'),
            type: t('export.type'),
            expense: t('export.expense'),
            payment: t('export.payment'),
            block: t('expenses.block'),
            paidBy: t('expenses.paidBy'),
            amount: t('expenses.amount'),
            currency: t('export.currency'),
            tripAmount: t('export.tripAmount', { currency: trip.currency }),
            rate: t('export.rate'),
          },
        }),
        t('export.title'),
      ),
    );

  const exportPdf = () => {
    const spending = spendingOnly(ordered);
    const spent = spending.reduce((sum, expense) => sum + expense.tripAmountMinor, 0);
    const balances = computeBalances(
      expenses.map((expense) => ({
        paidBy: expense.paidBy,
        amount: expense.tripAmountMinor,
        shares: expense.shares.map((share) => ({ userId: share.userId, amount: share.shareMinor })),
      })),
    );
    const html = buildReportHtml({
      title: trip.name,
      subtitle: `${trip.destinationName} · ${formatDateRange(trip.startDate, trip.endDate, locale)}`,
      figures: [
        [t('export.budget'), money(trip.budgetMinor)],
        [t('export.spent'), money(spent)],
        [t('export.people'), String(trip.members.length)],
      ],
      tables: [
        {
          title: t('export.byBlock'),
          headers: [t('expenses.block'), t('export.budget'), t('export.spent')],
          rows: trip.blocks.map((block) => [
            block.name,
            money(block.amountMinor),
            money(block.spentMinor),
          ]),
          numeric: [1, 2],
        },
        {
          title: t('balances.title'),
          headers: [t('export.person'), t('export.balance')],
          rows: balances.map((balance) => [nameOf(balance.userId), money(balance.net)]),
          numeric: [1],
        },
        {
          title: t('balances.settleTitle'),
          headers: [t('export.from'), t('export.to'), t('expenses.amount')],
          rows: settleUp(balances).map((transfer) => [
            nameOf(transfer.from),
            nameOf(transfer.to),
            money(transfer.amount),
          ]),
          numeric: [2],
        },
        {
          title: t('export.expenses'),
          headers: [
            t('expenses.date'),
            t('expenses.description'),
            t('expenses.paidBy'),
            t('expenses.amount'),
          ],
          rows: spending.map((expense) => [
            expense.spentOn,
            expense.description,
            nameOf(expense.paidBy),
            money(expense.tripAmountMinor),
          ]),
          numeric: [3],
        },
      ],
      footer: t('export.footer', { date: today() }),
      lang: locale,
    });
    return run('pdf', () => sharePdf(fileName, html, t('export.title')));
  };

  return (
    <CenteredSheet
      visible={visible}
      onClose={onClose}
      title={t('export.title')}
      subtitle={t('export.hint')}
    >
      <View style={styles.options}>
        <Option
          icon={FileText}
          title={t('export.pdf')}
          body={t('export.pdfHint')}
          busy={busy === 'pdf'}
          onPress={() => void exportPdf()}
        />
        <Option
          icon={FileSpreadsheet}
          title={t('export.csv')}
          body={t('export.csvHint')}
          busy={busy === 'csv'}
          onPress={() => void exportCsv()}
        />
      </View>
      {failed ? (
        <Text variant="caption" color={colors.danger} accessibilityLiveRegion="polite">
          {t('export.failed')}
        </Text>
      ) : null}
    </CenteredSheet>
  );
}

function Option({
  icon: Icon,
  title,
  body,
  busy,
  onPress,
}: {
  icon: typeof FileText;
  title: string;
  body: string;
  busy: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ busy }}
      disabled={busy}
      onPress={onPress}
      style={[styles.option, busy && styles.busy]}
    >
      <View style={styles.icon}>
        <Icon size={sizes.icon.md} color={colors.accentText} strokeWidth={sizes.iconStroke} />
      </View>
      <View style={styles.flex}>
        <Text variant="bodyStrong">{title}</Text>
        <Text variant="caption">{body}</Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  options: { gap: spacing.sm },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.glass,
  },
  busy: { opacity: 0.5 },
  icon: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
});
