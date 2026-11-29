import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const demoEmail = 'demo@sajikas.local';
  const existingUser = await prisma.user.findUnique({ where: { email: demoEmail } });
  if (existingUser) {
    console.log('Demo workspace already exists:', demoEmail);
    return;
  }

  const tenant = await prisma.tenant.create({
    data: {
      name: 'Kedai Kopi Contoh',
      slug: 'kedai-kopi-contoh',
      plan: 'PRO',
    },
  });

  const outlet = await prisma.outlet.create({
    data: {
      tenantId: tenant.id,
      name: 'Kedai Kopi Contoh - Cabang Utama',
      address: 'Jl. Contoh Kuliner No. 12, Tasikmalaya',
      phone: '0812-0000-0000',
      receiptFooter: 'Terima kasih. Simpan struk ini sebagai bukti pembayaran.',
      taxPercent: 10,
      qrisLabel: 'QRIS Kedai Kopi Contoh (NMID DEMO)',
    },
  });

  const ownerHash = await bcrypt.hash('sajikas123', 10);
  const cashierHash = await bcrypt.hash('kasir123', 10);

  const owner = await prisma.user.create({
    data: {
      tenantId: tenant.id,
      outletId: outlet.id,
      name: 'Pemilik Demo',
      email: demoEmail,
      passwordHash: ownerHash,
      role: 'OWNER',
    },
  });

  await prisma.user.create({
    data: {
      tenantId: tenant.id,
      outletId: outlet.id,
      name: 'Kasir Shift Pagi',
      email: 'kasir@sajikas.local',
      passwordHash: cashierHash,
      role: 'CASHIER',
    },
  });

  const kopi = await prisma.category.create({
    data: { outletId: outlet.id, name: 'Kopi', sortOrder: 1 },
  });
  const nonKopi = await prisma.category.create({
    data: { outletId: outlet.id, name: 'Non-Kopi', sortOrder: 2 },
  });
  const makanan = await prisma.category.create({
    data: { outletId: outlet.id, name: 'Makanan Berat', sortOrder: 3 },
  });
  const camilan = await prisma.category.create({
    data: { outletId: outlet.id, name: 'Camilan', sortOrder: 4 },
  });

  const drinkVariants = JSON.stringify([
    {
      group: 'Suhu',
      required: true,
      options: [
        { name: 'Dingin (Es)', priceDelta: 0 },
        { name: 'Panas', priceDelta: 0 },
      ],
    },
    {
      group: 'Ukuran',
      required: true,
      options: [
        { name: 'Reguler', priceDelta: 0 },
        { name: 'Besar', priceDelta: 5000 },
      ],
    },
    {
      group: 'Tambahan',
      required: false,
      options: [
        { name: 'Extra Espresso Shot', priceDelta: 6000 },
        { name: 'Oat Milk', priceDelta: 7000 },
      ],
    },
  ]);

  const spicyVariants = JSON.stringify([
    {
      group: 'Level Pedas',
      required: true,
      options: [
        { name: 'Tidak Pedas', priceDelta: 0 },
        { name: 'Sedang', priceDelta: 0 },
        { name: 'Pedas', priceDelta: 0 },
      ],
    },
    {
      group: 'Tambahan',
      required: false,
      options: [
        { name: 'Telur Mata Sapi', priceDelta: 5000 },
        { name: 'Keju Parut', priceDelta: 4000 },
      ],
    },
  ]);

  await prisma.product.createMany({
    data: [
      {
        outletId: outlet.id,
        categoryId: kopi.id,
        name: 'Es Kopi Susu Gula Aren',
        description: 'Espresso arabika, susu segar, gula aren cair.',
        basePrice: 22000,
        variantsJson: drinkVariants,
      },
      {
        outletId: outlet.id,
        categoryId: kopi.id,
        name: 'Americano',
        description: 'Double shot espresso dengan air mineral.',
        basePrice: 18000,
        variantsJson: drinkVariants,
      },
      {
        outletId: outlet.id,
        categoryId: kopi.id,
        name: 'Caffe Latte',
        description: 'Espresso seimbang dengan steamed milk lembut.',
        basePrice: 25000,
        variantsJson: drinkVariants,
      },
      {
        outletId: outlet.id,
        categoryId: nonKopi.id,
        name: 'Matcha Latte',
        description: 'Bubuk matcha ceremonial dengan susu segar.',
        basePrice: 26000,
        variantsJson: drinkVariants,
      },
      {
        outletId: outlet.id,
        categoryId: nonKopi.id,
        name: 'Teh Leci Dingin',
        description: 'Teh hitam seduh dengan buah leci.',
        basePrice: 18000,
        variantsJson: '[]',
      },
      {
        outletId: outlet.id,
        categoryId: makanan.id,
        name: 'Nasi Goreng Kampung',
        description: 'Nasi goreng bumbu tradisional dengan kerupuk dan acar.',
        basePrice: 28000,
        variantsJson: spicyVariants,
      },
      {
        outletId: outlet.id,
        categoryId: makanan.id,
        name: 'Rice Bowl Ayam Sambal Matah',
        description: 'Ayam krispi dengan sambal matah segar.',
        basePrice: 32000,
        variantsJson: spicyVariants,
      },
      {
        outletId: outlet.id,
        categoryId: camilan.id,
        name: 'Kentang Goreng',
        description: 'Shoestring fries disajikan dengan saus sambal.',
        basePrice: 16000,
        variantsJson: '[]',
      },
      {
        outletId: outlet.id,
        categoryId: camilan.id,
        name: 'Roti Bakar Cokelat Keju',
        description: 'Roti tebal panggang mentega dengan cokelat dan keju.',
        basePrice: 20000,
        variantsJson: '[]',
      },
    ],
  });

  await prisma.cashierShift.create({
    data: {
      outletId: outlet.id,
      openedByUserId: owner.id,
      openingCash: 300000,
      status: 'OPEN',
    },
  });

  console.log('Seeded demo workspace: demo@sajikas.local / sajikas123');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
