'use client';

import { useEffect, useState } from 'react';
import { formatDateTimeWib, formatRupiah, type SelectedVariantOption } from '@/lib/format';

export type ReceiptOrder = {
  id: string;
  orderNumber: string;
  orderType: string;
  tableLabel: string;
  customerName: string;
  paymentStatus: string;
  paymentMethod: string;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  grandTotal: number;
  paidAmount: number;
  changeAmount: number;
  cashierName: string;
  createdAt: string;
  items: Array<{
    id: string;
    productName: string;
    selectedOptions: SelectedVariantOption[];
    notes: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
};

export type ReceiptOutletInfo = {
  name: string;
  address: string;
  phone: string;
  receiptFooter: string;
};

const ORDER_TYPE_LABEL: Record<string, string> = {
  DINE_IN: 'Makan di Tempat',
  TAKEAWAY: 'Bungkus',
  DELIVERY: 'Pesan Antar',
};

export function ReceiptModal({
  order,
  outlet,
  onClose,
}: {
  order: ReceiptOrder;
  outlet: ReceiptOutletInfo;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  async function handleCopy() {
    const lines = [
      outlet.name,
      outlet.address || null,
      `Nota: ${order.orderNumber}`,
      `Waktu: ${formatDateTimeWib(order.createdAt)}`,
      `Tipe: ${ORDER_TYPE_LABEL[order.orderType] ?? order.orderType}${order.tableLabel ? ` (${order.tableLabel})` : ''}`,
      '--------------------------------',
      ...order.items.map(
        (item) =>
          `${item.quantity}x ${item.productName}${item.selectedOptions.length ? ` (${item.selectedOptions.map((opt) => opt.name).join(', ')})` : ''} = ${formatRupiah(item.lineTotal)}`,
      ),
      '--------------------------------',
      `Subtotal: ${formatRupiah(order.subtotal)}`,
      order.discountAmount > 0 ? `Diskon: -${formatRupiah(order.discountAmount)}` : null,
      order.taxAmount > 0 ? `Pajak: ${formatRupiah(order.taxAmount)}` : null,
      `TOTAL: ${formatRupiah(order.grandTotal)}`,
      `Bayar (${order.paymentMethod}): ${formatRupiah(order.paidAmount)}`,
      order.changeAmount > 0 ? `Kembali: ${formatRupiah(order.changeAmount)}` : null,
      outlet.receiptFooter,
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface)] shadow-xl">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <h2 id="receipt-modal-title" className="text-base font-bold text-[var(--ink)]">
            Pratinjau Struk Pembayaran
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau struk"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] border border-[var(--border)] text-sm font-semibold text-[var(--ink)] hover:bg-[var(--surface-muted)]"
          >
            Tutup
          </button>
        </div>

        <div className="overflow-y-auto p-5">
          <div
            id="thermal-receipt-sheet"
            className="mx-auto max-w-[320px] rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg)] p-4 text-xs text-[var(--ink)]"
          >
            <div className="text-center">
              <p className="text-sm font-bold">{outlet.name}</p>
              {outlet.address ? <p className="mt-0.5 text-[var(--muted)]">{outlet.address}</p> : null}
              {outlet.phone ? <p className="text-[var(--muted)]">{outlet.phone}</p> : null}
            </div>

            <div className="my-3 border-t border-dashed border-[var(--border-strong)] pt-2">
              <div className="flex justify-between gap-2">
                <span className="text-[var(--muted)]">No. Nota</span>
                <span className="font-money font-semibold">{order.orderNumber}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--muted)]">Waktu</span>
                <span>{formatDateTimeWib(order.createdAt)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--muted)]">Kasir</span>
                <span>{order.cashierName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--muted)]">Tipe</span>
                <span>
                  {ORDER_TYPE_LABEL[order.orderType] ?? order.orderType}
                  {order.tableLabel ? ` / ${order.tableLabel}` : ''}
                </span>
              </div>
              {order.paymentStatus === 'VOID' ? (
                <p className="mt-1 font-bold text-[var(--status-danger)]">STATUS: DIBATALKAN (VOID)</p>
              ) : null}
            </div>

            <div className="my-3 space-y-2 border-t border-dashed border-[var(--border-strong)] pt-2">
              {order.items.map((item) => (
                <div key={item.id}>
                  <div className="flex justify-between gap-2 font-medium">
                    <span>
                      {item.quantity}x {item.productName}
                    </span>
                    <span className="font-money">{formatRupiah(item.lineTotal)}</span>
                  </div>
                  {item.selectedOptions.length > 0 ? (
                    <p className="pl-4 text-[11px] text-[var(--muted)]">
                      {item.selectedOptions.map((opt) => opt.name).join(', ')}
                    </p>
                  ) : null}
                  {item.notes ? (
                    <p className="pl-4 text-[11px] italic text-[var(--muted)]">
                      Catatan: {item.notes}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>

            <div className="my-3 space-y-1 border-t border-dashed border-[var(--border-strong)] pt-2">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-money">{formatRupiah(order.subtotal)}</span>
              </div>
              {order.discountAmount > 0 ? (
                <div className="flex justify-between">
                  <span>Diskon</span>
                  <span className="font-money">-{formatRupiah(order.discountAmount)}</span>
                </div>
              ) : null}
              {order.taxAmount > 0 ? (
                <div className="flex justify-between">
                  <span>Pajak</span>
                  <span className="font-money">{formatRupiah(order.taxAmount)}</span>
                </div>
              ) : null}
              <div className="flex justify-between pt-1 text-sm font-bold">
                <span>TOTAL</span>
                <span className="font-money">{formatRupiah(order.grandTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Bayar ({order.paymentMethod})</span>
                <span className="font-money">{formatRupiah(order.paidAmount)}</span>
              </div>
              {order.changeAmount > 0 ? (
                <div className="flex justify-between font-semibold">
                  <span>Kembali</span>
                  <span className="font-money">{formatRupiah(order.changeAmount)}</span>
                </div>
              ) : null}
            </div>

            <p className="mt-3 border-t border-dashed border-[var(--border-strong)] pt-2 text-center text-[11px] text-[var(--muted)]">
              {outlet.receiptFooter}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-[var(--border)] px-5 py-4">
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[48px] flex-1 rounded-[8px] bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
          >
            Cetak Struk
          </button>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="min-h-[48px] rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--surface-muted)]"
          >
            {copied ? 'Tersalin' : 'Salin Ringkasan'}
          </button>
        </div>
      </div>
    </div>
  );
}
