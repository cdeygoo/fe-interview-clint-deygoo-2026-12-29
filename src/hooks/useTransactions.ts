import { useEffect, useMemo, useState } from 'react';
import { debounce } from '../lib/debounce';
import type { Transaction, TransactionStatus, TransactionType } from '../types';

export interface UseTransactions {
  /** The full account, unfiltered. */
  transactions: Transaction[];
  /** Rows matching description AND status AND type, in source order. */
  results: Transaction[];
  /** Current value of the search box. */
  query: string;
  /** Update the search query. */
  onSearch: (value: string) => void;
  /** Null means all values. Status and type changes apply immediately. */
  status: TransactionStatus | null;
  type: TransactionType | null;
  setStatus: (value: TransactionStatus | null) => void;
  setType: (value: TransactionType | null) => void;
  /** Reset all criteria immediately, cancelling any queued search. */
  clearAll: () => void;
  loading: boolean;
  error: string | null;
}

/**
 * Owns the account's transactions and combined search/filter criteria.
 *
 * Searching is debounced so we don't re-filter on every keystroke.
 */
export function useTransactions(): UseTransactions {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [query, setQuery] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [status, setStatus] = useState<TransactionStatus | null>(null);
  const [type, setType] = useState<TransactionType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/transactions')
      .then((res) => {
        if (!res.ok) throw new Error('Transaction request failed');
        return res.json();
      })
      .then((data: Transaction[]) => {
        if (!active) return;
        setTransactions(data);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError('Unable to load transactions. Please reload to try again.');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const debouncedSearch = useMemo(
    () =>
      debounce((q: string) => {
        setSearchTerm(q.trim().toLowerCase());
      }, 250),
    [],
  );

  useEffect(() => () => debouncedSearch.cancel(), [debouncedSearch]);

  const results = useMemo(
    () => transactions.filter((transaction) =>
      (!searchTerm || transaction.description.toLowerCase().includes(searchTerm)) &&
      (status === null || transaction.status === status) &&
      (type === null || transaction.type === type),
    ),
    [transactions, searchTerm, status, type],
  );

  const onSearch = (value: string) => {
    setQuery(value);
    debouncedSearch(value);
  };

  const clearAll = () => {
    debouncedSearch.cancel();
    setQuery('');
    setSearchTerm('');
    setStatus(null);
    setType(null);
  };

  return {
    transactions, results, query, onSearch,
    status, type, setStatus, setType, clearAll,
    loading, error,
  };
}
