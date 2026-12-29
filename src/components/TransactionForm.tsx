import { useState, type FormEvent } from 'react';
import type { Transaction } from '../types';
import { categories, localDateTime, parseTransactionDraft, statuses, types, type TransactionFields } from '../lib/transactions';
import { TransactionDialog } from './TransactionDialog';

export function TransactionForm({ transaction, onSave, onCancel }: {
  transaction?: Transaction; onSave: (fields: TransactionFields) => void; onCancel: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [initialDate] = useState(() => localDateTime(new Date(transaction?.createdAt ?? Date.now())));
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const draft = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const fields = parseTransactionDraft(draft);
      // A description-only edit must preserve the original timestamp, including seconds.
      if (transaction && draft.createdAt === initialDate) fields.createdAt = transaction.createdAt;
      onSave(fields);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to save transaction.');
    }
  };
  return (
    <TransactionDialog title={transaction ? 'Edit transaction' : 'Add transaction'} onCancel={onCancel}>
      <p className="form-context">Account acct_8842 · USD. Changes last until this page is reloaded.</p>
      <form onSubmit={submit}>
        <label>Description<input name="description" required autoFocus maxLength={200} defaultValue={transaction?.description ?? ''} /></label>
        <div className="form-grid">
          <label>Amount (USD)<input name="amount" inputMode="decimal" required placeholder="25.00"
            defaultValue={transaction ? (Math.abs(transaction.amountCents) / 100).toFixed(2) : ''} /></label>
          <label>Direction<select name="direction" defaultValue={transaction && transaction.amountCents > 0 ? 'credit' : 'debit'}>
            <option value="debit">Debit (money out)</option><option value="credit">Credit (money in)</option>
          </select></label>
          <label>Status<select name="status" defaultValue={transaction?.status ?? 'pending'}>
            {statuses.map((value) => <option key={value} value={value}>{value}</option>)}
          </select></label>
          <label>Type<select name="type" defaultValue={transaction?.type ?? 'purchase'}>
            {types.map((value) => <option key={value} value={value}>{value}</option>)}
          </select></label>
          <label>Category<select name="merchantCategory" defaultValue={transaction?.merchantCategory ?? 'shopping'}>
            {categories.map((value) => <option key={value} value={value}>{value}</option>)}
          </select></label>
          <label>Date and time (local)<input name="createdAt" type="datetime-local" required defaultValue={initialDate} /></label>
        </div>
        {error && <p role="alert" className="form-error">{error}</p>}
        <div className="transaction-actions">
          <button type="button" className="clear-button" onClick={onCancel}>Cancel</button>
          <button type="submit" className="primary-button">{transaction ? 'Save changes' : 'Add transaction'}</button>
        </div>
      </form>
    </TransactionDialog>
  );
}
