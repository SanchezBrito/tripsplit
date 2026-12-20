import { useTranslation } from 'react-i18next';

import { Text } from '@/components/text';
import { useAuth } from '@/features/auth/auth-provider';
import { SettingsPage } from '@/features/settings/settings-page';

import { AccountSection } from './account-section';

export function AccountScreen() {
  const { t } = useTranslation();
  const { isDemoMode } = useAuth();
  return (
    <SettingsPage title={t('settings.account')}>
      {isDemoMode ? <Text variant="body">{t('settings.demoModeHint')}</Text> : <AccountSection />}
    </SettingsPage>
  );
}
