import { NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

type RouteContext = { params: Promise<{ orderId: string }> };

export async function PATCH(_request: Request, context: RouteContext) {
  const auth = await requireApiSession(['OWNER']);
  if ('error' in auth) return auth.error;

  const { orderId } = await context.params;
  const order = await prisma.order.findFirst({
    where: { id: orderId, outletId: auth.session.outlet.id },
  });
  if (!order) {
    return NextResponse.json({ error: 'Nota transaksi tidak ditemukan.' }, { status: 404 });
  }
  if (order.paymentStatus === 'VOID') {
    return NextResponse.json({ error: 'Transaksi ini sudah dibatalkan.' }, { status: 409 });
  }

  const voided = await prisma.order.update({
    where: { id: orderId },
    data: { paymentStatus: 'VOID', kitchenStatus: 'SERVED' },
  });

  return NextResponse.json({ data: voided });
}
