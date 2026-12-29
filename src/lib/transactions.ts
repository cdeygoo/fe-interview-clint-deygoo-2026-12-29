import type { MerchantCategory, Transaction, TransactionStatus, TransactionType } from '../types';

export type TransactionFields = Omit<Transaction, 'id'>;
export const statuses = ['pending', 'posted', 'declined'] as const satisfies readonly TransactionStatus[];
export const types = ['purchase', 'refund', 'transfer', 'fee', 'interest'] as const satisfies readonly TransactionType[];
export const categories = ['groceries', 'travel', 'dining', 'payroll', 'utilities', 'entertainment',
  'shopping', 'health', 'transfer', 'income', 'fees'] as const satisfies readonly MerchantCategory[];

export function localDateTime(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function parseTransactionDraft(draft: Record<string, unknown>): TransactionFields {
  const { description, amount, direction, status, type, merchantCategory, createdAt } = draft;
  if (typeof description !== 'string' || !description.trim()) throw new Error('Enter a description.');
  if (typeof amount !== 'string' || !/^\d+(\.\d{1,2})?$/.test(amount)) {
    throw new Error('Enter a positive USD amount with up to two decimal places, without commas or a currency symbol.');
  }
  const [dollars, fraction = ''] = amount.split('.');
  const cents = Number(dollars) * 100 + Number(fraction.padEnd(2, '0'));
  if (!Number.isSafeInteger(cents) || cents <= 0) throw new Error('Enter an amount greater than zero within the supported range.');
  if (direction !== 'debit' && direction !== 'credit') throw new Error('Choose debit or credit.');
  const validStatus = statuses.find((value) => value === status);
  const validType = types.find((value) => value === type);
  const validCategory = categories.find((value) => value === merchantCategory);
  if (!validStatus || !validType || !validCategory) throw new Error('Choose a valid status, type, and category.');
  if (typeof createdAt !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(createdAt)) {
    throw new Error('Enter a valid date and time.');
  }
  const date = new Date(createdAt);
  if (!Number.isFinite(date.getTime()) || localDateTime(date) !== createdAt) throw new Error('Enter a valid date and time.');
  return { description: description.trim(), amountCents: direction === 'debit' ? -cents : cents,
    currency: 'USD', status: validStatus, type: validType, merchantCategory: validCategory, createdAt: date.toISOString() };
}

export function matchesTransaction(transaction: Transaction, query: string, status: TransactionStatus | null, type: TransactionType | null): boolean {
  return transaction.description.toLowerCase().includes(query.trim().toLowerCase()) &&
    (status === null || transaction.status === status) && (type === null || transaction.type === type);
}

export function newestFirst(rows: Transaction[]): Transaction[] {
  return [...rows].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}
