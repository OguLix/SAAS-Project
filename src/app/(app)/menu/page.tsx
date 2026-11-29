'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/states';
import { formatRupiah, type VariantGroup } from '@/lib/format';

type CategoryItem = { id: string; name: string };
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

export default function MenuPage() {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Add category form
  const [newCategoryName, setNewCategoryName] = useState('');
  const [catPending, setCatPending] = useState(false);

  // Add product modal
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [basePrice, setBasePrice] = useState('20000');
  const [description, setDescription] = useState('');
  const [includeDrinkVariants, setIncludeDrinkVariants] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formPending, setFormPending] = useState(false);

  const loadMenu = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/menu/products');
      if (!response.ok) throw new Error('Gagal memuat daftar menu.');
      const payload = (await response.json()) as {
        data: { categories: CategoryItem[]; products: ProductItem[] };
      };
      setCategories(payload.data.categories);
      setProducts(payload.data.products);
      if (payload.data.categories[0] && !categoryId) {
        setCategoryId(payload.data.categories[0].id);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Gagal memuat menu.');
    } finally {
      setLoading(false);
    }
  }, [categoryId]);

  useEffect(() => {
    void loadMenu();
  }, [loadMenu]);

  useEffect(() => {
    if (!formOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setFormOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [formOpen]);

  async function handleAddCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newCategoryName.trim()) return;
    setCatPending(true);
    setNotice(null);
    try {
      const response = await fetch('/api/menu/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newCategoryName.trim() }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setNotice(payload?.error ?? 'Gagal menambahkan kategori.');
        return;
      }
      setNewCategoryName('');
      await loadMenu();
    } finally {
      setCatPending(false);
    }
  }

  async function handleCreateProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFormPending(true);
    try {
      const variants: VariantGroup[] = includeDrinkVariants
        ? [
            {
              group: 'Ukuran',
              required: true,
              options: [
                { name: 'Reguler', priceDelta: 0 },
                { name: 'Besar', priceDelta: 5000 },
              ],
            },
          ]
        : [];
      const response = await fetch('/api/menu/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          categoryId,
          name,
          description,
          basePrice: Number(basePrice) || 0,
          isAvailable: true,
          variants,
        }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setFormError(payload?.error ?? 'Gagal menyimpan menu baru.');
        return;
      }
      setName('');
      setDescription('');
      setBasePrice('20000');
      setIncludeDrinkVariants(false);
      setFormOpen(false);
      await loadMenu();
    } finally {
      setFormPending(false);
    }
  }

  async function handleToggleAvailability(product: ProductItem) {
    setNotice(null);
    const response = await fetch(`/api/menu/products/${encodeURIComponent(product.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isAvailable: !product.isAvailable }),
    });
    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      setNotice(payload?.error ?? 'Gagal mengubah status stok.');
      return;
    }
    await loadMenu();
  }

  async function handleDeleteProduct(product: ProductItem) {
    if (!window.confirm(`Hapus menu "${product.name}" dari katalog?`)) return;
    setNotice(null);
    const response = await fetch(`/api/menu/products/${encodeURIComponent(product.id)}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      setNotice(payload?.error ?? 'Hanya akun Pemilik yang dapat menghapus menu.');
      return;
    }
    await loadMenu();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[var(--ink)] sm:text-2xl">Kelola Menu & Stok</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Ubah ketersediaan stok harian satu ketukan atau tambahkan menu dan kategori baru.
          </p>
        </div>
        <button
          type="button"
          disabled={categories.length === 0}
          onClick={() => {
            if (!categoryId && categories[0]) setCategoryId(categories[0].id);
            setFormOpen(true);
          }}
          className="min-h-[48px] rounded-[8px] bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
        >
          Tambah Menu Baru
        </button>
      </header>

      {notice ? (
        <div
          role="alert"
          className="rounded-[8px] border border-[var(--status-danger)] bg-[var(--status-danger-bg)] px-4 py-3 text-sm font-medium text-[var(--status-danger)]"
        >
          {notice}
        </div>
      ) : null}

      {/* Quick category creation strip */}
      <form
        onSubmit={handleAddCategory}
        className="flex flex-wrap items-end gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4"
      >
        <div className="min-w-[200px] flex-1">
          <label htmlFor="new-cat" className="block text-xs font-semibold text-[var(--muted)]">
            Tambah kategori baru (Pemilik)
          </label>
          <input
            id="new-cat"
            value={newCategoryName}
            onChange={(event) => setNewCategoryName(event.target.value)}
            placeholder="Contoh: Kopi, Makanan Berat, Camilan"
            maxLength={40}
            className="mt-1 min-h-[44px] w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-sm text-[var(--ink)]"
          />
        </div>
        <button
          type="submit"
          disabled={catPending}
          className="min-h-[44px] rounded-[8px] bg-[var(--brand)] px-4 text-sm font-semibold text-[var(--brand-ink)]"
        >
          {catPending ? 'Menyimpan...' : 'Simpan Kategori'}
        </button>
      </form>

      {loading ? <LoadingState label="Memuat daftar produk..." /> : null}
      {!loading && error ? (
        <ErrorState title="Gagal memuat menu" message={error} onRetry={loadMenu} />
      ) : null}
      {!loading && !error && products.length === 0 ? (
        <EmptyState
          title="Belum ada produk di katalog"
          description="Buat minimal satu kategori di atas, lalu tekan Tambah Menu Baru."
        />
      ) : null}

      {!loading && !error && products.length > 0 ? (
        <div className="overflow-x-auto rounded-[12px] border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)] text-xs font-bold text-[var(--muted)]">
                <th className="px-4 py-3">Nama Menu</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3">Harga Dasar</th>
                <th className="px-4 py-3">Varian</th>
                <th className="px-4 py-3">Stok</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {products.map((product) => (
                <tr key={product.id} className="hover:bg-[var(--bg)]">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[var(--ink)]">{product.name}</p>
                    {product.description ? (
                      <p className="text-xs text-[var(--muted)]">{product.description}</p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-[var(--muted)]">{product.categoryName}</td>
                  <td className="font-money px-4 py-3 font-semibold text-[var(--ink)]">
                    {formatRupiah(product.basePrice)}
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--muted)]">
                    {product.variants.length > 0
                      ? product.variants.map((v) => v.group).join(', ')
                      : 'Tanpa varian'}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-[6px] px-2 py-0.5 text-xs font-bold ${
                        product.isAvailable
                          ? 'bg-[var(--status-ok-bg)] text-[var(--status-ok)]'
                          : 'bg-[var(--status-danger-bg)] text-[var(--status-danger)]'
                      }`}
                    >
                      {product.isAvailable ? 'Tersedia' : 'Habis'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleToggleAvailability(product)}
                        className="min-h-[44px] rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-muted)]"
                      >
                        {product.isAvailable ? 'Tandai Habis' : 'Aktifkan Stok'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteProduct(product)}
                        className="min-h-[44px] rounded-[8px] border border-[var(--status-danger)] px-3 text-xs font-semibold text-[var(--status-danger)] hover:bg-[var(--status-danger-bg)]"
                      >
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {formOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-product-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setFormOpen(false);
          }}
        >
          <form
            onSubmit={handleCreateProduct}
            className="w-full max-w-md rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface)] p-5 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h2 id="add-product-title" className="text-base font-bold text-[var(--ink)]">
                Tambah Menu Baru
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="min-h-[44px] rounded-[8px] border border-[var(--border)] px-3 text-xs font-semibold text-[var(--ink)]"
              >
                Tutup
              </button>
            </div>

            {formError ? (
              <p
                role="alert"
                className="mt-3 rounded-[8px] bg-[var(--status-danger-bg)] px-3 py-2 text-xs font-semibold text-[var(--status-danger)]"
              >
                {formError}
              </p>
            ) : null}

            <div className="mt-4 space-y-3.5">
              <div>
                <label htmlFor="prod-cat" className="block text-sm font-semibold text-[var(--ink)]">
                  Kategori
                </label>
                <select
                  id="prod-cat"
                  required
                  value={categoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                  className="mt-1 min-h-[48px] w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-sm text-[var(--ink)]"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="prod-name" className="block text-sm font-semibold text-[var(--ink)]">
                  Nama menu
                </label>
                <input
                  id="prod-name"
                  required
                  minLength={2}
                  maxLength={80}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Contoh: Es Teh Tarik"
                  className="mt-1 min-h-[48px] w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-sm text-[var(--ink)]"
                />
              </div>
              <div>
                <label htmlFor="prod-price" className="block text-sm font-semibold text-[var(--ink)]">
                  Harga dasar (Rp)
                </label>
                <input
                  id="prod-price"
                  type="number"
                  min={500}
                  step={500}
                  required
                  value={basePrice}
                  onChange={(event) => setBasePrice(event.target.value)}
                  className="font-money mt-1 min-h-[48px] w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-sm text-[var(--ink)]"
                />
              </div>
              <div>
                <label htmlFor="prod-desc" className="block text-sm font-semibold text-[var(--ink)]">
                  Deskripsi singkat (opsional)
                </label>
                <input
                  id="prod-desc"
                  maxLength={180}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  className="mt-1 min-h-[48px] w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-sm text-[var(--ink)]"
                />
              </div>
              <label
                htmlFor="prod-var"
                className="flex min-h-[44px] items-center gap-2.5 rounded-[8px] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--ink)]"
              >
                <input
                  id="prod-var"
                  type="checkbox"
                  checked={includeDrinkVariants}
                  onChange={(event) => setIncludeDrinkVariants(event.target.checked)}
                  className="h-4 w-4 accent-[var(--brand)]"
                />
                <span>Sertakan pilihan ukuran Reguler / Besar (+Rp 5.000)</span>
              </label>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="min-h-[48px] rounded-[8px] border border-[var(--border)] px-4 text-sm font-semibold text-[var(--ink)]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={formPending}
                className="min-h-[48px] rounded-[8px] bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)]"
              >
                {formPending ? 'Menyimpan...' : 'Simpan Menu'}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
