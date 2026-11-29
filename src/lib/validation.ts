import { z } from 'zod';

export const registerSchema = z.object({
  businessName: z.string().trim().min(2, 'Nama usaha minimal 2 karakter').max(80),
  ownerName: z.string().trim().min(2, 'Nama pemilik minimal 2 karakter').max(80),
  email: z
    .string()
    .trim()
    .email('Masukkan alamat email yang valid')
    .transform((value) => value.toLowerCase()),
  password: z.string().min(6, 'Kata sandi minimal 6 karakter').max(128),
  seedStarterMenu: z.boolean().optional().default(true),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Masukkan alamat email yang valid')
    .transform((value) => value.toLowerCase()),
  password: z.string().min(1, 'Kata sandi wajib diisi').max(128),
});

export const variantGroupSchema = z.object({
  group: z.string().trim().min(1).max(40),
  required: z.boolean(),
  options: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(50),
        priceDelta: z.number().int().min(0).max(500000),
      }),
    )
    .min(1),
});

export const createProductSchema = z.object({
  categoryId: z.string().min(1, 'Kategori wajib dipilih'),
  name: z.string().trim().min(2, 'Nama menu minimal 2 karakter').max(80),
  description: z.string().trim().max(180).optional().default(''),
  basePrice: z.number().int().min(500, 'Harga minimal Rp 500').max(10000000),
  isAvailable: z.boolean().optional().default(true),
  variants: z.array(variantGroupSchema).optional().default([]),
});

export const updateProductSchema = createProductSchema.partial();

export const createCategorySchema = z.object({
  name: z.string().trim().min(2, 'Nama kategori minimal 2 karakter').max(40),
});

export const createOrderSchema = z.object({
  orderType: z.enum(['DINE_IN', 'TAKEAWAY', 'DELIVERY']),
  tableLabel: z.string().trim().max(24).optional().default(''),
  customerName: z.string().trim().max(60).optional().default(''),
  paymentMethod: z.enum(['CASH', 'QRIS', 'TRANSFER']),
  discountAmount: z.number().int().min(0).max(10000000).optional().default(0),
  paidAmount: z.number().int().min(0).max(100000000),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(99),
        notes: z.string().trim().max(120).optional().default(''),
        selectedOptions: z
          .array(
            z.object({
              group: z.string().min(1),
              name: z.string().min(1),
              priceDelta: z.number().int().min(0),
            }),
          )
          .optional()
          .default([]),
      }),
    )
    .min(1, 'Tambahkan minimal 1 item ke nota'),
});

export const openShiftSchema = z.object({
  openingCash: z.number().int().min(0).max(100000000),
});

export const closeShiftSchema = z.object({
  closingCashActual: z.number().int().min(0).max(100000000),
  closingNote: z.string().trim().max(200).optional().default(''),
});

export const updateKitchenStatusSchema = z.object({
  kitchenStatus: z.enum(['WAITING', 'PREPARING', 'READY', 'SERVED']),
});

export const updateOutletSchema = z.object({
  name: z.string().trim().min(2).max(80),
  address: z.string().trim().max(200),
  phone: z.string().trim().max(30),
  receiptFooter: z.string().trim().max(160),
  taxPercent: z.number().min(0).max(25),
  qrisLabel: z.string().trim().max(100),
});

export const createStaffSchema = z.object({
  name: z.string().trim().min(2, 'Nama pegawai minimal 2 karakter').max(80),
  email: z
    .string()
    .trim()
    .email('Masukkan alamat email yang valid')
    .transform((value) => value.toLowerCase()),
  password: z.string().min(6, 'Kata sandi minimal 6 karakter').max(128),
  role: z.enum(['CASHIER', 'KITCHEN']),
});

export const updatePlanSchema = z.object({
  plan: z.enum(['STARTER', 'PRO']),
});
