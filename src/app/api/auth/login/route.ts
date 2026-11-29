import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { issueSessionCookie } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { loginSchema } from '@/lib/validation';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Periksa email dan kata sandi Anda.' },
        { status: 400 },
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      include: { tenant: true, outlet: true },
    });

    if (!user || !user.isActive) {
      return NextResponse.json({ error: 'Email atau kata sandi tidak cocok.' }, { status: 401 });
    }

    const matched = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!matched) {
      return NextResponse.json({ error: 'Email atau kata sandi tidak cocok.' }, { status: 401 });
    }

    await issueSessionCookie(user.id);
    return NextResponse.json({
      data: {
        user: { id: user.id, name: user.name, email: user.email, role: user.role },
        tenant: { id: user.tenant.id, name: user.tenant.name, plan: user.tenant.plan },
      },
    });
  } catch {
    return NextResponse.json({ error: 'Gagal memproses login.' }, { status: 500 });
  }
}
