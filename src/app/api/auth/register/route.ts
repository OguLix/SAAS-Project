import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { issueSessionCookie } from '@/lib/auth';
import { slugifyWorkspace } from '@/lib/format';
import { prisma } from '@/lib/prisma';
import { registerSchema } from '@/lib/validation';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Periksa kembali data pendaftaran.' },
        { status: 400 },
      );
    }

    const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
    if (existing) {
      return NextResponse.json(
        { error: 'Email ini sudah terdaftar. Silakan masuk atau gunakan email lain.' },
        { status: 409 },
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);

    const created = await prisma.$transaction(async (tx) => {
      const tenant = await tx.tenant.create({
        data: {
          name: parsed.data.businessName,
          slug: slugifyWorkspace(parsed.data.businessName),
          plan: 'STARTER',
        },
      });

      const outlet = await tx.outlet.create({
        data: {
          tenantId: tenant.id,
          name: parsed.data.businessName,
          receiptFooter: `Terima kasih telah berkunjung ke ${parsed.data.businessName}.`,
        },
      });

      const user = await tx.user.create({
        data: {
          tenantId: tenant.id,
          outletId: outlet.id,
          name: parsed.data.ownerName,
          email: parsed.data.email,
          passwordHash,
          role: 'OWNER',
        },
      });

      if (parsed.data.seedStarterMenu) {
        const minuman = await tx.category.create({
          data: { outletId: outlet.id, name: 'Minuman', sortOrder: 1 },
        });
        const makanan = await tx.category.create({
          data: { outletId: outlet.id, name: 'Makanan', sortOrder: 2 },
        });

        await tx.product.createMany({
          data: [
            {
              outletId: outlet.id,
              categoryId: minuman.id,
              name: 'Es Kopi Susu',
              description: 'Menu awal contoh, ubah di halaman Menu.',
              basePrice: 20000,
              variantsJson: JSON.stringify([
                {
                  group: 'Ukuran',
                  required: true,
                  options: [
                    { name: 'Reguler', priceDelta: 0 },
                    { name: 'Besar', priceDelta: 5000 },
                  ],
                },
              ]),
            },
            {
              outletId: outlet.id,
              categoryId: makanan.id,
              name: 'Nasi Goreng Spesial',
              description: 'Menu awal contoh, ubah di halaman Menu.',
              basePrice: 25000,
              variantsJson: '[]',
            },
          ],
        });
      }

      return { tenant, outlet, user };
    });

    await issueSessionCookie(created.user.id);
    return NextResponse.json(
      {
        data: {
          user: {
            id: created.user.id,
            name: created.user.name,
            email: created.user.email,
            role: created.user.role,
          },
          tenant: {
            id: created.tenant.id,
            name: created.tenant.name,
            plan: created.tenant.plan,
          },
        },
      },
      { status: 201 },
    );
  } catch {
    return NextResponse.json({ error: 'Pendaftaran outlet gagal diproses.' }, { status: 500 });
  }
}
