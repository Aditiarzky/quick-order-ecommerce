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

export type CheckoutValues = z.infer<typeof checkoutSchema>;
export type ProductValues = z.infer<typeof productSchema>;
export type TrackCodeValues = z.infer<typeof trackCodeSchema>;
