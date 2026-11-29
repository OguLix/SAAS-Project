import Link from 'next/link';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { getCurrentSession } from '@/lib/auth';

export default async function HomePage() {
  const session = await getCurrentSession();

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--bg)] text-[var(--ink)]">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="text-xl font-bold tracking-tight text-[var(--ink)]">
            SajiKas
          </Link>
          <nav aria-label="Navigasi publik" className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle compact />
            {session ? (
              <Link
                href="/pos"
                className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[var(--brand)] px-4 text-sm font-semibold text-[var(--brand-ink)] hover:opacity-95"
              >
                Buka Layar Kasir
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex min-h-[44px] items-center rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--surface-muted)]"
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
                >
                  Daftar Outlet
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Asymmetric hero tailored to culinary tablet POS */}
        <section className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:py-16 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div className="flex flex-col gap-5">
            <h1 className="text-[clamp(1.85rem,4vw,3rem)] font-bold leading-tight tracking-tight text-[var(--ink)]">
              Kasir satu layar untuk kedai kopi, kafe, dan rumah makan yang serba cepat.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-[var(--muted)]">
              SajiKas menyatukan katalog menu bervarian, catatan dapur, nota pembayaran tunai maupun
              QRIS, dan rekonsiliasi shift kasir dalam satu antarmuka tablet yang rapi. Setiap
              outlet memiliki ruang kerja terisolasi dalam arsitektur SaaS multi-tenant.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/register"
                className="inline-flex min-h-[48px] items-center justify-center rounded-[8px] bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
              >
                Daftar Outlet Gratis
              </Link>
              <Link
                href="/login?demo=1"
                className="inline-flex min-h-[48px] items-center justify-center rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-5 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--surface-muted)]"
              >
                Coba Akun Demo Kasir
              </Link>
            </div>
          </div>

          {/* Concrete visual representation of the single-screen receipt motif */}
          <div className="rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface)] p-5">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <div>
                <p className="text-sm font-bold text-[var(--ink)]">Contoh Alur Nota Kasir</p>
                <p className="text-xs text-[var(--muted)]">Ilustrasi struktur nota pada layar tablet</p>
              </div>
              <span className="rounded-[6px] bg-[var(--brand)] px-2.5 py-1 text-xs font-semibold text-[var(--brand-ink)]">
                Makan di Tempat
              </span>
            </div>

            <ul className="space-y-3 py-4 text-sm">
              <li className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-[var(--ink)]">2x Es Kopi Susu Gula Aren</p>
                  <p className="text-xs text-[var(--muted)]">Dingin, Besar, Oat Milk</p>
                </div>
                <span className="font-money font-semibold text-[var(--ink)]">Rp 68.000</span>
              </li>
              <li className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-[var(--ink)]">1x Nasi Goreng Kampung</p>
                  <p className="text-xs text-[var(--muted)]">Pedas sedang, tanpa acar</p>
                </div>
                <span className="font-money font-semibold text-[var(--ink)]">Rp 28.000</span>
              </li>
            </ul>

            <div className="ticket-notch pt-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[var(--muted)]">Total Tagihan (termasuk pajak)</span>
                <span className="font-money text-lg font-bold text-[var(--ink)]">Rp 105.600</span>
              </div>
              <p className="mt-2 text-xs text-[var(--muted)]">
                Data di atas hanya ilustrasi format nota. Masuk ke akun demo untuk mencoba transaksi
                nyata yang tersimpan ke database.
              </p>
            </div>
          </div>
        </section>

        {/* Operational workflow strip (not a uniform 3-card icon grid) */}
        <section className="border-y border-[var(--border)] bg-[var(--surface)]">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
            <h2 className="text-xl font-bold text-[var(--ink)] sm:text-2xl">
              Dirancang untuk pekerjaan nyata di meja kasir dan dapur
            </h2>
            <div className="mt-6 grid gap-6 md:grid-cols-2">
              <div className="border-t-2 border-[var(--brand)] pt-4">
                <h3 className="text-base font-bold text-[var(--ink)]">
                  Satu layar kasir untuk tablet dan ponsel
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                  Di tablet lanskap, katalog menu dan nota aktif tampil berdampingan sehingga kasir
                  tidak perlu berpindah halaman saat antrean panjang. Di ponsel, keranjang menjadi
                  bilah bawah yang siap dibuka satu ketukan.
                </p>
              </div>
              <div className="border-t-2 border-[var(--border-strong)] pt-4">
                <h3 className="text-base font-bold text-[var(--ink)]">
                  Varian kuliner, layar dapur, dan kontrol shift
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                  Atur pilihan suhu, ukuran, tingkat pedas, atau tambahan topping per menu. Pesanan
                  lunas langsung masuk ke layar dapur (KDS) dan tercatat pada rekonsiliasi shift
                  kasir untuk memeriksa selisih uang laci.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Honest 2-tier SaaS plan comparison matching actual app quotas */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="max-w-xl">
            <h2 className="text-xl font-bold text-[var(--ink)] sm:text-2xl">
              Dua paket ruang kerja SaaS yang langsung aktif di aplikasi
            </h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Setiap outlet yang mendaftar mulai dari paket Starter dan dapat mensimulasikan
              peningkatan ke Pro langsung dari halaman Pengaturan.
            </p>
          </div>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <div className="flex flex-col justify-between rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
              <div>
                <h3 className="text-lg font-bold text-[var(--ink)]">Starter (Gratis)</h3>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Untuk warung atau kedai kopi yang baru merapikan pencatatan kasir.
                </p>
                <ul className="mt-4 space-y-2 text-sm text-[var(--ink)]">
                  <li>Hingga 30 item menu aktif dengan varian</li>
                  <li>Hingga 2 akun pegawai (Pemilik dan Kasir)</li>
                  <li>Pembayaran Tunai, QRIS, Transfer, dan cetak struk 80mm</li>
                  <li>Buka dan tutup shift kasir dengan cek selisih laci</li>
                </ul>
              </div>
              <div className="mt-6">
                <Link
                  href="/register"
                  className="inline-flex min-h-[48px] items-center justify-center rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-5 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--surface-muted)]"
                >
                  Mulai dengan Starter
                </Link>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-[12px] border-2 border-[var(--brand)] bg-[var(--surface)] p-6">
              <div>
                <h3 className="text-lg font-bold text-[var(--ink)]">Pro (Simulasi Upgrade)</h3>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Untuk kafe dan rumah makan ramai yang memisahkan meja kasir dan dapur.
                </p>
                <ul className="mt-4 space-y-2 text-sm text-[var(--ink)]">
                  <li>Jumlah item menu tanpa batas</li>
                  <li>Hingga 15 akun pegawai (Pemilik, Kasir, dan Dapur)</li>
                  <li>Layar Dapur (Kitchen Display System) aktif real-time</li>
                  <li>Ekspor riwayat transaksi ke berkas CSV</li>
                </ul>
              </div>
              <div className="mt-6">
                <Link
                  href="/login?demo=1"
                  className="inline-flex min-h-[48px] items-center justify-center rounded-[8px] bg-[var(--brand)] px-5 text-sm font-semibold text-[var(--brand-ink)] hover:opacity-95"
                >
                  Uji Fitur Pro di Akun Demo
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5 text-xs text-[var(--muted)] sm:px-6">
          <p>SajiKas SaaS POS. Siap dijalankan pada OguLix PaaS.</p>
          <div className="flex items-center gap-4">
            <Link href="/login" className="font-medium text-[var(--ink)] hover:underline">
              Masuk
            </Link>
            <Link href="/register" className="font-medium text-[var(--ink)] hover:underline">
              Daftar Outlet
            </Link>
            <Link href="/api/health" className="font-medium text-[var(--ink)] hover:underline">
              Status Layanan
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
