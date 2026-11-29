'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/states';
import {
  ReceiptModal,
  type ReceiptOrder,
  type ReceiptOutletInfo,
} from '@/components/pos/receipt-modal';
import {
  formatRupiah,
  type SelectedVariantOption,
  type VariantGroup,
} from '@/lib/format';

type CategoryItem = {
  id: string;
  name: string;
};

type ProductItem = {
  id: string;
  categoryId: string;
  categoryName: string;
  name: string;
  description: string;
  basePrice: number;
  isAvailable: boolean;
  variants: VariantGroup[];
};

type CartItem = {
  lineKey: string;
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  selectedOptions: SelectedVariantOption[];
  notes: string;
};

type ActiveShift = {
  id: string;
  openedByName: string;
  openingCash: number;
  expectedCash: number;
  orderCount: number;
};

type PosWorkspaceProps = {
  outlet: ReceiptOutletInfo & { taxPercent: number; qrisLabel: string };
};

export function PosWorkspace({ outlet }: PosWorkspaceProps) {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [activeShift, setActiveShift] = useState<ActiveShift | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  const [cart, setCart] = useState<CartItem[]>([]);
  const [orderType, setOrderType] = useState<'DINE_IN' | 'TAKEAWAY' | 'DELIVERY'>('DINE_IN');
  const [tableLabel, setTableLabel] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [discountInput, setDiscountInput] = useState('0');
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  // Variant picker modal state
  const [variantProduct, setVariantProduct] = useState<ProductItem | null>(null);
  const [draftSelections, setDraftSelections] = useState<Record<string, SelectedVariantOption[]>>({});
  const [draftNotes, setDraftNotes] = useState('');

  // Open shift modal state
  const [shiftModalOpen, setShiftModalOpen] = useState(false);
  const [openingCashInput, setOpeningCashInput] = useState('200000');
  const [shiftPending, setShiftPending] = useState(false);
  const [shiftError, setShiftError] = useState<string | null>(null);

  // Payment modal state
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'QRIS' | 'TRANSFER'>('CASH');
  const [paidCashInput, setPaidCashInput] = useState('');
  const [payPending, setPayPending] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  // Completed receipt
  const [completedReceipt, setCompletedReceipt] = useState<ReceiptOrder | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [menuRes, shiftRes] = await Promise.all([
        fetch('/api/menu/products'),
        fetch('/api/shifts'),
      ]);
      if (!menuRes.ok) {
        throw new Error('Gagal memuat katalog menu.');
      }
      const menuPayload = (await menuRes.json()) as {
        data: { categories: CategoryItem[]; products: ProductItem[] };
      };
      setCategories(menuPayload.data.categories);
      setProducts(menuPayload.data.products);

      if (shiftRes.ok) {
        const shiftPayload = (await shiftRes.json()) as {
          data: { activeShift: ActiveShift | null };
        };
        setActiveShift(shiftPayload.data.activeShift);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Gagal memuat data kasir.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        if (variantProduct) setVariantProduct(null);
        else if (paymentOpen) setPaymentOpen(false);
        else if (shiftModalOpen) setShiftModalOpen(false);
        else if (mobileCartOpen) setMobileCartOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [variantProduct, paymentOpen, shiftModalOpen, mobileCartOpen]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((product) => {
      if (selectedCategory !== 'ALL' && product.categoryId !== selectedCategory) {
        return false;
      }
      if (q && !product.name.toLowerCase().includes(q) && !product.categoryName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [products, selectedCategory, search]);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cart],
  );
  const discountAmount = Math.min(Math.max(0, Number(discountInput) || 0), subtotal);
  const taxableBase = Math.max(0, subtotal - discountAmount);
  const taxAmount = Math.round((taxableBase * outlet.taxPercent) / 100);
  const grandTotal = taxableBase + taxAmount;
  const totalItemCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);

  function addItemToCart(
    product: ProductItem,
    selectedOptions: SelectedVariantOption[],
    notes: string,
  ) {
    const delta = selectedOptions.reduce((sum, opt) => sum + opt.priceDelta, 0);
    const unitPrice = product.basePrice + delta;
    const optionKey = selectedOptions
      .map((opt) => `${opt.group}:${opt.name}`)
      .sort()
      .join('|');
    const lineKey = `${product.id}__${optionKey}__${notes.trim()}`;

    setCart((current) => {
      const existing = current.find((entry) => entry.lineKey === lineKey);
      if (existing) {
        return current.map((entry) =>
          entry.lineKey === lineKey ? { ...entry, quantity: entry.quantity + 1 } : entry,
        );
      }
      return [
        ...current,
        {
          lineKey,
          productId: product.id,
          productName: product.name,
          unitPrice,
          quantity: 1,
          selectedOptions,
          notes: notes.trim(),
        },
      ];
    });
  }

  function handleSelectProduct(product: ProductItem) {
    if (!product.isAvailable) {
      return;
    }
    if (product.variants.length === 0) {
      addItemToCart(product, [], '');
      return;
    }

    const initial: Record<string, SelectedVariantOption[]> = {};
    for (const group of product.variants) {
      if (group.required && group.options[0]) {
        initial[group.group] = [
          {
            group: group.group,
            name: group.options[0].name,
            priceDelta: group.options[0].priceDelta,
          },
        ];
      } else {
        initial[group.group] = [];
      }
    }
    setDraftSelections(initial);
    setDraftNotes('');
    setVariantProduct(product);
  }

  function toggleVariantOption(group: VariantGroup, option: { name: string; priceDelta: number }) {
    setDraftSelections((current) => {
      const picked: SelectedVariantOption = {
        group: group.group,
        name: option.name,
        priceDelta: option.priceDelta,
      };
      if (group.required) {
        return { ...current, [group.group]: [picked] };
      }
      const list = current[group.group] ?? [];
      const exists = list.some((entry) => entry.name === option.name);
      return {
        ...current,
        [group.group]: exists
          ? list.filter((entry) => entry.name !== option.name)
          : [...list, picked],
      };
    });
  }

  function confirmVariantSelection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!variantProduct) return;
    const flattened = Object.values(draftSelections).flat();
    addItemToCart(variantProduct, flattened, draftNotes);
    setVariantProduct(null);
  }

  function updateQuantity(lineKey: string, delta: number) {
    setCart((current) =>
      current
        .map((item) =>
          item.lineKey === lineKey ? { ...item, quantity: item.quantity + delta } : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }

  async function handleOpenShift(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setShiftError(null);
    setShiftPending(true);
    try {
      const response = await fetch('/api/shifts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ openingCash: Math.max(0, Number(openingCashInput) || 0) }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setShiftError(payload?.error ?? 'Gagal membuka shift kasir.');
        return;
      }
      setShiftModalOpen(false);
      await loadData();
    } catch {
      setShiftError('Koneksi gagal saat membuka shift.');
    } finally {
      setShiftPending(false);
    }
  }

  function openPaymentDialog() {
    if (cart.length === 0) return;
    setPayError(null);
    setPaymentMethod('CASH');
    setPaidCashInput(String(grandTotal));
    setPaymentOpen(true);
  }

  async function handleConfirmPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPayError(null);
    const paidAmount = paymentMethod === 'CASH' ? Number(paidCashInput) || 0 : grandTotal;
    if (paymentMethod === 'CASH' && paidAmount < grandTotal) {
      setPayError('Uang tunai yang diterima kurang dari total tagihan.');
      return;
    }

    setPayPending(true);
    try {
      const response = await fetch('/api/pos/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderType,
          tableLabel: orderType === 'DINE_IN' ? tableLabel : '',
          customerName,
          paymentMethod,
          discountAmount,
          paidAmount,
          items: cart.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            notes: item.notes,
            selectedOptions: item.selectedOptions,
          })),
        }),
      });

      const payload = (await response.json().catch(() => null)) as
        | { data?: ReceiptOrder; error?: string }
        | null;
      if (!response.ok || !payload?.data) {
        setPayError(payload?.error ?? 'Transaksi tidak dapat disimpan.');
        return;
      }

      setCompletedReceipt(payload.data);
      setPaymentOpen(false);
      setMobileCartOpen(false);
      setCart([]);
      setTableLabel('');
      setCustomerName('');
      setDiscountInput('0');
      await loadData();
    } catch {
      setPayError('Koneksi gagal saat menyimpan transaksi.');
    } finally {
      setPayPending(false);
    }
  }

  function renderOrderTicketPanel() {
    return (
      <div className="flex h-full flex-col bg-[var(--surface)]">
        <div className="border-b border-[var(--border)] p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[var(--ink)]">Nota Aktif</h2>
            {cart.length > 0 ? (
              <button
                type="button"
                onClick={() => setCart([])}
                className="min-h-[44px] rounded-[8px] px-2.5 text-xs font-semibold text-[var(--status-danger)] hover:bg-[var(--status-danger-bg)]"
              >
                Kosongkan
              </button>
            ) : null}
          </div>

          {/* Order type segmented buttons */}
          <div role="radiogroup" aria-label="Tipe pesanan" className="mt-3 grid grid-cols-3 gap-1.5">
            {(
              [
                ['DINE_IN', 'Dine-In'],
                ['TAKEAWAY', 'Takeaway'],
                ['DELIVERY', 'Delivery'],
              ] as const
            ).map(([code, label]) => {
              const selected = orderType === code;
              return (
                <button
                  key={code}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setOrderType(code)}
                  className={`min-h-[44px] rounded-[8px] border text-xs font-semibold transition-colors duration-100 ${
                    selected
                      ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--brand-ink)]'
                      : 'border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            {orderType === 'DINE_IN' ? (
              <div>
                <label htmlFor="pos-table" className="block text-xs font-medium text-[var(--muted)]">
                  No. Meja
                </label>
                <input
                  id="pos-table"
                  value={tableLabel}
                  onChange={(event) => setTableLabel(event.target.value)}
                  placeholder="Meja 04"
                  className="mt-1 min-h-[44px] w-full rounded-[8px] border border-[var(--border)] bg-[var(--bg)] px-2.5 text-sm text-[var(--ink)]"
                />
              </div>
            ) : null}
            <div className={orderType === 'DINE_IN' ? '' : 'col-span-2'}>
              <label htmlFor="pos-customer" className="block text-xs font-medium text-[var(--muted)]">
                Nama Pelanggan (opsional)
              </label>
              <input
                id="pos-customer"
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
                placeholder="Nama panggilan"
                className="mt-1 min-h-[44px] w-full rounded-[8px] border border-[var(--border)] bg-[var(--bg)] px-2.5 text-sm text-[var(--ink)]"
              />
            </div>
          </div>
        </div>

        {/* Cart items */}
        <div className="flex-1 overflow-y-auto p-4">
          {cart.length === 0 ? (
            <div className="flex h-full min-h-[160px] flex-col items-center justify-center rounded-[10px] border border-dashed border-[var(--border-strong)] p-5 text-center">
              <p className="text-sm font-semibold text-[var(--ink)]">Nota masih kosong</p>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Ketuk item menu di sebelah kiri untuk mulai mencatat pesanan.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {cart.map((item) => (
                <li
                  key={item.lineKey}
                  className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--ink)]">{item.productName}</p>
                      {item.selectedOptions.length > 0 ? (
                        <p className="mt-0.5 text-xs text-[var(--muted)]">
                          {item.selectedOptions.map((opt) => opt.name).join(', ')}
                        </p>
                      ) : null}
                      {item.notes ? (
                        <p className="mt-0.5 text-xs italic text-[var(--muted)]">
                          Catatan: {item.notes}
                        </p>
                      ) : null}
                    </div>
                    <p className="font-money shrink-0 text-sm font-semibold text-[var(--ink)]">
                      {formatRupiah(item.unitPrice * item.quantity)}
                    </p>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <span className="font-money text-xs text-[var(--muted)]">
                      {formatRupiah(item.unitPrice)} / item
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label={`Kurangi jumlah ${item.productName}`}
                        onClick={() => updateQuantity(item.lineKey, -1)}
                        className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] text-base font-bold text-[var(--ink)] hover:bg-[var(--surface-muted)]"
                      >
                        -
                      </button>
                      <span className="font-money min-w-[28px] text-center text-sm font-bold text-[var(--ink)]">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Tambah jumlah ${item.productName}`}
                        onClick={() => updateQuantity(item.lineKey, 1)}
                        className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] text-base font-bold text-[var(--ink)] hover:bg-[var(--surface-muted)]"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Receipt subtotal rail with ticket-notch identity motif */}
        <div className="ticket-notch bg-[var(--surface)] p-4">
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="pos-discount" className="text-xs font-medium text-[var(--muted)]">
                Diskon Nota (Rp)
              </label>
              <input
                id="pos-discount"
                type="number"
                min={0}
                max={subtotal}
                step={500}
                value={discountInput}
                onChange={(event) => setDiscountInput(event.target.value)}
                className="font-money min-h-[40px] w-28 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] px-2.5 text-right text-sm text-[var(--ink)]"
              />
            </div>

            <div className="flex justify-between text-xs text-[var(--muted)]">
              <span>Subtotal</span>
              <span className="font-money">{formatRupiah(subtotal)}</span>
            </div>
            {outlet.taxPercent > 0 ? (
              <div className="flex justify-between text-xs text-[var(--muted)]">
                <span>Pajak ({outlet.taxPercent}%)</span>
                <span className="font-money">{formatRupiah(taxAmount)}</span>
              </div>
            ) : null}
            <div className="flex justify-between pt-1 text-base font-bold text-[var(--ink)]">
              <span>Total</span>
              <span className="font-money">{formatRupiah(grandTotal)}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={cart.length === 0}
            onClick={openPaymentDialog}
            className="mt-4 min-h-[52px] w-full rounded-[8px] bg-[var(--accent)] px-4 text-base font-bold text-[var(--accent-ink)] transition-colors duration-100 hover:bg-[var(--accent-hover)] active:scale-[0.99] disabled:opacity-45"
          >
            Bayar {cart.length > 0 ? formatRupiah(grandTotal) : ''}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100dvh-56px)] flex-col lg:h-[100dvh] lg:flex-row lg:overflow-hidden">
      {/* Left/Center Catalog Zone (68% on tablet landscape) */}
      <section
        aria-label="Katalog menu kasir"
        className="flex min-w-0 flex-1 flex-col p-4 pb-28 sm:p-5 sm:pb-28 lg:overflow-y-auto lg:pb-6"
      >
        {/* Top operational header & shift bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-[var(--ink)]">Kasir</h1>
            <p className="text-xs text-[var(--muted)]">
              {activeShift
                ? `Shift aktif oleh ${activeShift.openedByName} · ${activeShift.orderCount} transaksi`
                : 'Belum ada shift kasir yang dibuka hari ini'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {!activeShift ? (
              <button
                type="button"
                onClick={() => setShiftModalOpen(true)}
                className="min-h-[44px] rounded-[8px] bg-[var(--brand)] px-3.5 text-xs font-semibold text-[var(--brand-ink)] hover:opacity-95"
              >
                Buka Shift Kasir
              </button>
            ) : (
              <Link
                href="/transactions"
                className="inline-flex min-h-[44px] items-center rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-muted)]"
              >
                Shift Aktif · Tutup di Riwayat
              </Link>
            )}
          </div>
        </div>

        {/* Search + Category filter row */}
        <div className="mt-4 flex flex-col gap-3">
          <div>
            <label htmlFor="pos-search" className="sr-only">
              Cari nama menu
            </label>
            <input
              id="pos-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama kopi, makanan, atau kategori..."
              className="min-h-[48px] w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-sm text-[var(--ink)]"
            />
          </div>

          <div
            role="tablist"
            aria-label="Filter kategori menu"
            className="flex gap-2 overflow-x-auto pb-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'ALL'}
              onClick={() => setSelectedCategory('ALL')}
              className={`min-h-[44px] shrink-0 rounded-[8px] border px-4 text-sm font-semibold transition-colors duration-100 ${
                selectedCategory === 'ALL'
                  ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--brand-ink)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-muted)]'
              }`}
            >
              Semua ({products.length})
            </button>
            {categories.map((category) => (
              <button
                key={category.id}
                type="button"
                role="tab"
                aria-selected={selectedCategory === category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`min-h-[44px] shrink-0 rounded-[8px] border px-4 text-sm font-semibold transition-colors duration-100 ${
                  selectedCategory === category.id
                    ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--brand-ink)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-muted)]'
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>
        </div>

        {/* Menu catalog states */}
        <div className="mt-4 flex-1">
          {loading ? <LoadingState label="Memuat katalog menu outlet..." /> : null}
          {!loading && error ? (
            <ErrorState title="Gagal memuat layar kasir" message={error} onRetry={loadData} />
          ) : null}
          {!loading && !error && products.length === 0 ? (
            <EmptyState
              title="Belum ada menu di outlet ini"
              description="Tambahkan kategori dan produk kuliner pertama Anda di halaman Menu agar bisa langsung dijual di kasir."
              action={
                <Link
                  href="/menu"
                  className="inline-flex min-h-[48px] items-center rounded-[8px] bg-[var(--brand)] px-4 text-sm font-semibold text-[var(--brand-ink)]"
                >
                  Kelola Menu Outlet
                </Link>
              }
            />
          ) : null}
          {!loading && !error && products.length > 0 && filteredProducts.length === 0 ? (
            <EmptyState
              title="Menu tidak ditemukan"
              description="Tidak ada produk yang cocok dengan kata kunci atau kategori yang dipilih."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setSelectedCategory('ALL');
                  }}
                  className="min-h-[44px] rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--ink)]"
                >
                  Tampilkan Semua Menu
                </button>
              }
            />
          ) : null}
          {!loading && !error && filteredProducts.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {filteredProducts.map((product) => {
                const countInCart = cart
                  .filter((item) => item.productId === product.id)
                  .reduce((sum, item) => sum + item.quantity, 0);
                return (
                  <button
                    key={product.id}
                    type="button"
                    disabled={!product.isAvailable}
                    onClick={() => handleSelectProduct(product)}
                    className={`flex min-h-[124px] flex-col justify-between rounded-[10px] border p-3.5 text-left transition-colors duration-100 active:scale-[0.99] ${
                      !product.isAvailable
                        ? 'border-dashed border-[var(--border)] bg-[var(--surface-muted)] opacity-65'
                        : countInCart > 0
                          ? 'border-2 border-[var(--brand)] bg-[var(--surface)]'
                          : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[11px] font-semibold text-[var(--muted)]">
                          {product.categoryName}
                        </span>
                        {countInCart > 0 ? (
                          <span className="font-money rounded-[6px] bg-[var(--accent)] px-1.5 py-0.5 text-xs font-bold text-[var(--accent-ink)]">
                            {countInCart}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-sm font-bold leading-snug text-[var(--ink)]">
                        {product.name}
                      </p>
                      {product.variants.length > 0 ? (
                        <p className="mt-1 text-[11px] text-[var(--muted)]">
                          Ada pilihan varian
                        </p>
                      ) : null}
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border)] pt-2">
                      <span className="font-money text-sm font-bold text-[var(--ink)]">
                        {formatRupiah(product.basePrice)}
                      </span>
                      {!product.isAvailable ? (
                        <span className="rounded-[6px] bg-[var(--status-danger-bg)] px-2 py-0.5 text-[11px] font-bold text-[var(--status-danger)]">
                          Habis
                        </span>
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      </section>

      {/* Right Order Ticket Panel on Tablet Landscape & Desktop */}
      <aside
        aria-label="Nota pesanan aktif"
        className="hidden w-[360px] shrink-0 border-l border-[var(--border)] lg:block xl:w-[400px]"
      >
        {renderOrderTicketPanel()}
      </aside>

      {/* Mobile & Tablet Portrait Sticky Bottom Cart Bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[var(--border-strong)] bg-[var(--surface)] p-3 shadow-lg lg:hidden">
        <button
          type="button"
          onClick={() => setMobileCartOpen(true)}
          className="flex min-h-[52px] w-full items-center justify-between rounded-[8px] bg-[var(--accent)] px-4 text-sm font-bold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
        >
          <span>
            Nota Aktif ({totalItemCount} item)
          </span>
          <span className="font-money text-base">{formatRupiah(grandTotal)}</span>
        </button>
      </div>

      {/* Mobile Cart Sheet */}
      {mobileCartOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Nota pesanan seluler"
          className="fixed inset-0 z-40 flex flex-col justify-end bg-black/50 lg:hidden"
          onClick={(event) => {
            if (event.target === event.currentTarget) setMobileCartOpen(false);
          }}
        >
          <div className="flex h-[88dvh] flex-col overflow-hidden rounded-t-[12px] border-t border-[var(--border-strong)] bg-[var(--surface)] shadow-xl">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
              <span className="text-sm font-bold text-[var(--ink)]">Rincian Nota</span>
              <button
                type="button"
                onClick={() => setMobileCartOpen(false)}
                className="min-h-[44px] rounded-[8px] border border-[var(--border)] px-3 text-xs font-semibold text-[var(--ink)]"
              >
                Kembali ke Menu
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-hidden">{renderOrderTicketPanel()}</div>
          </div>
        </div>
      ) : null}

      {/* Variant & Add-on Picker Modal */}
      {variantProduct ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="variant-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setVariantProduct(null);
          }}
        >
          <form
            onSubmit={confirmVariantSelection}
            className="flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface)] shadow-xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
              <div>
                <h2 id="variant-modal-title" className="text-base font-bold text-[var(--ink)]">
                  {variantProduct.name}
                </h2>
                <p className="font-money mt-0.5 text-xs text-[var(--muted)]">
                  Harga dasar {formatRupiah(variantProduct.basePrice)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVariantProduct(null)}
                className="min-h-[44px] rounded-[8px] border border-[var(--border)] px-3 text-xs font-semibold text-[var(--ink)]"
              >
                Tutup
              </button>
            </div>

            <div className="space-y-5 overflow-y-auto p-5">
              {variantProduct.variants.map((group) => (
                <fieldset key={group.group} className="space-y-2">
                  <legend className="text-sm font-bold text-[var(--ink)]">
                    {group.group}{' '}
                    <span className="text-xs font-normal text-[var(--muted)]">
                      ({group.required ? 'Pilih 1' : 'Opsional'})
                    </span>
                  </legend>
                  <div className="grid grid-cols-2 gap-2">
                    {group.options.map((option) => {
                      const active = (draftSelections[group.group] ?? []).some(
                        (entry) => entry.name === option.name,
                      );
                      return (
                        <button
                          key={option.name}
                          type="button"
                          onClick={() => toggleVariantOption(group, option)}
                          className={`flex min-h-[48px] flex-col justify-center rounded-[8px] border px-3 py-2 text-left text-xs transition-colors duration-100 ${
                            active
                              ? 'border-[var(--brand)] bg-[var(--brand)] font-semibold text-[var(--brand-ink)]'
                              : 'border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] hover:bg-[var(--surface-muted)]'
                          }`}
                        >
                          <span>{option.name}</span>
                          {option.priceDelta > 0 ? (
                            <span className="font-money text-[11px] opacity-90">
                              +{formatRupiah(option.priceDelta)}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              ))}

              <div>
                <label htmlFor="variant-notes" className="block text-sm font-semibold text-[var(--ink)]">
                  Catatan dapur (opsional)
                </label>
                <input
                  id="variant-notes"
                  value={draftNotes}
                  onChange={(event) => setDraftNotes(event.target.value)}
                  placeholder="Contoh: sedikit es, tanpa seledri"
                  maxLength={120}
                  className="mt-1.5 min-h-[48px] w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-sm text-[var(--ink)]"
                />
              </div>
            </div>

            <div className="border-t border-[var(--border)] p-4">
              <button
                type="submit"
                className="min-h-[48px] w-full rounded-[8px] bg-[var(--accent)] px-4 text-sm font-bold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
              >
                Tambahkan ke Nota
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Open Shift Modal */}
      {shiftModalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="open-shift-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setShiftModalOpen(false);
          }}
        >
          <form
            onSubmit={handleOpenShift}
            className="w-full max-w-sm rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface)] p-5 shadow-xl"
          >
            <h2 id="open-shift-title" className="text-base font-bold text-[var(--ink)]">
              Buka Shift Kasir
            </h2>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Catat uang modal awal di laci kasir agar selisih kas dapat dihitung saat tutup shift.
            </p>
            {shiftError ? (
              <p role="alert" className="mt-3 text-xs font-semibold text-[var(--status-danger)]">
                {shiftError}
              </p>
            ) : null}
            <div className="mt-4">
              <label htmlFor="opening-cash" className="block text-sm font-semibold text-[var(--ink)]">
                Modal awal laci (Rp)
              </label>
              <input
                id="opening-cash"
                type="number"
                min={0}
                step={1000}
                required
                value={openingCashInput}
                onChange={(event) => setOpeningCashInput(event.target.value)}
                className="font-money mt-1.5 min-h-[48px] w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-sm text-[var(--ink)]"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShiftModalOpen(false)}
                className="min-h-[44px] rounded-[8px] border border-[var(--border)] px-4 text-sm font-semibold text-[var(--ink)]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={shiftPending}
                className="min-h-[44px] rounded-[8px] bg-[var(--brand)] px-4 text-sm font-semibold text-[var(--brand-ink)]"
              >
                {shiftPending ? 'Menyimpan...' : 'Mulai Shift'}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Payment Modal */}
      {paymentOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="payment-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setPaymentOpen(false);
          }}
        >
          <form
            onSubmit={handleConfirmPayment}
            className="w-full max-w-md rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface)] shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <div>
                <h2 id="payment-modal-title" className="text-base font-bold text-[var(--ink)]">
                  Proses Pembayaran
                </h2>
                <p className="font-money mt-0.5 text-lg font-bold text-[var(--accent)]">
                  {formatRupiah(grandTotal)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPaymentOpen(false)}
                className="min-h-[44px] rounded-[8px] border border-[var(--border)] px-3 text-xs font-semibold text-[var(--ink)]"
              >
                Batal
              </button>
            </div>

            <div className="space-y-4 p-5">
              {payError ? (
                <div
                  role="alert"
                  className="rounded-[8px] border border-[var(--status-danger)] bg-[var(--status-danger-bg)] px-3 py-2 text-xs font-semibold text-[var(--status-danger)]"
                >
                  {payError}
                </div>
              ) : null}

              <div role="radiogroup" aria-label="Metode pembayaran" className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['CASH', 'Tunai'],
                    ['QRIS', 'QRIS'],
                    ['TRANSFER', 'Transfer'],
                  ] as const
                ).map(([method, label]) => (
                  <button
                    key={method}
                    type="button"
                    role="radio"
                    aria-checked={paymentMethod === method}
                    onClick={() => setPaymentMethod(method)}
                    className={`min-h-[48px] rounded-[8px] border text-sm font-semibold ${
                      paymentMethod === method
                        ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--brand-ink)]'
                        : 'border-[var(--border)] bg-[var(--bg)] text-[var(--ink)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {paymentMethod === 'CASH' ? (
                <div className="space-y-3">
                  <div>
                    <label htmlFor="paid-cash" className="block text-sm font-semibold text-[var(--ink)]">
                      Uang diterima (Rp)
                    </label>
                    <input
                      id="paid-cash"
                      type="number"
                      min={grandTotal}
                      required
                      value={paidCashInput}
                      onChange={(event) => setPaidCashInput(event.target.value)}
                      className="font-money mt-1.5 min-h-[48px] w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-base font-bold text-[var(--ink)]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {[
                      { label: 'Uang Pas', value: grandTotal },
                      { label: 'Rp 50.000', value: 50000 },
                      { label: 'Rp 100.000', value: 100000 },
                      { label: 'Rp 200.000', value: 200000 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setPaidCashInput(String(preset.value))}
                        className="font-money min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-muted)] px-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--border-strong)]"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center justify-between rounded-[8px] bg-[var(--surface-muted)] px-3.5 py-2.5 text-sm">
                    <span className="font-medium text-[var(--muted)]">Kembalian</span>
                    <span className="font-money font-bold text-[var(--ink)]">
                      {formatRupiah(Math.max(0, (Number(paidCashInput) || 0) - grandTotal))}
                    </span>
                  </div>
                </div>
              ) : null}

              {paymentMethod === 'QRIS' ? (
                <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-4 text-center">
                  <p className="text-sm font-bold text-[var(--ink)]">
                    {outlet.qrisLabel || `QRIS ${outlet.name}`}
                  </p>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    Minta pelanggan memindai QRIS outlet sejumlah{' '}
                    <span className="font-money font-bold text-[var(--ink)]">
                      {formatRupiah(grandTotal)}
                    </span>
                    , lalu konfirmasi setelah pembayaran masuk.
                  </p>
                </div>
              ) : null}

              {paymentMethod === 'TRANSFER' ? (
                <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-4 text-sm text-[var(--muted)]">
                  Pastikan bukti transfer sebesar{' '}
                  <span className="font-money font-bold text-[var(--ink)]">
                    {formatRupiah(grandTotal)}
                  </span>{' '}
                  sudah diterima sebelum menyelesaikan transaksi.
                </div>
              ) : null}
            </div>

            <div className="border-t border-[var(--border)] p-4">
              <button
                type="submit"
                disabled={payPending}
                className="min-h-[52px] w-full rounded-[8px] bg-[var(--accent)] px-4 text-sm font-bold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
              >
                {payPending ? 'Menyimpan transaksi...' : 'Selesaikan & Tampilkan Struk'}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Thermal Receipt Modal */}
      {completedReceipt ? (
        <ReceiptModal
          order={completedReceipt}
          outlet={outlet}
          onClose={() => setCompletedReceipt(null)}
        />
      ) : null}
    </div>
  );
}
