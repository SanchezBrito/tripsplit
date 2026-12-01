import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import i18n, { isSupportedLanguage, type Language } from '@/i18n';
import { isSupportedCurrency, pickDefaultCurrency, type Currency } from '@/lib/currencies';

type Preferences = {
  /** null = follow the phone's language. */
  language: Language | null;
  /** Currency amounts are converted to for display (phase 4). */
  currency: Currency;
};

type PreferencesState = Preferences & {
  setLanguage: (language: Language) => void;
  setCurrency: (currency: Currency) => void;
};

const defaults: Preferences = {
  language: null,
  currency: pickDefaultCurrency(getLocales()[0]?.currencyCode),
};

/**
 * Local, per-device user preferences, saved with AsyncStorage so they survive
 * closing the app. (Will also be synced to the user's profile once auth exists.)
 *
 * Why Zustand: these values are not server data and several screens read them.
 */
export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      ...defaults,
      setLanguage: (language) => {
        void i18n.changeLanguage(language);
        set({ language });
      },
      setCurrency: (currency) => set({ currency }),
    }),
    {
      name: 'tripsplit.preferences',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ language, currency }) => ({ language, currency }),
      // Stored data is untrusted input: keep only values we recognise.
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<Record<keyof Preferences, unknown>>;
        return {
          ...current,
          language: isSupportedLanguage(saved.language as string)
            ? (saved.language as Language)
            : null,
          currency: isSupportedCurrency(saved.currency as string)
            ? (saved.currency as Currency)
            : current.currency,
        };
      },
      onRehydrateStorage: () => (state) => {
        if (state?.language) void i18n.changeLanguage(state.language);
      },
    },
  ),
);
