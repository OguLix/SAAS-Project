import { NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createCategorySchema } from '@/lib/validation';

export async function GET() {
  const auth = await requireApiSession();
  if ('error' in auth) return auth.error;

  const categories = await prisma.category.findMany({
    where: { outletId: auth.session.outlet.id },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  });

  return NextResponse.json({ data: categories });
}

export async function POST(request: Request) {
  const auth = await requireApiSession(['OWNER']);
  if ('error' in auth) return auth.error;

  const body = await request.json();
  const parsed = createCategorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Nama kategori tidak valid.' },
      { status: 400 },
    );
  }

  const existing = await prisma.category.findUnique({
    where: {
      outletId_name: {
        outletId: auth.session.outlet.id,
        name: parsed.data.name,
      },
    },
  });
  if (existing) {
    return NextResponse.json({ error: 'Kategori dengan nama ini sudah ada.' }, { status: 409 });
  }

  const count = await prisma.category.count({ where: { outletId: auth.session.outlet.id } });
  const created = await prisma.category.create({
    data: {
      outletId: auth.session.outlet.id,
      name: parsed.data.name,
      sortOrder: count + 1,
    },
  });

  return NextResponse.json({ data: created }, { status: 201 });
}
