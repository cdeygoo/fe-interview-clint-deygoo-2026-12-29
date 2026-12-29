import { useState } from 'react';
import { AccountSummary } from './components/AccountSummary';
import { SearchBar } from './components/SearchBar';
import { TransactionDetail } from './components/TransactionDetail';
import { TransactionList } from './components/TransactionList';
import { useTransactions } from './hooks/useTransactions';
import type { Transaction } from './types';

export default function App() {
  const { transactions, results, query, onSearch, loading, error } = useTransactions();
  const [selected, setSelected] = useState<Transaction | null>(null);
  const ready = !loading && error === null;

  return (
    <div className="app">
      <header className="app-header">
        <h1>Account Transactions</h1>
        <p className="account-meta">Account acct_8842 · USD</p>
      </header>

      {ready && <AccountSummary transactions={transactions} />}

      <div className="toolbar">
        <SearchBar value={query} onChange={onSearch} />
        {ready && <span className="result-count">{results.length} shown</span>}
      </div>

      <div className="content" aria-busy={loading}>
        {loading ? (
          <p className="empty-state" role="status">Loading transactions…</p>
        ) : error ? (
          <div className="empty-state" role="alert">
            <p>{error}</p>
            <button
              type="button"
              className="close-button"
              onClick={() => window.location.reload()}
            >Reload</button>
          </div>
        ) : transactions.length === 0 ? (
          <p className="empty-state">No transactions yet.</p>
        ) : (
          <TransactionList
            transactions={results}
            selectedId={selected?.id ?? null}
            onSelect={setSelected}
          />
        )}
        {ready && selected && (
          <TransactionDetail
            transaction={selected}
            onClose={() => setSelected(null)}
          />
        )}
      </div>
    </div>
  );
}
