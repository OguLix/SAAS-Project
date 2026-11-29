import { NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/auth';
import { parseVariantGroups } from '@/lib/format';
import { getPlanLimits } from '@/lib/plans';
import { prisma } from '@/lib/prisma';
import { createProductSchema } from '@/lib/validation';

export async function GET() {
  const auth = await requireApiSession();
  if ('error' in auth) return auth.error;

  const [categories, products] = await Promise.all([
    prisma.category.findMany({
      where: { outletId: auth.session.outlet.id },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    }),
    prisma.product.findMany({
      where: { outletId: auth.session.outlet.id },
      include: { category: { select: { id: true, name: true } } },
      orderBy: [{ isAvailable: 'desc' }, { name: 'asc' }],
    }),
  ]);

  return NextResponse.json({
    data: {
      categories,
      products: products.map((product) => ({
        id: product.id,
        categoryId: product.categoryId,
        categoryName: product.category.name,
        name: product.name,
        description: product.description,
        basePrice: product.basePrice,
        isAvailable: product.isAvailable,
        variants: parseVariantGroups(product.variantsJson),
      })),
    },
  });
}

export async function POST(request: Request) {
  const auth = await requireApiSession(['OWNER']);
  if ('error' in auth) return auth.error;

  const limits = getPlanLimits(auth.session.tenant.plan);
  if (limits.maxProducts !== null) {
    const currentCount = await prisma.product.count({
      where: { outletId: auth.session.outlet.id },
    });
    if (currentCount >= limits.maxProducts) {
      return NextResponse.json(
        {
          error: `Batas paket Starter (${limits.maxProducts} menu) tercapai. Ubah ke paket Pro di Pengaturan untuk menambah menu tanpa batas.`,
        },
        { status: 403 },
      );
    }
  }

  const body = await request.json();
  const parsed = createProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Data menu tidak valid.' },
      { status: 400 },
    );
  }

  const category = await prisma.category.findFirst({
    where: { id: parsed.data.categoryId, outletId: auth.session.outlet.id },
  });
  if (!category) {
    return NextResponse.json({ error: 'Kategori tidak ditemukan di outlet ini.' }, { status: 404 });
  }

  const created = await prisma.product.create({
    data: {
      outletId: auth.session.outlet.id,
      categoryId: parsed.data.categoryId,
      name: parsed.data.name,
      description: parsed.data.description,
      basePrice: parsed.data.basePrice,
      isAvailable: parsed.data.isAvailable,
      variantsJson: JSON.stringify(parsed.data.variants),
    },
    include: { category: { select: { id: true, name: true } } },
  });

  return NextResponse.json(
    {
      data: {
        id: created.id,
        categoryId: created.categoryId,
        categoryName: created.category.name,
        name: created.name,
        description: created.description,
        basePrice: created.basePrice,
        isAvailable: created.isAvailable,
        variants: parseVariantGroups(created.variantsJson),
      },
    },
    { status: 201 },
  );
}
