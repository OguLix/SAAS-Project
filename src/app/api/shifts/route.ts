import { NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { closeShiftSchema, openShiftSchema } from '@/lib/validation';

export async function GET() {
  const auth = await requireApiSession();
  if ('error' in auth) return auth.error;

  const [activeShift, recentShifts] = await Promise.all([
    prisma.cashierShift.findFirst({
      where: { outletId: auth.session.outlet.id, status: 'OPEN' },
      include: {
        openedBy: { select: { id: true, name: true } },
        orders: {
          where: { paymentStatus: 'PAID' },
          select: { paymentMethod: true, grandTotal: true },
        },
      },
      orderBy: { openedAt: 'desc' },
    }),
    prisma.cashierShift.findMany({
      where: { outletId: auth.session.outlet.id },
      include: {
        openedBy: { select: { id: true, name: true } },
        orders: {
          where: { paymentStatus: 'PAID' },
          select: { paymentMethod: true, grandTotal: true },
        },
      },
      orderBy: { openedAt: 'desc' },
      take: 15,
    }),
  ]);

  const summarize = (shift: (typeof recentShifts)[number]) => {
    const cashSales = shift.orders
      .filter((order) => order.paymentMethod === 'CASH')
      .reduce((sum, order) => sum + order.grandTotal, 0);
    const nonCashSales = shift.orders
      .filter((order) => order.paymentMethod !== 'CASH')
      .reduce((sum, order) => sum + order.grandTotal, 0);
    const expectedCash = shift.openingCash + cashSales;
    return {
      id: shift.id,
      status: shift.status,
      openedByName: shift.openedBy.name,
      openingCash: shift.openingCash,
      cashSales,
      nonCashSales,
      orderCount: shift.orders.length,
      expectedCash,
      closingCashActual: shift.closingCashActual,
      cashDifference:
        shift.closingCashActual !== null ? shift.closingCashActual - expectedCash : null,
      closingNote: shift.closingNote,
      openedAt: shift.openedAt.toISOString(),
      closedAt: shift.closedAt ? shift.closedAt.toISOString() : null,
    };
  };

  return NextResponse.json({
    data: {
      activeShift: activeShift ? summarize(activeShift) : null,
      recentShifts: recentShifts.map(summarize),
    },
  });
}

export async function POST(request: Request) {
  const auth = await requireApiSession(['OWNER', 'CASHIER']);
  if ('error' in auth) return auth.error;

  const existing = await prisma.cashierShift.findFirst({
    where: { outletId: auth.session.outlet.id, status: 'OPEN' },
  });
  if (existing) {
    return NextResponse.json(
      { error: 'Masih ada shift kasir yang terbuka. Tutup shift aktif terlebih dahulu.' },
      { status: 409 },
    );
  }

  const body = await request.json();
  const parsed = openShiftSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Nominal modal awal tidak valid.' },
      { status: 400 },
    );
  }

  const created = await prisma.cashierShift.create({
    data: {
      outletId: auth.session.outlet.id,
      openedByUserId: auth.session.user.id,
      openingCash: parsed.data.openingCash,
      status: 'OPEN',
    },
  });

  return NextResponse.json({ data: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireApiSession(['OWNER', 'CASHIER']);
  if ('error' in auth) return auth.error;

  const active = await prisma.cashierShift.findFirst({
    where: { outletId: auth.session.outlet.id, status: 'OPEN' },
  });
  if (!active) {
    return NextResponse.json({ error: 'Tidak ada shift terbuka untuk ditutup.' }, { status: 404 });
  }

  const body = await request.json();
  const parsed = closeShiftSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Nominal kas penutupan tidak valid.' },
      { status: 400 },
    );
  }

  const closed = await prisma.cashierShift.update({
    where: { id: active.id },
    data: {
      closingCashActual: parsed.data.closingCashActual,
      closingNote: parsed.data.closingNote,
      status: 'CLOSED',
      closedAt: new Date(),
    },
  });

  return NextResponse.json({ data: closed });
}
