import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/auth';
import { getPlanLimits } from '@/lib/plans';
import { prisma } from '@/lib/prisma';
import { createStaffSchema, updateOutletSchema, updatePlanSchema } from '@/lib/validation';

export async function GET() {
  const auth = await requireApiSession();
  if ('error' in auth) return auth.error;

  const [staff, productCount] = await Promise.all([
    prisma.user.findMany({
      where: { tenantId: auth.session.tenant.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.product.count({ where: { outletId: auth.session.outlet.id } }),
  ]);

  return NextResponse.json({
    data: {
      tenant: auth.session.tenant,
      outlet: auth.session.outlet,
      planLimits: getPlanLimits(auth.session.tenant.plan),
      usage: {
        products: productCount,
        staff: staff.filter((member) => member.isActive).length,
      },
      staff: staff.map((member) => ({
        ...member,
        createdAt: member.createdAt.toISOString(),
      })),
    },
  });
}

export async function PATCH(request: Request) {
  const auth = await requireApiSession(['OWNER']);
  if ('error' in auth) return auth.error;

  const body = await request.json();

  if (body && typeof body === 'object' && 'plan' in body) {
    const parsedPlan = updatePlanSchema.safeParse(body);
    if (!parsedPlan.success) {
      return NextResponse.json({ error: 'Pilihan paket tidak valid.' }, { status: 400 });
    }
    const updatedTenant = await prisma.tenant.update({
      where: { id: auth.session.tenant.id },
      data: { plan: parsedPlan.data.plan },
    });
    return NextResponse.json({
      data: {
        tenant: updatedTenant,
        planLimits: getPlanLimits(updatedTenant.plan),
      },
    });
  }

  const parsedOutlet = updateOutletSchema.safeParse(body);
  if (!parsedOutlet.success) {
    return NextResponse.json(
      { error: parsedOutlet.error.issues[0]?.message ?? 'Pengaturan outlet tidak valid.' },
      { status: 400 },
    );
  }

  const updatedOutlet = await prisma.outlet.update({
    where: { id: auth.session.outlet.id },
    data: parsedOutlet.data,
  });

  return NextResponse.json({ data: { outlet: updatedOutlet } });
}

export async function POST(request: Request) {
  const auth = await requireApiSession(['OWNER']);
  if ('error' in auth) return auth.error;

  const limits = getPlanLimits(auth.session.tenant.plan);
  const activeStaff = await prisma.user.count({
    where: { tenantId: auth.session.tenant.id, isActive: true },
  });
  if (activeStaff >= limits.maxStaff) {
    return NextResponse.json(
      {
        error: `Batas akun pegawai paket ${limits.label} (${limits.maxStaff} akun) sudah tercapai.`,
      },
      { status: 403 },
    );
  }

  const body = await request.json();
  const parsed = createStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Data pegawai tidak valid.' },
      { status: 400 },
    );
  }

  const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (existing) {
    return NextResponse.json({ error: 'Email pegawai ini sudah digunakan.' }, { status: 409 });
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const created = await prisma.user.create({
    data: {
      tenantId: auth.session.tenant.id,
      outletId: auth.session.outlet.id,
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash,
      role: parsed.data.role,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  return NextResponse.json(
    { data: { ...created, createdAt: created.createdAt.toISOString() } },
    { status: 201 },
  );
}
