import { NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/auth';
import { parseVariantGroups } from '@/lib/format';
import { prisma } from '@/lib/prisma';
import { updateProductSchema } from '@/lib/validation';

type RouteContext = { params: Promise<{ productId: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireApiSession(['OWNER', 'CASHIER']);
  if ('error' in auth) return auth.error;

  const { productId } = await context.params;
  const existing = await prisma.product.findFirst({
    where: { id: productId, outletId: auth.session.outlet.id },
  });
  if (!existing) {
    return NextResponse.json({ error: 'Menu tidak ditemukan.' }, { status: 404 });
  }

  const body = await request.json();
  const parsed = updateProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Perubahan menu tidak valid.' },
      { status: 400 },
    );
  }

  // Cashiers may only toggle stock availability.
  if (auth.session.user.role === 'CASHIER') {
    if (typeof parsed.data.isAvailable !== 'boolean') {
      return NextResponse.json(
        { error: 'Kasir hanya dapat mengubah status ketersediaan stok.' },
        { status: 403 },
      );
    }
    const toggled = await prisma.product.update({
      where: { id: productId },
      data: { isAvailable: parsed.data.isAvailable },
      include: { category: { select: { name: true } } },
    });
    return NextResponse.json({
      data: {
        id: toggled.id,
        categoryId: toggled.categoryId,
        categoryName: toggled.category.name,
        name: toggled.name,
        description: toggled.description,
        basePrice: toggled.basePrice,
        isAvailable: toggled.isAvailable,
        variants: parseVariantGroups(toggled.variantsJson),
      },
    });
  }

  const updated = await prisma.product.update({
    where: { id: productId },
    data: {
      ...(parsed.data.categoryId !== undefined ? { categoryId: parsed.data.categoryId } : {}),
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
      ...(parsed.data.basePrice !== undefined ? { basePrice: parsed.data.basePrice } : {}),
      ...(parsed.data.isAvailable !== undefined ? { isAvailable: parsed.data.isAvailable } : {}),
      ...(parsed.data.variants !== undefined
        ? { variantsJson: JSON.stringify(parsed.data.variants) }
        : {}),
    },
    include: { category: { select: { name: true } } },
  });

  return NextResponse.json({
    data: {
      id: updated.id,
      categoryId: updated.categoryId,
      categoryName: updated.category.name,
      name: updated.name,
      description: updated.description,
      basePrice: updated.basePrice,
      isAvailable: updated.isAvailable,
      variants: parseVariantGroups(updated.variantsJson),
    },
  });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireApiSession(['OWNER']);
  if ('error' in auth) return auth.error;

  const { productId } = await context.params;
  const deleted = await prisma.product.deleteMany({
    where: { id: productId, outletId: auth.session.outlet.id },
  });
  if (deleted.count === 0) {
    return NextResponse.json({ error: 'Menu tidak ditemukan.' }, { status: 404 });
  }

  return NextResponse.json({ data: { deleted: true } });
}
