import { NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/auth';
import { getPlanLimits } from '@/lib/plans';
import { prisma } from '@/lib/prisma';
import { updateKitchenStatusSchema } from '@/lib/validation';

type RouteContext = { params: Promise<{ orderId: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireApiSession(['OWNER', 'CASHIER', 'KITCHEN']);
  if ('error' in auth) return auth.error;

  const limits = getPlanLimits(auth.session.tenant.plan);
  if (!limits.kdsEnabled) {
    return NextResponse.json(
      { error: 'Layar Dapur (KDS) aktif pada paket Pro.' },
      { status: 403 },
    );
  }

  const { orderId } = await context.params;
  const existing = await prisma.order.findFirst({
    where: { id: orderId, outletId: auth.session.outlet.id },
  });
  if (!existing) {
    return NextResponse.json({ error: 'Tiket dapur tidak ditemukan.' }, { status: 404 });
  }

  const body = await request.json();
  const parsed = updateKitchenStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Status dapur tidak valid.' }, { status: 400 });
  }

  const updated = await prisma.order.update({
    where: { id: orderId },
    data: { kitchenStatus: parsed.data.kitchenStatus },
  });

  return NextResponse.json({ data: updated });
}
