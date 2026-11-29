'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ThemeToggle } from '@/components/layout/theme-toggle';

export default function RegisterPage() {
  const router = useRouter();
  const [businessName, setBusinessName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [seedStarterMenu, setSeedStarterMenu] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName,
          ownerName,
          email,
          password,
          seedStarterMenu,
        }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(payload?.error ?? 'Pendaftaran gagal. Periksa kembali isian Anda.');
        return;
      }
      router.replace('/pos');
      router.refresh();
    } catch {
      setError('Tidak dapat terhubung ke server SajiKas.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--bg)]">
      <header className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3 sm:px-6">
        <Link href="/" className="text-lg font-bold text-[var(--ink)]">
          SajiKas
        </Link>
        <ThemeToggle compact />
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
        <div className="rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface)] p-6">
          <h1 className="text-2xl font-bold text-[var(--ink)]">Daftar Outlet Baru</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Buat ruang kerja kasir terpisah untuk usaha kuliner Anda (paket Starter gratis).
          </p>

          {error ? (
            <div
              role="alert"
              className="mt-4 rounded-[8px] border border-[var(--status-danger)] bg-[var(--status-danger-bg)] px-3.5 py-2.5 text-sm font-medium text-[var(--status-danger)]"
            >
              {error}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="reg-business" className="text-sm font-semibold text-[var(--ink)]">
                Nama usaha / outlet
              </label>
              <input
                id="reg-business"
                required
                minLength={2}
                maxLength={80}
                value={businessName}
                onChange={(event) => setBusinessName(event.target.value)}
                placeholder="Nama kedai atau warung Anda"
                className="min-h-[48px] rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 text-sm text-[var(--ink)]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="reg-owner" className="text-sm font-semibold text-[var(--ink)]">
                Nama pemilik
              </label>
              <input
                id="reg-owner"
                required
                minLength={2}
                maxLength={80}
                value={ownerName}
                onChange={(event) => setOwnerName(event.target.value)}
                placeholder="Nama lengkap Anda"
                className="min-h-[48px] rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 text-sm text-[var(--ink)]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="reg-email" className="text-sm font-semibold text-[var(--ink)]">
                Email masuk
              </label>
              <input
                id="reg-email"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="email@outletanda.com"
                className="min-h-[48px] rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 text-sm text-[var(--ink)]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="reg-password" className="text-sm font-semibold text-[var(--ink)]">
                Kata sandi (minimal 6 karakter)
              </label>
              <input
                id="reg-password"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="min-h-[48px] rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 text-sm text-[var(--ink)]"
              />
            </div>

            <label
              htmlFor="reg-starter"
              className="flex min-h-[44px] items-start gap-2.5 rounded-[8px] bg-[var(--surface-muted)] px-3 py-2.5 text-xs text-[var(--ink)]"
            >
              <input
                id="reg-starter"
                type="checkbox"
                checked={seedStarterMenu}
                onChange={(event) => setSeedStarterMenu(event.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[var(--brand)]"
              />
              <span>Tambahkan 2 menu contoh awal agar kasir bisa langsung dicoba</span>
            </label>

            <button
              type="submit"
              disabled={pending}
              className="mt-1 min-h-[48px] rounded-[8px] bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              {pending ? 'Membuat ruang kerja...' : 'Buat Ruang Kerja Outlet'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-[var(--muted)]">
            Sudah punya akun?{' '}
            <Link href="/login" className="font-semibold text-[var(--ink)] underline">
              Masuk di sini
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
