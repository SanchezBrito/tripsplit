import 'i18next';

import type es from './locales/es.json';

// Makes `t('some.key')` type-safe: unknown keys are a compile error.
// Spanish is the source of truth for the keys.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: { translation: typeof es };
    returnNull: false;
  }
}
