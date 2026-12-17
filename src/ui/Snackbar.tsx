import { useEffect } from 'react';

interface Props {
  message: string;
  actionLabel?: string;
  onAction?(): void;
  onDismiss(): void;
  durationMs?: number;
}

export function Snackbar({ message, actionLabel, onAction, onDismiss, durationMs = 5000 }: Props) {
  useEffect(() => {
    const t = window.setTimeout(onDismiss, durationMs);
    return () => window.clearTimeout(t);
  }, [onDismiss, durationMs]);
  return (
    <div className="snackbar" role="status">
      <span>{message}</span>
      {actionLabel && <button onClick={onAction}>{actionLabel}</button>}
    </div>
  );
}
