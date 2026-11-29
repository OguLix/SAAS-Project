export type PlanCode = 'STARTER' | 'PRO';

export type PlanLimits = {
  code: PlanCode;
  label: string;
  maxProducts: number | null;
  maxStaff: number;
  kdsEnabled: boolean;
  csvExportEnabled: boolean;
  summary: string;
};

export const PLAN_CATALOG: Record<PlanCode, PlanLimits> = {
  STARTER: {
    code: 'STARTER',
    label: 'Starter (Gratis)',
    maxProducts: 30,
    maxStaff: 2,
    kdsEnabled: false,
    csvExportEnabled: false,
    summary: 'Cocok untuk 1 outlet rintisan hingga 30 menu dan 2 akun pegawai.',
  },
  PRO: {
    code: 'PRO',
    label: 'Pro (Simulasi Upgrade)',
    maxProducts: null,
    maxStaff: 15,
    kdsEnabled: true,
    csvExportEnabled: true,
    summary: 'Menu tanpa batas, layar dapur (KDS) aktif, hingga 15 pegawai, dan ekspor CSV.',
  },
};

export function getPlanLimits(plan: string): PlanLimits {
  return plan === 'PRO' ? PLAN_CATALOG.PRO : PLAN_CATALOG.STARTER;
}
