'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/states';
import { formatTimeWib, type SelectedVariantOption } from '@/lib/format';

type KitchenTicket = {
  id: string;
  orderNumber: string;
  orderType: string;
  tableLabel: string;
  customerName: string;
  kitchenStatus: 'WAITING' | 'PREPARING' | 'READY' | 'SERVED';
  createdAt: string;
  items: Array<{
    id: string;
    productName: string;
    quantity: number;
    notes: string;
    selectedOptions: SelectedVariantOption[];
  }>;
};

const COLUMNS: Array<{
  status: 'WAITING' | 'PREPARING' | 'READY';
  title: string;
  nextStatus: 'PREPARING' | 'READY' | 'SERVED';
  actionLabel: string;
}> = [
  {
    status: 'WAITING',
    title: 'Menunggu Dapur',
    nextStatus: 'PREPARING',
    actionLabel: 'Mulai Masak',
  },
  {
    status: 'PREPARING',
    title: 'Sedang Diproses',
    nextStatus: 'READY',
    actionLabel: 'Tandai Siap Saji',
  },
  {
    status: 'READY',
    title: 'Siap Disajikan',
    nextStatus: 'SERVED',
    actionLabel: 'Selesai Diantar',
  },
];

export default function KitchenPage() {
  const [tickets, setTickets] = useState<KitchenTicket[]>([]);
  const [lockedByPlan, setLockedByPlan] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadTickets = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/kitchen');
      if (!response.ok) {
        throw new Error('Gagal memuat antrean dapur.');
      }
      const payload = (await response.json()) as {
        data: { lockedByPlan: boolean; tickets: KitchenTicket[] };
      };
      setLockedByPlan(payload.data.lockedByPlan);
      setTickets(payload.data.tickets);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Gagal memuat antrean dapur.');
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTickets(true);
    const interval = window.setInterval(() => {
      void loadTickets(false);
    }, 5000);
    return () => window.clearInterval(interval);
  }, [loadTickets]);

  async function advanceTicket(ticketId: string, nextStatus: 'PREPARING' | 'READY' | 'SERVED') {
    setUpdatingId(ticketId);
    try {
      const response = await fetch(`/api/kitchen/${encodeURIComponent(ticketId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kitchenStatus: nextStatus }),
      });
      if (!response.ok) {
        throw new Error('Gagal memperbarui status tiket dapur.');
      }
      await loadTickets(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Gagal memperbarui status dapur.');
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[var(--ink)] sm:text-2xl">Layar Dapur (KDS)</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Antrean pesanan aktif yang sudah dibayar di kasir. Diperbarui otomatis setiap 5 detik.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadTickets(true)}
          className="min-h-[44px] rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--surface-muted)]"
        >
          Muat Ulang Antrean
        </button>
      </header>

      {loading ? <LoadingState label="Memuat antrean dapur..." /> : null}
      {!loading && error ? (
        <ErrorState
          title="Antrean dapur tidak dapat dimuat"
          message={error}
          onRetry={() => void loadTickets(true)}
        />
      ) : null}

      {!loading && !error && lockedByPlan ? (
        <EmptyState
          title="Layar Dapur (KDS) aktif pada paket Pro"
          description="Outlet Anda saat ini berada pada paket Starter. Aktifkan simulasi paket Pro di Pengaturan untuk menyalakan papan antrean dapur ini."
          action={
            <Link
              href="/settings"
              className="inline-flex min-h-[48px] items-center rounded-[8px] bg-[var(--brand)] px-4 text-sm font-semibold text-[var(--brand-ink)]"
            >
              Buka Pengaturan Paket
            </Link>
          }
        />
      ) : null}

      {!loading && !error && !lockedByPlan && tickets.length === 0 ? (
        <EmptyState
          title="Tidak ada pesanan aktif di dapur"
          description="Pesanan yang dibayar pada layar Kasir akan langsung muncul di papan ini."
          action={
            <Link
              href="/pos"
              className="inline-flex min-h-[48px] items-center rounded-[8px] bg-[var(--brand)] px-4 text-sm font-semibold text-[var(--brand-ink)]"
            >
              Buat Pesanan di Kasir
            </Link>
          }
        />
      ) : null}

      {!loading && !error && !lockedByPlan && tickets.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {COLUMNS.map((column) => {
            const list = tickets.filter((ticket) => ticket.kitchenStatus === column.status);
            return (
              <section
                key={column.status}
                aria-label={column.title}
                className="flex flex-col gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4"
              >
                <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                  <h2 className="text-sm font-bold text-[var(--ink)]">{column.title}</h2>
                  <span className="font-money rounded-[6px] bg-[var(--surface-muted)] px-2 py-0.5 text-xs font-bold text-[var(--ink)]">
                    {list.length}
                  </span>
                </div>

                {list.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[var(--muted)]">
                    Belum ada tiket di kolom ini.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {list.map((ticket) => (
                      <article
                        key={ticket.id}
                        className="rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg)] p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-money text-sm font-bold text-[var(--ink)]">
                              {ticket.orderNumber}
                            </p>
                            <p className="text-xs text-[var(--muted)]">
                              {ticket.orderType}
                              {ticket.tableLabel ? ` · ${ticket.tableLabel}` : ''}
                              {ticket.customerName ? ` · ${ticket.customerName}` : ''}
                            </p>
                          </div>
                          <span className="font-money text-xs font-semibold text-[var(--muted)]">
                            {formatTimeWib(ticket.createdAt)}
                          </span>
                        </div>

                        <ul className="mt-3 space-y-1.5 border-t border-dashed border-[var(--border)] pt-2.5 text-sm">
                          {ticket.items.map((item) => (
                            <li key={item.id}>
                              <p className="font-semibold text-[var(--ink)]">
                                {item.quantity}x {item.productName}
                              </p>
                              {item.selectedOptions.length > 0 ? (
                                <p className="pl-4 text-xs text-[var(--muted)]">
                                  {item.selectedOptions.map((opt) => opt.name).join(', ')}
                                </p>
                              ) : null}
                              {item.notes ? (
                                <p className="pl-4 text-xs font-medium text-[var(--status-warn)]">
                                  Catatan: {item.notes}
                                </p>
                              ) : null}
                            </li>
                          ))}
                        </ul>

                        <button
                          type="button"
                          disabled={updatingId === ticket.id}
                          onClick={() => void advanceTicket(ticket.id, column.nextStatus)}
                          className={`mt-3 min-h-[48px] w-full rounded-[8px] px-3 text-sm font-bold transition-colors duration-100 disabled:opacity-60 ${
                            column.status === 'WAITING'
                              ? 'bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]'
                              : 'bg-[var(--brand)] text-[var(--brand-ink)] hover:opacity-95'
                          }`}
                        >
                          {updatingId === ticket.id ? 'Menyimpan...' : column.actionLabel}
                        </button>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
