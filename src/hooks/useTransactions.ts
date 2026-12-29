import { useEffect, useMemo, useState } from 'react';
import { debounce } from '../lib/debounce';
import type { Transaction } from '../types';

export interface UseTransactions {
  /** The full account, unfiltered. */
  transactions: Transaction[];
  /** The rows that match the current search query. */
  results: Transaction[];
  /** Current value of the search box. */
  query: string;
  /** Update the search query. */
  onSearch: (value: string) => void;
  loading: boolean;
  error: string | null;
}

/**
 * Owns the account's transactions and the description search.
 *
 * Searching is debounced so we don't re-filter on every keystroke.
 */
export function useTransactions(): UseTransactions {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [query, setQuery] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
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

  const results = useMemo(
    () => searchTerm
      ? transactions.filter((t) =>
          t.description.toLowerCase().includes(searchTerm),
        )
      : transactions,
    [transactions, searchTerm],
  );

  const onSearch = (value: string) => {
    setQuery(value);
    debouncedSearch(value);
  };

  return { transactions, results, query, onSearch, loading, error };
}
