import { NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth';

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Belum masuk' }, { status: 401 });
  }
  return NextResponse.json({ data: session });
}
