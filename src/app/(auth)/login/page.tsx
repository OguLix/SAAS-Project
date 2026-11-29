'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState, type FormEvent } from 'react';
import { ThemeToggle } from '@/components/layout/theme-toggle';

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefillDemo = searchParams.get('demo') === '1';

  const [email, setEmail] = useState(prefillDemo ? 'demo@sajikas.local' : '');
  const [password, setPassword] = useState(prefillDemo ? 'sajikas123' : '');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submitCredentials(targetEmail: string, targetPassword: string) {
    setError(null);
    setPending(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail, password: targetPassword }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(payload?.error ?? 'Gagal masuk. Periksa email dan kata sandi Anda.');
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await submitCredentials(email, password);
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
          <h1 className="text-2xl font-bold text-[var(--ink)]">Masuk ke SajiKas</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Gunakan akun pemilik, kasir, atau dapur outlet Anda.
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
              <label htmlFor="login-email" className="text-sm font-semibold text-[var(--ink)]">
                Email
              </label>
              <input
                id="login-email"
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
              <label htmlFor="login-password" className="text-sm font-semibold text-[var(--ink)]">
                Kata sandi
              </label>
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="min-h-[48px] rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 text-sm text-[var(--ink)]"
              />
            </div>

            <button
              type="submit"
              disabled={pending}
              className="mt-1 min-h-[48px] rounded-[8px] bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              {pending ? 'Memeriksa akun...' : 'Masuk ke Kasir'}
            </button>
          </form>

          <div className="mt-5 border-t border-[var(--border)] pt-4">
            <p className="text-xs font-semibold text-[var(--muted)]">
              Ingin langsung mencoba? Akun demo berisi data kedai contoh (paket Pro):
            </p>
            <button
              type="button"
              disabled={pending}
              onClick={() => void submitCredentials('demo@sajikas.local', 'sajikas123')}
              className="mt-2 min-h-[48px] w-full rounded-[8px] border border-[var(--brand)] bg-[var(--brand-soft)] px-4 text-sm font-semibold text-[var(--ink)] hover:opacity-90 disabled:opacity-60"
            >
              Masuk Akun Demo (Kedai Kopi Contoh)
            </button>
          </div>

          <p className="mt-5 text-center text-sm text-[var(--muted)]">
            Belum punya ruang kerja outlet?{' '}
            <Link href="/register" className="font-semibold text-[var(--ink)] underline">
              Daftar outlet gratis
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] bg-[var(--bg)]" />}>
      <LoginFormContent />
    </Suspense>
  );
}
