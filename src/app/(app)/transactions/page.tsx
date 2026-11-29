'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/states';
import {
  ReceiptModal,
  type ReceiptOrder,
  type ReceiptOutletInfo,
} from '@/components/pos/receipt-modal';
import { formatDateTimeWib, formatRupiah } from '@/lib/format';

type ShiftSummary = {
  id: string;
  status: string;
  openedByName: string;
  openingCash: number;
  cashSales: number;
  nonCashSales: number;
  orderCount: number;
  expectedCash: number;
  closingCashActual: number | null;
  cashDifference: number | null;
  closingNote: string;
  openedAt: string;
  closedAt: string | null;
};

type OrdersSummary = {
  days: number;
  orderCount: number;
  voidCount: number;
  grossSales: number;
  totalDiscount: number;
  totalTax: number;
  netSales: number;
  byMethod: { CASH: number; QRIS: number; TRANSFER: number };
};

export default function TransactionsPage() {
  const [days, setDays] = useState(7);
  const [search, setSearch] = useState('');
  const [summary, setSummary] = useState<OrdersSummary | null>(null);
  const [orders, setOrders] = useState<ReceiptOrder[]>([]);
  const [activeShift, setActiveShift] = useState<ShiftSummary | null>(null);
  const [recentShifts, setRecentShifts] = useState<ShiftSummary[]>([]);
  const [outlet, setOutlet] = useState<ReceiptOutletInfo>({
    name: 'SajiKas Outlet',
    address: '',
    phone: '',
    receiptFooter: '',
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedReceipt, setSelectedReceipt] = useState<ReceiptOrder | null>(null);

  // Close shift modal
  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [actualCashInput, setActualCashInput] = useState('');
  const [closingNote, setClosingNote] = useState('');
  const [shiftPending, setShiftPending] = useState(false);
  const [shiftError, setShiftError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query = new URLSearchParams({ days: String(days) });
      if (search.trim()) query.set('q', search.trim());

      const [ordersRes, shiftsRes, workspaceRes] = await Promise.all([
        fetch(`/api/pos/orders?${query.toString()}`),
        fetch('/api/shifts'),
        fetch('/api/workspace'),
      ]);
      if (!ordersRes.ok || !shiftsRes.ok) {
        throw new Error('Gagal memuat data transaksi dan shift.');
      }
      const ordersPayload = (await ordersRes.json()) as {
        data: { summary: OrdersSummary; orders: ReceiptOrder[] };
      };
      const shiftsPayload = (await shiftsRes.json()) as {
        data: { activeShift: ShiftSummary | null; recentShifts: ShiftSummary[] };
      };
      setSummary(ordersPayload.data.summary);
      setOrders(ordersPayload.data.orders);
      setActiveShift(shiftsPayload.data.activeShift);
      setRecentShifts(shiftsPayload.data.recentShifts);

      if (workspaceRes.ok) {
        const wsPayload = (await workspaceRes.json()) as {
          data: { outlet: ReceiptOutletInfo };
        };
        setOutlet(wsPayload.data.outlet);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Gagal memuat riwayat.');
    } finally {
      setLoading(false);
    }
  }, [days, search]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!closeModalOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setCloseModalOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeModalOpen]);

  async function handleCloseShift(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setShiftError(null);
    setShiftPending(true);
    try {
      const response = await fetch('/api/shifts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          closingCashActual: Math.max(0, Number(actualCashInput) || 0),
          closingNote,
        }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setShiftError(payload?.error ?? 'Gagal menutup shift.');
        return;
      }
      setCloseModalOpen(false);
      setClosingNote('');
      await loadAll();
    } finally {
      setShiftPending(false);
    }
  }

  async function handleVoidOrder(order: ReceiptOrder) {
    if (!window.confirm(`Batalkan (VOID) nota ${order.orderNumber}?`)) return;
    const response = await fetch(`/api/pos/orders/${encodeURIComponent(order.id)}`, {
      method: 'PATCH',
    });
    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(payload?.error ?? 'Hanya akun Pemilik yang dapat membatalkan transaksi.');
      return;
    }
    await loadAll();
  }

  function handleExportCsv() {
    if (orders.length === 0) return;
    const header = ['NoNota', 'Waktu', 'Tipe', 'Metode', 'Status', 'Total'];
    const rows = orders.map((order) => [
      order.orderNumber,
      order.createdAt,
      order.orderType,
      order.paymentMethod,
      order.paymentStatus,
      String(order.grandTotal),
    ]);
    const csv = [header, ...rows].map((cols) => cols.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sajikas-transaksi-${days}hari.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[var(--ink)] sm:text-2xl">
            Transaksi & Shift Kasir
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Rekonsiliasi laci kasir dan daftar nota nyata dari database outlet Anda.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="tx-days" className="sr-only">
            Rentang hari
          </label>
          <select
            id="tx-days"
            value={days}
            onChange={(event) => setDays(Number(event.target.value))}
            className="min-h-[44px] rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-sm font-semibold text-[var(--ink)]"
          >
            <option value={1}>24 Jam Terakhir</option>
            <option value={7}>7 Hari Terakhir</option>
            <option value={30}>30 Hari Terakhir</option>
          </select>
          <button
            type="button"
            disabled={orders.length === 0}
            onClick={handleExportCsv}
            className="min-h-[44px] rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--surface-muted)] disabled:opacity-50"
          >
            Unduh CSV
          </button>
        </div>
      </header>

      {loading ? <LoadingState label="Memuat riwayat transaksi dan shift..." /> : null}
      {!loading && error ? (
        <ErrorState title="Gagal memuat riwayat" message={error} onRetry={loadAll} />
      ) : null}

      {!loading && !error ? (
        <>
          {/* Active Shift Reconciliation Box */}
          <section className="rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface)] p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[var(--ink)]">Status Shift Kasir</h2>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  {activeShift
                    ? `Dibuka oleh ${activeShift.openedByName} pada ${formatDateTimeWib(activeShift.openedAt)}`
                    : 'Tidak ada shift kasir yang sedang aktif.'}
                </p>
              </div>
              {activeShift ? (
                <button
                  type="button"
                  onClick={() => {
                    setActualCashInput(String(activeShift.expectedCash));
                    setShiftError(null);
                    setCloseModalOpen(true);
                  }}
                  className="min-h-[44px] rounded-[8px] bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
                >
                  Tutup Shift & Hitung Kas
                </button>
              ) : null}
            </div>

            {activeShift ? (
              <dl className="mt-4 grid gap-4 border-t border-[var(--border)] pt-4 sm:grid-cols-4">
                <div>
                  <dt className="text-xs text-[var(--muted)]">Modal Awal Laci</dt>
                  <dd className="font-money mt-1 text-base font-bold text-[var(--ink)]">
                    {formatRupiah(activeShift.openingCash)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--muted)]">Penjualan Tunai</dt>
                  <dd className="font-money mt-1 text-base font-bold text-[var(--ink)]">
                    {formatRupiah(activeShift.cashSales)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--muted)]">Non-Tunai (QRIS/Transfer)</dt>
                  <dd className="font-money mt-1 text-base font-bold text-[var(--ink)]">
                    {formatRupiah(activeShift.nonCashSales)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--muted)]">Ekspektasi Uang di Laci</dt>
                  <dd className="font-money mt-1 text-base font-bold text-[var(--brand)]">
                    {formatRupiah(activeShift.expectedCash)}
                  </dd>
                </div>
              </dl>
            ) : null}
          </section>

          {/* Real Sales Summary (only shown when real summary exists) */}
          {summary && summary.orderCount > 0 ? (
            <section className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5">
              <h2 className="text-sm font-bold text-[var(--ink)]">
                Ringkasan Penjualan Nyata ({summary.days} Hari Terakhir)
              </h2>
              <dl className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <dt className="text-xs text-[var(--muted)]">Total Omzet Bersih</dt>
                  <dd className="font-money mt-1 text-xl font-bold text-[var(--ink)]">
                    {formatRupiah(summary.netSales)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--muted)]">Transaksi Lunas</dt>
                  <dd className="font-money mt-1 text-xl font-bold text-[var(--ink)]">
                    {summary.orderCount} nota
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--muted)]">Tunai / QRIS / Transfer</dt>
                  <dd className="font-money mt-1 text-xs font-semibold text-[var(--ink)]">
                    {formatRupiah(summary.byMethod.CASH)} · {formatRupiah(summary.byMethod.QRIS)} ·{' '}
                    {formatRupiah(summary.byMethod.TRANSFER)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--muted)]">Diskon & Pajak Tercatat</dt>
                  <dd className="font-money mt-1 text-xs font-semibold text-[var(--muted)]">
                    Diskon {formatRupiah(summary.totalDiscount)} · Pajak{' '}
                    {formatRupiah(summary.totalTax)}
                  </dd>
                </div>
              </dl>
            </section>
          ) : null}

          {/* Search & Transactions Table */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-bold text-[var(--ink)]">Daftar Nota Transaksi</h2>
              <div>
                <label htmlFor="tx-search" className="sr-only">
                  Cari nomor nota
                </label>
                <input
                  id="tx-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Cari nomor nota (SK-...)"
                  className="min-h-[44px] w-64 max-w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                />
              </div>
            </div>

            {orders.length === 0 ? (
              <EmptyState
                title="Belum ada transaksi pada rentang ini"
                description="Transaksi yang diselesaikan di layar Kasir akan langsung muncul di tabel ini beserta struk digitalnya."
              />
            ) : (
              <div className="overflow-x-auto rounded-[12px] border border-[var(--border)] bg-[var(--surface)]">
                <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)] text-xs font-bold text-[var(--muted)]">
                      <th className="px-4 py-3">No. Nota</th>
                      <th className="px-4 py-3">Waktu</th>
                      <th className="px-4 py-3">Tipe</th>
                      <th className="px-4 py-3">Metode</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Total</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {orders.map((order) => (
                      <tr key={order.id} className="hover:bg-[var(--bg)]">
                        <td className="font-money px-4 py-3 font-semibold text-[var(--ink)]">
                          {order.orderNumber}
                        </td>
                        <td className="px-4 py-3 text-xs text-[var(--muted)]">
                          {formatDateTimeWib(order.createdAt)}
                        </td>
                        <td className="px-4 py-3 text-xs text-[var(--ink)]">
                          {order.orderType}
                          {order.tableLabel ? ` (${order.tableLabel})` : ''}
                        </td>
                        <td className="px-4 py-3 text-xs font-semibold text-[var(--ink)]">
                          {order.paymentMethod}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-block rounded-[6px] px-2 py-0.5 text-xs font-bold ${
                              order.paymentStatus === 'PAID'
                                ? 'bg-[var(--status-ok-bg)] text-[var(--status-ok)]'
                                : 'bg-[var(--status-danger-bg)] text-[var(--status-danger)]'
                            }`}
                          >
                            {order.paymentStatus === 'PAID' ? 'Lunas' : 'Dibatalkan'}
                          </span>
                        </td>
                        <td className="font-money px-4 py-3 text-right font-bold text-[var(--ink)]">
                          {formatRupiah(order.grandTotal)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedReceipt(order)}
                              className="min-h-[44px] rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-muted)]"
                            >
                              Struk
                            </button>
                            {order.paymentStatus === 'PAID' ? (
                              <button
                                type="button"
                                onClick={() => void handleVoidOrder(order)}
                                className="min-h-[44px] rounded-[8px] border border-[var(--status-danger)] px-3 text-xs font-semibold text-[var(--status-danger)] hover:bg-[var(--status-danger-bg)]"
                              >
                                Void
                              </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Shift History */}
          {recentShifts.length > 0 ? (
            <section className="space-y-3">
              <h2 className="text-base font-bold text-[var(--ink)]">Riwayat Shift Kasir</h2>
              <div className="overflow-x-auto rounded-[12px] border border-[var(--border)] bg-[var(--surface)]">
                <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)] font-bold text-[var(--muted)]">
                      <th className="px-4 py-3">Kasir</th>
                      <th className="px-4 py-3">Dibuka</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Ekspektasi Kas</th>
                      <th className="px-4 py-3 text-right">Kas Fisik</th>
                      <th className="px-4 py-3 text-right">Selisih</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {recentShifts.map((shift) => (
                      <tr key={shift.id}>
                        <td className="px-4 py-3 font-semibold text-[var(--ink)]">
                          {shift.openedByName}
                        </td>
                        <td className="px-4 py-3 text-[var(--muted)]">
                          {formatDateTimeWib(shift.openedAt)}
                        </td>
                        <td className="px-4 py-3 font-semibold text-[var(--ink)]">
                          {shift.status === 'OPEN' ? 'Aktif' : 'Selesai'}
                        </td>
                        <td className="font-money px-4 py-3 text-right text-[var(--ink)]">
                          {formatRupiah(shift.expectedCash)}
                        </td>
                        <td className="font-money px-4 py-3 text-right text-[var(--ink)]">
                          {shift.closingCashActual !== null
                            ? formatRupiah(shift.closingCashActual)
                            : 'Belum ditutup'}
                        </td>
                        <td className="font-money px-4 py-3 text-right font-bold text-[var(--ink)]">
                          {shift.cashDifference !== null ? formatRupiah(shift.cashDifference) : '0'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}
        </>
      ) : null}

      {/* Close Shift Modal */}
      {closeModalOpen && activeShift ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="close-shift-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setCloseModalOpen(false);
          }}
        >
          <form
            onSubmit={handleCloseShift}
            className="w-full max-w-md rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface)] p-5 shadow-xl"
          >
            <h2 id="close-shift-title" className="text-base font-bold text-[var(--ink)]">
              Tutup Shift & Rekonsiliasi Kas
            </h2>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Ekspektasi uang tunai di laci:{' '}
              <span className="font-money font-bold text-[var(--ink)]">
                {formatRupiah(activeShift.expectedCash)}
              </span>
            </p>
            {shiftError ? (
              <p role="alert" className="mt-3 text-xs font-semibold text-[var(--status-danger)]">
                {shiftError}
              </p>
            ) : null}
            <div className="mt-4 space-y-3">
              <div>
                <label htmlFor="actual-cash" className="block text-sm font-semibold text-[var(--ink)]">
                  Jumlah uang fisik di laci (Rp)
                </label>
                <input
                  id="actual-cash"
                  type="number"
                  min={0}
                  required
                  value={actualCashInput}
                  onChange={(event) => setActualCashInput(event.target.value)}
                  className="font-money mt-1 min-h-[48px] w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-sm text-[var(--ink)]"
                />
              </div>
              <p className="text-xs text-[var(--muted)]">
                Selisih tercatat:{' '}
                <span className="font-money font-bold text-[var(--ink)]">
                  {formatRupiah((Number(actualCashInput) || 0) - activeShift.expectedCash)}
                </span>
              </p>
              <div>
                <label htmlFor="close-note" className="block text-sm font-semibold text-[var(--ink)]">
                  Catatan penutupan (opsional)
                </label>
                <input
                  id="close-note"
                  value={closingNote}
                  onChange={(event) => setClosingNote(event.target.value)}
                  placeholder="Contoh: serah terima ke shift malam"
                  className="mt-1 min-h-[48px] w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-sm text-[var(--ink)]"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCloseModalOpen(false)}
                className="min-h-[44px] rounded-[8px] border border-[var(--border)] px-4 text-sm font-semibold text-[var(--ink)]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={shiftPending}
                className="min-h-[44px] rounded-[8px] bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)]"
              >
                {shiftPending ? 'Menutup shift...' : 'Konfirmasi Tutup Shift'}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {selectedReceipt ? (
        <ReceiptModal
          order={selectedReceipt}
          outlet={outlet}
          onClose={() => setSelectedReceipt(null)}
        />
      ) : null}
    </div>
  );
}
