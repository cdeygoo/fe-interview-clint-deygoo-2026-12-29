import type { TransactionStatus, TransactionType } from '../types';

const statuses: readonly TransactionStatus[] = ['pending', 'posted', 'declined'];
const types: readonly TransactionType[] = ['purchase', 'refund', 'transfer', 'fee', 'interest'];

interface TransactionFiltersProps {
  status: TransactionStatus | null;
  type: TransactionType | null;
  onStatusChange: (value: TransactionStatus | null) => void;
  onTypeChange: (value: TransactionType | null) => void;
}

export function TransactionFilters({
  status, type, onStatusChange, onTypeChange,
}: TransactionFiltersProps) {
  return (
    <>
      <label className="filter-field">
        Status
        <select
          value={status ?? ''}
          onChange={(event) => {
            const value = event.currentTarget.value;
            onStatusChange(statuses.find((status) => status === value) ?? null);
          }}
        >
          <option value="">All statuses</option>
          {statuses.map((status) => (
            <option key={status} value={status}>
              {status[0].toUpperCase() + status.slice(1)}
            </option>
          ))}
        </select>
      </label>
      <label className="filter-field">
        Type
        <select
          value={type ?? ''}
          onChange={(event) => {
            const value = event.currentTarget.value;
            onTypeChange(types.find((type) => type === value) ?? null);
          }}
        >
          <option value="">All types</option>
          {types.map((type) => (
            <option key={type} value={type}>
              {type[0].toUpperCase() + type.slice(1)}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
