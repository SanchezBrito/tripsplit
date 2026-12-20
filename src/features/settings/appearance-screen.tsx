import { useTranslation } from 'react-i18next';

import { AppearanceEditor } from './appearance-editor';
import { SettingsPage } from './settings-page';

export function AppearanceScreen() {
  const { t } = useTranslation();
  return (
    <SettingsPage title={t('settings.appearance')}>
      <AppearanceEditor />
    </SettingsPage>
  );
}
