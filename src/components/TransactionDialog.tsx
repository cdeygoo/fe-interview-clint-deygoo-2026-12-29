import { useEffect, useRef, type ReactNode } from 'react';

export function TransactionDialog({ title, onCancel, children }: {
  title: string; onCancel: () => void; children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const opener = document.activeElement;
    const dialog = ref.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, []);
  return (
    <dialog ref={ref} className="transaction-dialog" aria-labelledby="transaction-dialog-title"
      onCancel={(event) => { event.preventDefault(); onCancel(); }}>
      <h2 id="transaction-dialog-title">{title}</h2>
      {children}
    </dialog>
  );
}
