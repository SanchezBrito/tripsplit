export type ReceiptErrorKey =
  | 'receipts.errors.demo'
  | 'receipts.errors.unreadable'
  | 'receipts.errors.dailyLimit'
  | 'receipts.errors.notConfigured'
  | 'receipts.errors.generic';

export class ReceiptError extends Error {
  constructor(readonly key: ReceiptErrorKey) {
    super(key);
    this.name = 'ReceiptError';
  }
}

/** Maps the error codes of the scan-receipt function to our messages. */
export function receiptErrorKey(code: unknown): ReceiptErrorKey {
  switch (code) {
    case 'unreadable':
      return 'receipts.errors.unreadable';
    case 'daily_limit':
      return 'receipts.errors.dailyLimit';
    case 'ai_not_configured':
      return 'receipts.errors.notConfigured';
    default:
      return 'receipts.errors.generic';
  }
}
