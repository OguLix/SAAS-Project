'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ErrorState, LoadingState } from '@/components/feedback/states';
import type { PlanLimits } from '@/lib/plans';

type WorkspaceData = {
  tenant: { id: string; name: string; slug: string; plan: 'STARTER' | 'PRO' };
  outlet: {
    id: string;
    name: string;
    address: string;
    phone: string;
    receiptFooter: string;
    taxPercent: number;
    qrisLabel: string;
  };
  planLimits: PlanLimits;
  usage: { products: number; staff: number };
  staff: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    isActive: boolean;
    createdAt: string;
  }>;
};

export default function SettingsPage() {
  const [data, setData] = useState<WorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Outlet form fields
  const [outletName, setOutletName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [receiptFooter, setReceiptFooter] = useState('');
  const [taxPercent, setTaxPercent] = useState('0');
  const [qrisLabel, setQrisLabel] = useState('');
  const [savingOutlet, setSavingOutlet] = useState(false);

  // Add staff form
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffRole, setStaffRole] = useState<'CASHIER' | 'KITCHEN'>('CASHIER');
  const [savingStaff, setSavingStaff] = useState(false);
  const [switchingPlan, setSwitchingPlan] = useState(false);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/workspace');
      if (!response.ok) throw new Error('Gagal memuat pengaturan outlet.');
      const payload = (await response.json()) as { data: WorkspaceData };
      setData(payload.data);
      setOutletName(payload.data.outlet.name);
      setAddress(payload.data.outlet.address);
      setPhone(payload.data.outlet.phone);
      setReceiptFooter(payload.data.outlet.receiptFooter);
      setTaxPercent(String(payload.data.outlet.taxPercent));
      setQrisLabel(payload.data.outlet.qrisLabel);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Gagal memuat pengaturan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  async function handleSaveOutlet(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    setSavingOutlet(true);
    try {
      const response = await fetch('/api/workspace', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: outletName,
          address,
          phone,
          receiptFooter,
          taxPercent: Number(taxPercent) || 0,
          qrisLabel,
        }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setFeedback(payload?.error ?? 'Hanya akun Pemilik yang dapat mengubah profil outlet.');
        return;
      }
      setFeedback('Pengaturan outlet dan struk berhasil disimpan.');
      await loadWorkspace();
    } finally {
      setSavingOutlet(false);
    }
  }

  async function handleSwitchPlan(nextPlan: 'STARTER' | 'PRO') {
    setFeedback(null);
    setSwitchingPlan(true);
    try {
      const response = await fetch('/api/workspace', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: nextPlan }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setFeedback(payload?.error ?? 'Gagal mengubah paket langganan.');
        return;
      }
      setFeedback(`Paket ruang kerja diubah ke ${nextPlan}.`);
      await loadWorkspace();
    } finally {
      setSwitchingPlan(false);
    }
  }

  async function handleCreateStaff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    setSavingStaff(true);
    try {
      const response = await fetch('/api/workspace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: staffName,
          email: staffEmail,
          password: staffPassword,
          role: staffRole,
        }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setFeedback(payload?.error ?? 'Gagal menambahkan pegawai.');
        return;
      }
      setStaffName('');
      setStaffEmail('');
      setStaffPassword('');
      setFeedback('Akun pegawai baru berhasil ditambahkan.');
      await loadWorkspace();
    } finally {
      setSavingStaff(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      <header>
        <h1 className="text-xl font-bold text-[var(--ink)] sm:text-2xl">
          Pengaturan Outlet & Paket SaaS
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Kelola identitas struk, pajak, akun kasir/dapur, serta simulasi kuota paket langganan.
        </p>
      </header>

      {feedback ? (
        <div
          role="status"
          className="rounded-[8px] border border-[var(--brand)] bg-[var(--brand-soft)] px-4 py-3 text-sm font-semibold text-[var(--ink)]"
        >
          {feedback}
        </div>
      ) : null}

      {loading ? <LoadingState label="Memuat pengaturan ruang kerja..." /> : null}
      {!loading && error ? (
        <ErrorState title="Gagal memuat pengaturan" message={error} onRetry={loadWorkspace} />
      ) : null}

      {!loading && !error && data ? (
        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          {/* Outlet Profile & Receipt Form */}
          <form
            onSubmit={handleSaveOutlet}
            className="space-y-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5"
          >
            <h2 className="text-base font-bold text-[var(--ink)]">Profil Outlet & Struk</h2>
            <div>
              <label htmlFor="set-name" className="block text-sm font-semibold text-[var(--ink)]">
                Nama Outlet
              </label>
              <input
                id="set-name"
                required
                value={outletName}
                onChange={(event) => setOutletName(event.target.value)}
                className="mt-1 min-h-[48px] w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-sm text-[var(--ink)]"
              />
            </div>
            <div>
              <label htmlFor="set-address" className="block text-sm font-semibold text-[var(--ink)]">
                Alamat (tampil pada kepala struk)
              </label>
              <input
                id="set-address"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                className="mt-1 min-h-[48px] w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-sm text-[var(--ink)]"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="set-phone" className="block text-sm font-semibold text-[var(--ink)]">
                  Telepon
                </label>
                <input
                  id="set-phone"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  className="mt-1 min-h-[48px] w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-sm text-[var(--ink)]"
                />
              </div>
              <div>
                <label htmlFor="set-tax" className="block text-sm font-semibold text-[var(--ink)]">
                  Pajak / PB1 (%)
                </label>
                <input
                  id="set-tax"
                  type="number"
                  min={0}
                  max={25}
                  step={0.5}
                  value={taxPercent}
                  onChange={(event) => setTaxPercent(event.target.value)}
                  className="font-money mt-1 min-h-[48px] w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-sm text-[var(--ink)]"
                />
              </div>
            </div>
            <div>
              <label htmlFor="set-qris" className="block text-sm font-semibold text-[var(--ink)]">
                Label QRIS Outlet
              </label>
              <input
                id="set-qris"
                value={qrisLabel}
                onChange={(event) => setQrisLabel(event.target.value)}
                placeholder="Contoh: QRIS Kedai Kopi Anda"
                className="mt-1 min-h-[48px] w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-sm text-[var(--ink)]"
              />
            </div>
            <div>
              <label htmlFor="set-footer" className="block text-sm font-semibold text-[var(--ink)]">
                Catatan Bawah Struk
              </label>
              <input
                id="set-footer"
                value={receiptFooter}
                onChange={(event) => setReceiptFooter(event.target.value)}
                className="mt-1 min-h-[48px] w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-sm text-[var(--ink)]"
              />
            </div>
            <button
              type="submit"
              disabled={savingOutlet}
              className="min-h-[48px] rounded-[8px] bg-[var(--brand)] px-5 text-sm font-semibold text-[var(--brand-ink)]"
            >
              {savingOutlet ? 'Menyimpan...' : 'Simpan Pengaturan Outlet'}
            </button>
          </form>

          {/* Right column: SaaS Plan Quota + Staff */}
          <div className="space-y-6">
            <section className="rounded-[12px] border-2 border-[var(--brand)] bg-[var(--surface)] p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[var(--ink)]">Paket Ruang Kerja SaaS</h2>
                <span className="rounded-[6px] bg-[var(--brand)] px-2.5 py-1 text-xs font-bold text-[var(--brand-ink)]">
                  {data.tenant.plan}
                </span>
              </div>
              <p className="mt-1 text-xs text-[var(--muted)]">{data.planLimits.summary}</p>

              <dl className="mt-4 space-y-2 border-y border-[var(--border)] py-3 text-sm">
                <div className="flex justify-between">
                  <dt className="text-[var(--muted)]">Pemakaian Menu</dt>
                  <dd className="font-money font-bold text-[var(--ink)]">
                    {data.usage.products} /{' '}
                    {data.planLimits.maxProducts === null ? 'Tanpa batas' : data.planLimits.maxProducts}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--muted)]">Akun Pegawai Aktif</dt>
                  <dd className="font-money font-bold text-[var(--ink)]">
                    {data.usage.staff} / {data.planLimits.maxStaff}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--muted)]">Layar Dapur (KDS)</dt>
                  <dd className="font-semibold text-[var(--ink)]">
                    {data.planLimits.kdsEnabled ? 'Aktif' : 'Terkunci di Starter'}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 flex flex-wrap gap-2">
                {data.tenant.plan === 'STARTER' ? (
                  <button
                    type="button"
                    disabled={switchingPlan}
                    onClick={() => void handleSwitchPlan('PRO')}
                    className="min-h-[48px] flex-1 rounded-[8px] bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
                  >
                    {switchingPlan ? 'Memperbarui...' : 'Aktifkan Simulasi Pro'}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={switchingPlan}
                    onClick={() => void handleSwitchPlan('STARTER')}
                    className="min-h-[48px] flex-1 rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg)] px-4 text-sm font-semibold text-[var(--ink)]"
                  >
                    {switchingPlan ? 'Memperbarui...' : 'Kembali ke Starter'}
                  </button>
                )}
              </div>
            </section>

            <section className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5">
              <h2 className="text-base font-bold text-[var(--ink)]">Pegawai Outlet</h2>
              <ul className="mt-3 divide-y divide-[var(--border)] text-sm">
                {data.staff.map((member) => (
                  <li key={member.id} className="flex items-center justify-between gap-2 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[var(--ink)]">{member.name}</p>
                      <p className="truncate text-xs text-[var(--muted)]">{member.email}</p>
                    </div>
                    <span className="rounded-[6px] bg-[var(--surface-muted)] px-2 py-0.5 text-xs font-bold text-[var(--ink)]">
                      {member.role}
                    </span>
                  </li>
                ))}
              </ul>

              <form onSubmit={handleCreateStaff} className="mt-4 space-y-3 border-t border-[var(--border)] pt-4">
                <p className="text-xs font-bold text-[var(--muted)]">Tambah akun kasir atau dapur</p>
                <div>
                  <label htmlFor="staff-name" className="block text-xs font-semibold text-[var(--ink)]">
                    Nama pegawai
                  </label>
                  <input
                    id="staff-name"
                    required
                    value={staffName}
                    onChange={(event) => setStaffName(event.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-sm text-[var(--ink)]"
                  />
                </div>
                <div>
                  <label htmlFor="staff-email" className="block text-xs font-semibold text-[var(--ink)]">
                    Email
                  </label>
                  <input
                    id="staff-email"
                    type="email"
                    required
                    value={staffEmail}
                    onChange={(event) => setStaffEmail(event.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-sm text-[var(--ink)]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="staff-pass" className="block text-xs font-semibold text-[var(--ink)]">
                      Kata sandi
                    </label>
                    <input
                      id="staff-pass"
                      type="password"
                      required
                      minLength={6}
                      value={staffPassword}
                      onChange={(event) => setStaffPassword(event.target.value)}
                      className="mt-1 min-h-[44px] w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-sm text-[var(--ink)]"
                    />
                  </div>
                  <div>
                    <label htmlFor="staff-role" className="block text-xs font-semibold text-[var(--ink)]">
                      Peran
                    </label>
                    <select
                      id="staff-role"
                      value={staffRole}
                      onChange={(event) => setStaffRole(event.target.value as 'CASHIER' | 'KITCHEN')}
                      className="mt-1 min-h-[44px] w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-sm text-[var(--ink)]"
                    >
                      <option value="CASHIER">CASHIER</option>
                      <option value="KITCHEN">KITCHEN</option>
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={savingStaff}
                  className="min-h-[48px] w-full rounded-[8px] bg-[var(--brand)] px-4 text-sm font-semibold text-[var(--brand-ink)]"
                >
                  {savingStaff ? 'Menambahkan...' : 'Tambah Pegawai'}
                </button>
              </form>
            </section>
          </div>
        </div>
      ) : null}
    </div>
  );
}
