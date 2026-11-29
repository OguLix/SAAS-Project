import { redirect } from 'next/navigation';
import { PosWorkspace } from '@/features/pos/pos-workspace';
import { getCurrentSession } from '@/lib/auth';

export default async function PosPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect('/login');
  }

  return <PosWorkspace outlet={session.outlet} />;
}
