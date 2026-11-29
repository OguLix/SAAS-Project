import { NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/auth';
import { parseSelectedOptions } from '@/lib/format';
import { prisma } from '@/lib/prisma';
import { createOrderSchema } from '@/lib/validation';

function formatOrderResponse(order: {
  id: string;
  orderNumber: string;
  orderType: string;
  tableLabel: string;
  customerName: string;
  kitchenStatus: string;
  paymentStatus: string;
  paymentMethod: string;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  grandTotal: number;
  paidAmount: number;
  changeAmount: number;
  createdAt: Date;
  cashier: { name: string };
  items: Array<{
    id: string;
    productName: string;
    selectedOptionsJson: string;
    notes: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
}) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    orderType: order.orderType,
    tableLabel: order.tableLabel,
    customerName: order.customerName,
    kitchenStatus: order.kitchenStatus,
    paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod,
    subtotal: order.subtotal,
    discountAmount: order.discountAmount,
    taxAmount: order.taxAmount,
    grandTotal: order.grandTotal,
    paidAmount: order.paidAmount,
    changeAmount: order.changeAmount,
    cashierName: order.cashier.name,
    createdAt: order.createdAt.toISOString(),
    items: order.items.map((item) => ({
      id: item.id,
      productName: item.productName,
      selectedOptions: parseSelectedOptions(item.selectedOptionsJson),
      notes: item.notes,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineTotal: item.lineTotal,
    })),
  };
}

export async function GET(request: Request) {
  const auth = await requireApiSession();
  if ('error' in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const queryText = searchParams.get('q')?.trim() || '';
  const daysParam = Number(searchParams.get('days') || '7');
  const days = Number.isFinite(daysParam) && daysParam > 0 && daysParam <= 90 ? daysParam : 7;
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const orders = await prisma.order.findMany({
    where: {
      outletId: auth.session.outlet.id,
      createdAt: { gte: since },
      ...(queryText ? { orderNumber: { contains: queryText } } : {}),
    },
    include: {
      cashier: { select: { name: true } },
      items: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  const paidOrders = orders.filter((order) => order.paymentStatus === 'PAID');
  const grossSales = paidOrders.reduce((sum, order) => sum + order.subtotal, 0);
  const totalDiscount = paidOrders.reduce((sum, order) => sum + order.discountAmount, 0);
  const totalTax = paidOrders.reduce((sum, order) => sum + order.taxAmount, 0);
  const netSales = paidOrders.reduce((sum, order) => sum + order.grandTotal, 0);

  const byMethod = {
    CASH: paidOrders
      .filter((order) => order.paymentMethod === 'CASH')
      .reduce((sum, order) => sum + order.grandTotal, 0),
    QRIS: paidOrders
      .filter((order) => order.paymentMethod === 'QRIS')
      .reduce((sum, order) => sum + order.grandTotal, 0),
    TRANSFER: paidOrders
      .filter((order) => order.paymentMethod === 'TRANSFER')
      .reduce((sum, order) => sum + order.grandTotal, 0),
  };

  return NextResponse.json({
    data: {
      summary: {
        days,
        orderCount: paidOrders.length,
        voidCount: orders.length - paidOrders.length,
        grossSales,
        totalDiscount,
        totalTax,
        netSales,
        byMethod,
      },
      orders: orders.map(formatOrderResponse),
    },
  });
}

export async function POST(request: Request) {
  const auth = await requireApiSession(['OWNER', 'CASHIER']);
  if ('error' in auth) return auth.error;

  const body = await request.json();
  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Data pesanan tidak valid.' },
      { status: 400 },
    );
  }

  const productIds = [...new Set(parsed.data.items.map((item) => item.productId))];
  const products = await prisma.product.findMany({
    where: {
      outletId: auth.session.outlet.id,
      id: { in: productIds },
    },
  });

  const productMap = new Map(products.map((product) => [product.id, product]));
  const preparedItems: Array<{
    productId: string;
    productName: string;
    selectedOptionsJson: string;
    notes: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }> = [];

  for (const item of parsed.data.items) {
    const product = productMap.get(item.productId);
    if (!product) {
      return NextResponse.json({ error: 'Salah satu menu tidak ditemukan.' }, { status: 404 });
    }
    if (!product.isAvailable) {
      return NextResponse.json(
        { error: `Menu "${product.name}" sedang habis dan tidak bisa dipesan.` },
        { status: 409 },
      );
    }

    const optionDelta = item.selectedOptions.reduce((sum, option) => sum + option.priceDelta, 0);
    const unitPrice = product.basePrice + optionDelta;
    const lineTotal = unitPrice * item.quantity;

    preparedItems.push({
      productId: product.id,
      productName: product.name,
      selectedOptionsJson: JSON.stringify(item.selectedOptions),
      notes: item.notes,
      quantity: item.quantity,
      unitPrice,
      lineTotal,
    });
  }

  const subtotal = preparedItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const discountAmount = Math.min(parsed.data.discountAmount, subtotal);
  const taxableBase = Math.max(0, subtotal - discountAmount);
  const taxAmount = Math.round((taxableBase * auth.session.outlet.taxPercent) / 100);
  const grandTotal = taxableBase + taxAmount;

  const paidAmount =
    parsed.data.paymentMethod === 'CASH' ? parsed.data.paidAmount : grandTotal;
  if (paidAmount < grandTotal) {
    return NextResponse.json(
      { error: 'Nominal bayar tunai kurang dari total tagihan.' },
      { status: 400 },
    );
  }
  const changeAmount = Math.max(0, paidAmount - grandTotal);

  const activeShift = await prisma.cashierShift.findFirst({
    where: { outletId: auth.session.outlet.id, status: 'OPEN' },
    select: { id: true },
  });

  const now = new Date();
  const dateStamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate(),
  ).padStart(2, '0')}`;
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayCount = await prisma.order.count({
    where: { outletId: auth.session.outlet.id, createdAt: { gte: todayStart } },
  });
  const orderNumber = `SK-${dateStamp}-${String(todayCount + 1).padStart(3, '0')}`;

  const created = await prisma.order.create({
    data: {
      outletId: auth.session.outlet.id,
      shiftId: activeShift?.id ?? null,
      cashierUserId: auth.session.user.id,
      orderNumber,
      orderType: parsed.data.orderType,
      tableLabel: parsed.data.tableLabel,
      customerName: parsed.data.customerName,
      kitchenStatus: 'WAITING',
      paymentStatus: 'PAID',
      paymentMethod: parsed.data.paymentMethod,
      subtotal,
      discountAmount,
      taxAmount,
      grandTotal,
      paidAmount,
      changeAmount,
      items: {
        create: preparedItems,
      },
    },
    include: {
      cashier: { select: { name: true } },
      items: true,
    },
  });

  return NextResponse.json({ data: formatOrderResponse(created) }, { status: 201 });
}
