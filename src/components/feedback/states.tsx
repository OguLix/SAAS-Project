import type { ReactNode } from 'react';

export function LoadingState({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[180px] flex-col items-center justify-center gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6 text-center"
    >
      <div
        aria-hidden="true"
        className="h-6 w-6 rounded-full border-2 border-[var(--border-strong)] border-t-[var(--brand)] animate-spin"
      />
      <p className="text-sm font-medium text-[var(--muted)]">{label}</p>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-[12px] border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-6">
      <h2 className="text-base font-semibold text-[var(--ink)]">{title}</h2>
      <p className="max-w-md text-sm text-[var(--muted)]">{description}</p>
      {action ? <div className="pt-1">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title,
  message,
  onRetry,
}: {
  title: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-[12px] border border-[var(--status-danger)] bg-[var(--status-danger-bg)] p-5"
    >
      <h2 className="text-base font-semibold text-[var(--status-danger)]">{title}</h2>
      <p className="text-sm text-[var(--ink)]">{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="min-h-[44px] rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--surface-muted)]"
        >
          Coba Muat Ulang
        </button>
      ) : null}
    </div>
  );
}
