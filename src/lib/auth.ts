import { createHash, randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { prisma } from './prisma';

const COOKIE_NAME = process.env.SESSION_COOKIE_NAME || 'sajikas_session';
const SESSION_TTL_DAYS = 7;

export type UserRole = 'OWNER' | 'CASHIER' | 'KITCHEN';

export type SessionContext = {
  sessionId: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
  };
  tenant: {
    id: string;
    name: string;
    slug: string;
    plan: 'STARTER' | 'PRO';
  };
  outlet: {
    id: string;
    name: string;
    address: string;
    phone: string;
    receiptFooter: string;
    taxPercent: number;
    qrisLabel: string;
  };
};

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function shouldUseSecureCookie(): boolean {
  const appUrl = process.env.APP_URL || '';
  return process.env.NODE_ENV === 'production' && appUrl.startsWith('https://');
}

export async function issueSessionCookie(userId: string): Promise<void> {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  await prisma.session.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      expiresAt,
    },
  });

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: shouldUseSecureCookie(),
    path: '/',
    expires: expiresAt,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (token) {
    await prisma.session.updateMany({
      where: { tokenHash: hashToken(token), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
  cookieStore.set(COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: shouldUseSecureCookie(),
    path: '/',
    maxAge: 0,
  });
}

export async function getCurrentSession(): Promise<SessionContext | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: {
      user: {
        include: {
          tenant: true,
          outlet: true,
        },
      },
    },
  });

  if (!session || session.revokedAt || session.expiresAt <= new Date() || !session.user.isActive) {
    return null;
  }

  return {
    sessionId: session.id,
    user: {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      role: session.user.role as UserRole,
    },
    tenant: {
      id: session.user.tenant.id,
      name: session.user.tenant.name,
      slug: session.user.tenant.slug,
      plan: session.user.tenant.plan === 'PRO' ? 'PRO' : 'STARTER',
    },
    outlet: {
      id: session.user.outlet.id,
      name: session.user.outlet.name,
      address: session.user.outlet.address,
      phone: session.user.outlet.phone,
      receiptFooter: session.user.outlet.receiptFooter,
      taxPercent: session.user.outlet.taxPercent,
      qrisLabel: session.user.outlet.qrisLabel,
    },
  };
}

export async function requireApiSession(
  allowedRoles?: readonly UserRole[],
): Promise<{ session: SessionContext } | { error: NextResponse }> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      error: NextResponse.json(
        { error: 'Sesi Anda telah berakhir. Silakan masuk kembali.' },
        { status: 401 },
      ),
    };
  }
  if (allowedRoles && !allowedRoles.includes(session.user.role)) {
    return {
      error: NextResponse.json(
        { error: 'Peran akun Anda tidak memiliki izin untuk aksi ini.' },
        { status: 403 },
      ),
    };
  }
  return { session };
}
