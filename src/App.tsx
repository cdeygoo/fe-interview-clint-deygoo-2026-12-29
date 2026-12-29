import { useEffect, useRef, useState } from 'react';
import { AccountSummary } from './components/AccountSummary';
import { SearchBar } from './components/SearchBar';
import { TransactionDetail } from './components/TransactionDetail';
import { TransactionList } from './components/TransactionList';
import { TransactionFilters } from './components/TransactionFilters';
import { useTransactions } from './hooks/useTransactions';

export default function App() {
  const {
    transactions, results, query, onSearch,
    status, type, setStatus, setType, clearAll, loading, error,
  } = useTransactions();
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

  return (
    <div className="app" aria-busy={loading}>
      <header className="app-header">
        <h1>Account Transactions</h1>
        <p className="account-meta">Account acct_8842 · USD</p>
      </header>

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
              onClose={() => {
                setSelectedId(null);
                searchInput.current?.focus();
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}
