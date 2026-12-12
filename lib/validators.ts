import { z } from "zod";

export const checkoutSchema = z.object({
  customer_name: z.string().trim().min(2, "Nama minimal 2 karakter"),
  customer_phone: z
    .string()
    .trim()
    .regex(/^(\+62|62|0)8[0-9]{8,12}$/, "Nomor telepon tidak valid"),
  customer_address: z.string().trim().optional(),
  note: z.string().trim().max(300).optional(),
  payment_method: z.enum(["cod", "transfer"]),
});

export const productSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter"),
  description: z.string().trim().max(500).optional(),
  price: z.coerce.number().min(0, "Harga tidak boleh negatif"),
  stock: z.coerce
    .number()
    .int("Stok harus bilangan bulat")
    .min(0, "Stok tidak boleh negatif"),
  category: z.string().trim().optional(),
  image_url: z.string().url().nullable().optional(),
  image_public_id: z.string().nullable().optional(),
  is_active: z.boolean(),
});

export const trackCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^QO-[A-Z0-9]{6}$/, "Format kode: QO-XXXXXX"),
});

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
export type ProductValues = z.infer<typeof productSchema>;
export type TrackCodeValues = z.infer<typeof trackCodeSchema>;
