import { z } from "zod";

export const checkoutSchema = z.object({
  customer_name: z.string().trim().min(2, "Nama minimal 2 karakter"),
  customer_phone: z
    .string()
    .trim()
    .regex(/^(\+62|62|0)8[0-9]{8,12}$/, "Nomor telepon tidak valid"),
  customer_address: z.string().trim().min(1, "Alamat wajib diisi"),
  note: z.string().trim().max(300).optional(),
  payment_method: z.enum(["cod", "transfer"]),
});

const priceInputSchema = z.preprocess(
  (value) => {
    if (typeof value !== "string") {
      return value;
    }

    const trimmed = value.trim();
    if (/^\d+$/.test(trimmed)) {
      return Number(trimmed);
    }

    if (/^\d+(?:,\d{1,2})?$/.test(trimmed)) {
      return Number(trimmed.replace(",", "."));
    }

    if (/^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(trimmed)) {
      return Number(trimmed.replace(/\./g, "").replace(",", "."));
    }

    return Number.NaN;
  },
  z.number()
    .finite("Harga harus berupa angka yang valid")
    .min(0, "Harga tidak boleh negatif"),
);

export const productSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter"),
  description: z.string().trim().max(500).optional(),
  price: priceInputSchema,
  stock: z.coerce
    .number()
    .finite("Stok harus berupa angka yang valid")
    .int("Stok harus bilangan bulat")
    .min(0, "Stok tidak boleh negatif"),
  category: z.string().trim().optional(),
  image_url: z.string().url().nullable().optional(),
  image_public_id: z.string().nullable().optional(),
  is_active: z.boolean(),
});

export const orderCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^QO-[A-Z0-9]{6}$/, "Format kode: QO-XXXXXX");

export const trackCodeSchema = z.object({
  code: orderCodeSchema,
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email("Masukkan email yang valid."),
  password: z.string().min(1, "Masukkan password."),
});

export const maxSavedOrderCodes = 50;

export const savedOrderCodesSchema = z
  .array(orderCodeSchema)
  .max(maxSavedOrderCodes);

export const guestOrderDetailSchema = z.object({
  order_code: orderCodeSchema,
  customer_name: z.string().min(1),
  status: z.enum(["pending", "processing", "completed", "cancelled"]),
  payment_method: z.enum(["cod", "transfer"]),
  payment_proof_url: z.string().url().nullable(),
  payment_status: z.enum(["pending", "unpaid", "paid"]),
  total_amount: z.number().finite().nonnegative(),
  created_at: z.string().min(1),
  items: z.array(
    z.object({
      product_name: z.string().min(1),
      unit_price: z.number().finite().nonnegative(),
      quantity: z.number().int().positive(),
      subtotal: z.number().finite().nonnegative(),
    }),
  ),
});

export const guestOrderSummarySchema = z.object({
  order_code: orderCodeSchema,
  status: z.enum(["pending", "processing", "completed", "cancelled"]),
  payment_method: z.enum(["cod", "transfer"]),
  payment_status: z.enum(["pending", "unpaid", "paid"]),
  total_amount: z.number().finite().nonnegative(),
  created_at: z.string().refine((value) => !Number.isNaN(Date.parse(value))),
  item_count: z.number().int().nonnegative(),
});

export const guestOrderSummariesSchema = z
  .array(guestOrderSummarySchema)
  .max(maxSavedOrderCodes);

export const adminOrderSchema = z.object({
  id: z.string().uuid(),
  order_code: orderCodeSchema,
  customer_name: z.string().min(1),
  customer_phone: z.string().min(1),
  payment_method: z.enum(["cod", "transfer"]),
  payment_proof_url: z.string().url().nullable(),
  payment_status: z.enum(["pending", "unpaid", "paid"]),
  status: z.enum(["pending", "processing", "completed", "cancelled"]),
  total_amount: z.number().finite().nonnegative(),
  created_at: z.string().refine((value) => !Number.isNaN(Date.parse(value))),
  order_items: z.array(
    z.object({
      id: z.string().uuid(),
      product_name: z.string().min(1),
      unit_price: z.number().finite().nonnegative(),
      quantity: z.number().int().positive(),
      subtotal: z.number().finite().nonnegative(),
    }),
  ),
});

export const adminOrdersSchema = z.array(adminOrderSchema);

export const productRecordSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  description: z.string().nullable(),
  price: z.number().finite().nonnegative(),
  stock: z.number().int().nonnegative(),
  category: z.string().nullable(),
  image_url: z.string().url().nullable(),
  image_public_id: z.string().nullable(),
  is_active: z.boolean(),
  created_at: z.string(),
});

const dashboardMetricSchema = z.number().finite().nonnegative();
const dashboardCountSchema = z.number().int().nonnegative();

export const dashboardSummarySchema = z.object({
  total_revenue: dashboardMetricSchema,
  total_orders: dashboardCountSchema,
  avg_order_value: dashboardMetricSchema,
  pending_orders: dashboardCountSchema,
  items_sold: dashboardCountSchema,
  status_breakdown: z.object({
    pending: dashboardCountSchema,
    processing: dashboardCountSchema,
    completed: dashboardCountSchema,
    cancelled: dashboardCountSchema,
  }),
});

export const salesByDaySchema = z.array(
  z.object({
    day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    revenue: dashboardMetricSchema,
    order_count: dashboardCountSchema,
  }),
);

export const topProductsSchema = z.array(
  z.object({
    product_name: z.string().min(1),
    total_qty: dashboardCountSchema,
    total_sales: dashboardMetricSchema,
  }),
);

export const cartItemsSchema = z
  .array(
    z.object({
      productId: z.string().uuid(),
      name: z.string().min(1),
      price: z.number().finite().nonnegative(),
      imageUrl: z.string().url().nullable(),
      quantity: z.number().int().min(1),
      stock: z.number().int().min(1),
    }),
  )
  .refine((items) => items.every((item) => item.quantity <= item.stock), {
    message: "Cart quantity cannot exceed the saved stock.",
  });

export type CheckoutValues = z.infer<typeof checkoutSchema>;
export type AdminLoginValues = z.infer<typeof adminLoginSchema>;
export type ProductValues = z.infer<typeof productSchema>;
export type TrackCodeValues = z.infer<typeof trackCodeSchema>;
export type AdminOrder = z.infer<typeof adminOrderSchema>;
