export const LEGAL_CONTACT: string | null = null;

export const LEGAL_UPDATED = '2026-12-03';

export const LEGAL_DOCS = {
  privacy: [
    'who',
    'data',
    'why',
    'sharing',
    'transfers',
    'retention',
    'rights',
    'minors',
    'changes',
  ],
  terms: ['what', 'account', 'content', 'money', 'ai', 'liability', 'ending', 'law'],
} as const;

export type LegalDoc = keyof typeof LEGAL_DOCS;

export function isLegalDoc(value: unknown): value is LegalDoc {
  return value === 'privacy' || value === 'terms';
}
