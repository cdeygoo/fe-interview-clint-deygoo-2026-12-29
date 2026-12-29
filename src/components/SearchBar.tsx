import type { Ref } from 'react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  inputRef?: Ref<HTMLInputElement>;
}

export function SearchBar({ value, onChange, inputRef }: SearchBarProps) {
  return (
    <input
      ref={inputRef}
      type="search"
      className="search-bar"
      placeholder="Search transactions…"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      aria-label="Search transactions by description"
    />
  );
}
