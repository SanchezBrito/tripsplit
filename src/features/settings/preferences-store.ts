import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import i18n, { isSupportedLanguage, type Language } from '@/i18n';
import { isSupportedCurrency, pickDefaultCurrency, type Currency } from '@/lib/currencies';

type Preferences = {
  language: Language | null;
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
