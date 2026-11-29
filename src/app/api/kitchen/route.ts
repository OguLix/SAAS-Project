import { NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/auth';
import { parseSelectedOptions } from '@/lib/format';
import { getPlanLimits } from '@/lib/plans';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const auth = await requireApiSession();
  if ('error' in auth) return auth.error;

  const limits = getPlanLimits(auth.session.tenant.plan);
  if (!limits.kdsEnabled) {
    return NextResponse.json(
      {
        data: {
          lockedByPlan: true,
          tickets: [],
        },
      },
      { status: 200 },
    );
  }

  const orders = await prisma.order.findMany({
    where: {
      outletId: auth.session.outlet.id,
      paymentStatus: 'PAID',
      kitchenStatus: { in: ['WAITING', 'PREPARING', 'READY'] },
    },
    include: {
      items: true,
    },
    orderBy: { createdAt: 'asc' },
    take: 50,
  });

  return NextResponse.json({
    data: {
      lockedByPlan: false,
      tickets: orders.map((order) => ({
        id: order.id,
        orderNumber: order.orderNumber,
        orderType: order.orderType,
        tableLabel: order.tableLabel,
        customerName: order.customerName,
        kitchenStatus: order.kitchenStatus,
        createdAt: order.createdAt.toISOString(),
        items: order.items.map((item) => ({
          id: item.id,
          productName: item.productName,
          quantity: item.quantity,
          notes: item.notes,
          selectedOptions: parseSelectedOptions(item.selectedOptionsJson),
        })),
      })),
    },
  });
}
