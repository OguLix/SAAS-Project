import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      status: 'ok',
      service: 'sajikas-pos',
      uptimeSeconds: Math.round(process.uptime()),
    });
  } catch {
    return NextResponse.json(
      { status: 'unavailable', service: 'sajikas-pos' },
      { status: 503 },
    );
  }
}
