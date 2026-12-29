import { useEffect, useRef, useState } from 'react';
import { AccountSummary } from './components/AccountSummary';
import { SearchBar } from './components/SearchBar';
import { TransactionDetail } from './components/TransactionDetail';
import { TransactionList } from './components/TransactionList';
import { TransactionFilters } from './components/TransactionFilters';
import { useTransactions } from './hooks/useTransactions';
import { TransactionForm } from './components/TransactionForm';
import { TransactionDialog } from './components/TransactionDialog';
import { matchesTransaction, type TransactionFields } from './lib/transactions';
import { formatCents } from './lib/money';
import type { Transaction } from './types';

export default function App() {
  const {
    transactions, results, query, onSearch,
    status, type, setStatus, setType, clearAll, loading, error,
    createTransaction, updateTransaction, deleteTransaction,
  } = useTransactions();
  const [editor, setEditor] = useState<{ transaction?: Transaction } | null>(null);
  const [deleting, setDeleting] = useState<Transaction | null>(null);
  const [notice, setNotice] = useState<{ text: string; transaction?: Transaction } | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = results.find((transaction) => transaction.id === selectedId);
  const searchInput = useRef<HTMLInputElement>(null);
  const hasCriteria = query !== '' || status !== null || type !== null;

  useEffect(() => {
    if (selectedId !== null && !selected) setSelectedId(null);
  }, [selectedId, selected]);

  const reset = () => {
    clearAll();
    searchInput.current?.focus();
  };

  const save = (fields: TransactionFields) => {
    let id: string;
    if (editor?.transaction) {
      id = editor.transaction.id;
      updateTransaction(id, fields);
    } else {
      id = createTransaction(fields);
    }
    const transaction = { ...fields, id };
    const visible = matchesTransaction(transaction, query, status, type);
    setNotice({ text: editor?.transaction ? 'Transaction updated.' : 'Transaction added.', transaction });
    setSelectedId(visible ? id : null);
    setEditor(null);
    if (!visible) requestAnimationFrame(() => searchInput.current?.focus());
  };

  const hiddenNotice = notice?.transaction && !matchesTransaction(notice.transaction, query, status, type);

  return (
    <div className="app" aria-busy={loading}>
      <header className="app-header">
        <div>
          <h1>Account Transactions</h1>
          <p className="account-meta">Account acct_8842 · USD</p>
        </div>
        <button type="button" className="primary-button" disabled={loading || !!error} onClick={() => setEditor({})}>
          Add transaction
        </button>
      </header>
      <p className="form-context">Demo admin workspace · Changes last until reload.</p>

      {!loading && !error && (
        <>
          <p className="summary-context">Account-wide totals</p>
          <AccountSummary transactions={transactions} />
        </>
      )}

      <div className="toolbar" role="search" aria-label="Find transactions">
        <label className="filter-field search-field">
          Search by description
          <SearchBar value={query} onChange={onSearch} inputRef={searchInput} />
        </label>
        <TransactionFilters
          status={status}
          type={type}
          onStatusChange={setStatus}
          onTypeChange={setType}
        />
        <button type="button" className="clear-button" disabled={!hasCriteria} onClick={reset}>
          Clear all
        </button>
      </div>

      <p className="result-count" role="status" aria-atomic="true">
        {loading ? 'Loading transactions…' : error ? 'Transactions unavailable' :
          `${results.length} of ${transactions.length} transactions`}
      </p>

      <div aria-live="polite" aria-atomic="true">
        {notice && <div className="transaction-notice">
          <span>{notice.text}{hiddenNotice ? ' Hidden by your current search or filters.' : ''}</span>
          {hiddenNotice && <button type="button" className="clear-button" onClick={reset}>Show all transactions</button>}
          <button type="button" className="close-button" onClick={() => setNotice(null)} aria-label="Dismiss notification">Dismiss</button>
        </div>}
      </div>

      {error && (
        <div className="empty-state" role="alert">
          <p>{error}</p>
          <button
            type="button"
            className="close-button"
            onClick={() => window.location.reload()}
          >
            Reload
          </button>
        </div>
      )}

      {!loading && !error && (
        <div className="content">
          <div className="transaction-list">
            <TransactionList
              transactions={results}
              selectedId={selected?.id ?? null}
              onSelect={(transaction) => setSelectedId(transaction.id)}
              hasCriteria={hasCriteria}
              onClear={reset}
            />
          </div>
          {selected && (
            <TransactionDetail
              transaction={selected}
              onEdit={() => setEditor({ transaction: selected })}
              onDelete={() => setDeleting(selected)}
              onClose={() => {
                setSelectedId(null);
                searchInput.current?.focus();
              }}
            />
          )}
        </div>
      )}
      {editor && <TransactionForm transaction={editor.transaction} onSave={save} onCancel={() => setEditor(null)} />}
      {deleting && <TransactionDialog title="Delete transaction?" onCancel={() => setDeleting(null)}>
        <p>Delete <strong>{deleting.description}</strong> for <strong>{formatCents(deleting.amountCents, deleting.currency)}</strong>?</p>
        <p>This removes the record from this demo account and recalculates the account totals. It cannot be undone during this session.</p>
        <div className="transaction-actions">
          <button type="button" className="clear-button" autoFocus onClick={() => setDeleting(null)}>Cancel</button>
          <button type="button" className="danger-button" onClick={() => {
            deleteTransaction(deleting.id);
            setSelectedId(null);
            setDeleting(null);
            setNotice({ text: 'Transaction deleted.' });
            requestAnimationFrame(() => searchInput.current?.focus());
          }}>Delete transaction</button>
        </div>
      </TransactionDialog>}
    </div>
  );
}
