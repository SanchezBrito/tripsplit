import Constants from 'expo-constants';
import { router } from 'expo-router';
import {
  ChevronRight,
  Coins,
  FileText,
  Languages,
  LogOut,
  Palette,
  ShieldCheck,
  X,
} from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Avatar } from '@/components/avatar';
import { IconButton } from '@/components/icon-button';
import { ListGroup } from '@/components/list-group';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { signOut } from '@/features/auth/api';
import { useAuth } from '@/features/auth/auth-provider';
import type { LegalDoc } from '@/features/legal/legal';
import { useProfile } from '@/features/profile/use-profile';
import { mockMe } from '@/features/trips/mock-trips';
import { goBack } from '@/lib/navigation';
import { colors, radius, screenPadding, sizes, spacing, themePreference } from '@/theme';

import { PreferenceSheets, useCurrentPreferences, type PreferenceSheet } from './preference-sheets';
import { SettingsRow } from './settings-row';

const MAX_WIDTH = 520;

export function SettingsMenu() {
  const { t } = useTranslation();
  const { session, isDemoMode } = useAuth();
  const { data: profile } = useProfile();
  const preferences = useCurrentPreferences();
  const [sheet, setSheet] = useState<PreferenceSheet>(null);

  const name = isDemoMode ? mockMe.name : (profile?.display_name ?? '');
  const me = { id: isDemoMode ? mockMe.id : (session?.user.id ?? 'me'), name };
  const subtitle = isDemoMode ? t('home.demoMode') : (session?.user.email ?? '');
  const themeName = t(`settings.themeNames.${themePreference.theme}`);
  const themeValue =
    Object.keys(themePreference.overrides).length > 0
      ? `${themeName} · ${t('settings.customTheme')}`
      : themeName;
  const openLegal = (doc: LegalDoc) => router.push({ pathname: '/legal', params: { doc } });

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text variant="display" accessibilityRole="header" style={styles.flex}>
          {t('settings.title')}
        </Text>
        <IconButton icon={X} accessibilityLabel={t('settings.close')} onPress={() => goBack()} />
      </View>

      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`${name}. ${t('settings.profileHint')}`}
        onPress={() => router.push('/settings/account')}
        style={styles.profile}
      >
        <Avatar person={me} size="md" />
        <View style={styles.flex}>
          <Text variant="headline" numberOfLines={1}>
            {name}
          </Text>
          <Text variant="caption" numberOfLines={1}>
            {subtitle}
          </Text>
        </View>
        <ChevronRight size={sizes.icon.sm} color={colors.textSecondary} strokeWidth={2} />
      </PressableScale>

      <ListGroup title={t('settings.preferences')}>
        <SettingsRow
          icon={Palette}
          label={t('settings.appearance')}
          value={themeValue}
          onPress={() => router.push('/settings/appearance')}
        />
        <SettingsRow
          icon={Languages}
          label={t('settings.language')}
          value={preferences.languageName}
          onPress={() => setSheet('language')}
        />
        <SettingsRow
          icon={Coins}
          label={t('settings.currency')}
          value={`${preferences.currency} · ${preferences.currencySymbol}`}
          onPress={() => setSheet('currency')}
        />
      </ListGroup>

      <ListGroup title={t('settings.info')}>
        <SettingsRow
          icon={ShieldCheck}
          role="link"
          label={t('legal.privacyLink')}
          onPress={() => openLegal('privacy')}
        />
        <SettingsRow
          icon={FileText}
          role="link"
          label={t('legal.termsLink')}
          onPress={() => openLegal('terms')}
        />
      </ListGroup>

      {isDemoMode ? null : (
        <ListGroup>
          <SettingsRow
            icon={LogOut}
            danger
            label={t('settings.signOut')}
            onPress={() => void signOut()}
          />
        </ListGroup>
      )}

      <Text variant="caption" style={styles.version}>
        {t('settings.version', { version: Constants.expoConfig?.version ?? '1.0.0' })}
      </Text>

      <PreferenceSheets open={sheet} onClose={() => setSheet(null)} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
    padding: screenPadding,
    paddingTop: spacing.xxxl,
    gap: spacing.xl,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.glass,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.glassBorder,
  },
  version: { textAlign: 'center', color: colors.textSecondary },
});
