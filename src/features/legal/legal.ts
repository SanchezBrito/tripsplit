/**
 * Privacy policy and terms of use. The texts live in the translation files
 * (legal.privacy.* and legal.terms.*); this file only says which sections exist,
 * in which order, and when they last changed.
 *
 * DRAFT written for a personal project: have it reviewed before publishing the app
 * in the stores, and fill in LEGAL_CONTACT.
 */

/** Email (or web form) where people can ask about their data. null = not set yet. */
export const LEGAL_CONTACT: string | null = null;

/** Date of the last change to either text. Update it whenever the texts change. */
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
