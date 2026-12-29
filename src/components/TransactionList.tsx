import { TransactionRow } from './TransactionRow';
import type { Transaction } from '../types';

interface TransactionListProps {
  transactions: Transaction[];
  selectedId: string | null;
  onSelect: (transaction: Transaction) => void;
  hasCriteria: boolean;
  onClear: () => void;
}

export function TransactionList({
  transactions,
  selectedId,
  onSelect,
  hasCriteria,
  onClear,
}: TransactionListProps) {
  if (transactions.length === 0) {
    return (
      <div className="empty-state">
        <p>{hasCriteria ? 'No transactions match your search and filters.' : 'No transactions yet.'}</p>
        {hasCriteria && <button type="button" className="clear-button" onClick={onClear}>Clear all</button>}
      </div>
    );
  }

  return (
    <table className="txn-table">
      <caption className="sr-only">Transactions matching your search and filters</caption>
      <thead>
        <tr>
          <th>Description</th>
          <th>Status</th>
          <th>Type</th>
          <th>Date</th>
          <th className="txn-amount">Amount</th>
        </tr>
      </thead>
      <tbody>
        {transactions.map((transaction) => (
          <TransactionRow
            key={transaction.id}
            transaction={transaction}
            isSelected={transaction.id === selectedId}
            onSelect={onSelect}
          />
        ))}
      </tbody>
    </table>
  );
}
