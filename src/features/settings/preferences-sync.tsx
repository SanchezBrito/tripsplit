import { useEffect } from 'react';

import { useProfile } from '@/features/profile/use-profile';
import { isSupportedLanguage } from '@/i18n';
import { isSupportedCurrency } from '@/lib/currencies';

import { usePreferences } from './preferences-store';

/**
 * When the profile loads (after signing in, or on another device), the saved
 * preferences on the server win over the local ones. Renders nothing.
 */
export function PreferencesSync() {
  const { data: profile } = useProfile();
  const setLanguage = usePreferences((state) => state.setLanguage);
  const setCurrency = usePreferences((state) => state.setCurrency);

  useEffect(() => {
    if (!profile) return;
    if (isSupportedLanguage(profile.preferred_language)) setLanguage(profile.preferred_language);
    if (isSupportedCurrency(profile.preferred_currency)) setCurrency(profile.preferred_currency);
  }, [profile, setLanguage, setCurrency]);

  return null;
}
