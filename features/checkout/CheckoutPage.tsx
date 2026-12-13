"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { ArrowLeft, LoaderCircle, PackageCheck } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PaymentProofUploader } from "@/features/checkout/PaymentProofUploader";
import { StorefrontHeader } from "@/features/cart/StorefrontHeader";
import { useCart } from "@/features/cart/CartContext";
import { useMyOrders } from "@/features/orders/MyOrdersContext";
import { createClient } from "@/lib/supabase/client";
import { formatCurrency } from "@/lib/format";
import {
  checkoutSchema,
  orderCodeSchema,
  type CheckoutValues,
} from "@/lib/validators";

function getOrderErrorMessage(message: string) {
  const trimmedMessage = message.trim();
  const knownOrderErrors =
    /^(Nama minimal|Nomor telepon|Metode pembayaran|Bukti pembayaran wajib|URL bukti pembayaran|Keranjang|Item pesanan|Produk|Kuantitas|Jumlah total produk|Stok |Tidak dapat membuat kode pesanan)/i;

  return knownOrderErrors.test(trimmedMessage)
    ? trimmedMessage
    : "Pesanan belum dapat dibuat. Periksa koneksi lalu coba lagi.";
}

export function CheckoutPage() {
  const router = useRouter();
  const {
    items,
    totalItems,
    totalPrice,
    isHydrated: isCartHydrated,
    storageError: cartStorageError,
    clear,
  } = useCart();
  const {
    isHydrated: areOrderCodesHydrated,
    storageError: orderCodesStorageError,
    rememberOrderCode,
  } = useMyOrders();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [isUploadingProof, setIsUploadingProof] = useState(false);
  const [paymentProofUrl, setPaymentProofUrl] = useState<string | null>(null);
  const [paymentProofError, setPaymentProofError] = useState<string | null>(null);
  const [isConfirmationOpen, setIsConfirmationOpen] = useState(false);
  const [pendingCheckout, setPendingCheckout] = useState<CheckoutValues | null>(
    null,
  );
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      customer_name: "",
      customer_phone: "",
      customer_address: "",
      note: "",
      payment_method: "cod",
    },
  });

  function requestOrderConfirmation(values: CheckoutValues) {
    if (isSubmittingOrder || items.length === 0) {
      return;
    }

    if (values.payment_method === "transfer" && !paymentProofUrl) {
      setPaymentProofError("Unggah bukti transfer sebelum melanjutkan.");
      return;
    }

    setPaymentProofError(null);
    setSubmitError(null);
    setPendingCheckout(values);
    setIsConfirmationOpen(true);
  }

  async function submitOrder(values: CheckoutValues) {
    if (
      isSubmittingOrder ||
      !isCartHydrated ||
      !areOrderCodesHydrated ||
      items.length === 0
    ) {
      return;
    }

    setIsSubmittingOrder(true);
    setSubmitError(null);

    try {
      const { data, error } = await createClient().rpc("create_order", {
        p_customer_name: values.customer_name,
        p_customer_phone: values.customer_phone,
        p_customer_address: values.customer_address?.trim() || null,
        p_note: values.note?.trim() || null,
        p_payment_method: values.payment_method,
        p_payment_proof_url:
          values.payment_method === "transfer" ? paymentProofUrl : null,
        p_items: items.map((item) => ({
          product_id: item.productId,
          quantity: item.quantity,
        })),
      });

      if (error) {
        console.error("QuickOrder create_order RPC failed.", error);
        const message = getOrderErrorMessage(error.message);
        setSubmitError(message);
        toast.error(message);
        return;
      }

      const parsedCode = orderCodeSchema.safeParse(data);
      if (!parsedCode.success) {
        console.error(
          "QuickOrder create_order RPC returned an invalid order code.",
          parsedCode.error,
        );
        throw new Error("The order service returned an invalid order code.");
      }

      const codeWasSaved = rememberOrderCode(parsedCode.data);
      clear();

      if (codeWasSaved) {
        toast.success(`Pesanan ${parsedCode.data} berhasil dibuat.`);
      } else {
        toast.warning(
          `Pesanan berhasil dibuat. Catat kode ${parsedCode.data}; kode tidak tersimpan otomatis.`,
        );
      }

      router.replace(`/order/${encodeURIComponent(parsedCode.data)}`);
    } catch (error) {
      console.error("Unable to complete QuickOrder checkout.", error);
      const message =
        "Pesanan belum dapat dibuat. Periksa koneksi lalu coba lagi.";
      setSubmitError(message);
      toast.error(message);
    } finally {
      setIsSubmittingOrder(false);
    }
  }

  const paymentMethodWatch = useWatch({ control, name: "payment_method" });
  const isReady = isCartHydrated && areOrderCodesHydrated;
  const isOrderRequestPending =
    isSubmitting || isSubmittingOrder || isUploadingProof;

  if (!isReady) {
    return (
      <div data-storefront className="min-h-screen bg-[#fafaf8] text-[#1d252b]">
        <StorefrontHeader />
        <main className="mx-auto max-w-[900px] px-4 py-12 sm:px-8">
          <p className="text-sm text-[#59666c]" aria-live="polite">
            Memuat ringkasan pesanan...
          </p>
        </main>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div data-storefront className="min-h-screen bg-[#fafaf8] text-[#1d252b]">
        <StorefrontHeader />
        <main className="mx-auto max-w-225 px-4 py-12 sm:px-8">
          <h1 className="text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
            Keranjang masih kosong
          </h1>
          <p className="mt-4 text-sm leading-6 text-[#59666c]">
            Pilih produk terlebih dahulu sebelum mengirim pesanan.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex min-h-11 items-center gap-2 bg-[#175c9c] px-5 text-sm font-semibold text-white hover:bg-[#104a7d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#175c9c]"
          >
            <ArrowLeft aria-hidden="true" size={16} />
            Kembali ke katalog
          </Link>
        </main>
      </div>
    );
  }

  return (
    <div data-storefront className="min-h-screen bg-[#fafaf8] text-[#1d252b]">
      <StorefrontHeader />
      <main className="mx-auto max-w-300 px-4 pb-16 pt-8 sm:px-8 sm:pt-12 lg:px-12">
        <div className="border-b border-[#d9dedb] pb-5">
          <h1 className="text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
            Checkout
          </h1>
          <p className="mt-2 text-sm text-[#59666c]">
            Isi data pemesan dan pilih cara pembayaran.
          </p>
        </div>

        {(cartStorageError || orderCodesStorageError) && (
          <p
            role="alert"
            className="mt-5 border border-[#c17a31] bg-[#fff9ed] px-4 py-3 text-sm text-[#583a1d]"
          >
            {cartStorageError ?? orderCodesStorageError}
          </p>
        )}

        <div className="grid gap-10 pt-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-14">
          <form
            noValidate
            onSubmit={handleSubmit(requestOrderConfirmation)}
            className="space-y-7"
          >
            <div className="space-y-2">
              <Label htmlFor="customer_name">Nama pemesan</Label>
              <Input
                id="customer_name"
                autoComplete="name"
                aria-invalid={Boolean(errors.customer_name)}
                aria-describedby={
                  errors.customer_name ? "customer_name-error" : undefined
                }
                {...register("customer_name")}
              />
              {errors.customer_name?.message && (
                <p
                  id="customer_name-error"
                  role="alert"
                  className="text-sm text-[#9b3d32]"
                >
                  {errors.customer_name.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="customer_phone">Nomor telepon</Label>
              <Input
                id="customer_phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="08xxxxxxxxxx"
                aria-invalid={Boolean(errors.customer_phone)}
                aria-describedby={
                  errors.customer_phone ? "customer_phone-error" : undefined
                }
                {...register("customer_phone")}
              />
              {errors.customer_phone?.message && (
                <p
                  id="customer_phone-error"
                  role="alert"
                  className="text-sm text-[#9b3d32]"
                >
                  {errors.customer_phone.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="customer_address">Alamat (opsional)</Label>
              <Textarea
                id="customer_address"
                autoComplete="street-address"
                rows={3}
                aria-invalid={Boolean(errors.customer_address)}
                aria-describedby={
                  errors.customer_address ? "customer_address-error" : undefined
                }
                {...register("customer_address")}
              />
              {errors.customer_address?.message && (
                <p
                  id="customer_address-error"
                  role="alert"
                  className="text-sm text-[#9b3d32]"
                >
                  {errors.customer_address.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="note">Catatan (opsional)</Label>
              <Textarea
                id="note"
                rows={3}
                maxLength={300}
                aria-invalid={Boolean(errors.note)}
                aria-describedby={errors.note ? "note-error" : undefined}
                {...register("note")}
              />
              {errors.note?.message && (
                <p
                  id="note-error"
                  role="alert"
                  className="text-sm text-[#9b3d32]"
                >
                  {errors.note.message}
                </p>
              )}
            </div>

            <fieldset className="space-y-3">
              <legend className="text-xs font-semibold tracking-wide uppercase">
                Metode pembayaran
              </legend>
              <label className="flex cursor-pointer items-start gap-3 border border-[#b8c0bd] px-4 py-3 text-sm has-checked:border-[#175c9c]">
                <input
                  type="radio"
                  value="cod"
                  className="mt-1 accent-[#175c9c]"
                  {...register("payment_method")}
                />
                <span>
                  <span className="block font-semibold text-[#1d252b]">
                    COD
                  </span>
                  <span className="mt-1 block text-xs text-[#59666c]">
                    Bayar saat pesanan diterima.
                  </span>
                </span>
              </label>
              <label className="flex cursor-pointer items-start gap-3 border border-[#b8c0bd] px-4 py-3 text-sm has-checked:border-[#175c9c]">
                <input
                  type="radio"
                  value="transfer"
                  className="mt-1 accent-[#175c9c]"
                  {...register("payment_method")}
                />
                <span>
                  <span className="block font-semibold text-[#1d252b]">
                    Transfer bank
                  </span>
                  <span className="mt-1 block text-xs text-[#59666c]">
                    Instruksi transfer tersedia setelah pesanan dibuat.
                  </span>
                </span>
              </label>
            </fieldset>

            {paymentMethodWatch === "transfer" && (
              <section
                className="border-y border-[#d9dedb] bg-[#f7f8f6] px-4 py-4"
                aria-labelledby="checkout-transfer-instructions-heading"
              >
                <h2
                  id="checkout-transfer-instructions-heading"
                  className="text-lg font-semibold text-[#1d252b]"
                >
                  Instruksi transfer
                </h2>
                {process.env.NEXT_PUBLIC_BANK_NAME?.trim() &&
                process.env.NEXT_PUBLIC_BANK_ACCOUNT?.trim() &&
                process.env.NEXT_PUBLIC_BANK_HOLDER?.trim() ? (
                  <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-xs uppercase tracking-wide text-[#59666c]">
                        Bank
                      </dt>
                      <dd className="mt-1 font-medium text-[#1d252b]">
                        {process.env.NEXT_PUBLIC_BANK_NAME}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs uppercase tracking-wide text-[#59666c]">
                        Nomor rekening
                      </dt>
                      <dd className="mt-1 font-medium tabular-nums text-[#1d252b]">
                        {process.env.NEXT_PUBLIC_BANK_ACCOUNT}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs uppercase tracking-wide text-[#59666c]">
                        Atas nama
                      </dt>
                      <dd className="mt-1 font-medium text-[#1d252b]">
                        {process.env.NEXT_PUBLIC_BANK_HOLDER}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs uppercase tracking-wide text-[#59666c]">
                        Jumlah transfer
                      </dt>
                      <dd className="mt-1 font-semibold tabular-nums text-[#1d252b]">
                        {formatCurrency(totalPrice)}
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p className="mt-3 text-sm leading-6 text-[#7b2f27]">
                    Instruksi rekening belum tersedia. Pilih COD atau hubungi
                    toko sebelum melanjutkan.
                  </p>
                )}
                <p className="mt-4 text-xs leading-5 text-[#59666c]">
                  Setelah transfer sesuai jumlah di atas, unggah bukti pembayaran
                  di bawah sebelum mengirim pesanan.
                </p>
              </section>
            )}

            {paymentMethodWatch === "transfer" && (
              <PaymentProofUploader
                key={paymentProofUrl ?? "empty-payment-proof"}                value={paymentProofUrl}
                onChange={(url) => {
                  setPaymentProofUrl(url);
                  setPaymentProofError(null);
                }}
                onUploadingChange={setIsUploadingProof}
              />
            )}
            {paymentProofError && (
              <p role="alert" className="text-sm text-[#9b3d32]">
                {paymentProofError}
              </p>
            )}

            {submitError && (
              <p
                role="alert"
                className="border border-[#b65b4d] bg-[#fbf0ed] px-4 py-3 text-sm text-[#7b2f27]"
              >
                {submitError}
              </p>
            )}

            <Button
              type="submit"
              size="lg"
              disabled={isOrderRequestPending || items.length === 0}
              className="w-full gap-2 bg-[#175c9c] text-white hover:bg-[#104a7d] disabled:bg-[#e7e9e6] disabled:text-[#626c70]"
            >
              {isOrderRequestPending ? (
                <>
                  <LoaderCircle
                    aria-hidden="true"
                    size={16}
                    className="animate-spin"
                  />
                  Mengirim pesanan...
                </>
              ) : (
                <>
                  <PackageCheck aria-hidden="true" size={16} />
                  Kirim pesanan
                </>
              )}
            </Button>
          </form>

          <aside className="h-fit border-t-2 border-[#1d252b] pt-4 lg:sticky lg:top-24">
            <h2 className="text-lg font-semibold">Ringkasan pesanan</h2>
            <p className="mt-2 text-xs text-[#59666c]">
              {totalItems} item dari {items.length} produk
            </p>
            <ul className="mt-5 divide-y divide-[#d9dedb]">
              {items.map((item) => (
                <li
                  key={item.productId}
                  className="flex justify-between gap-4 py-3 text-sm"
                >
                  <span className="min-w-0">
                    <span className="block font-medium text-[#1d252b]">
                      {item.name}
                    </span>
                    <span className="mt-1 block text-xs text-[#59666c]">
                      {item.quantity} × {formatCurrency(item.price)}
                    </span>
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums text-[#1d252b]">
                    {formatCurrency(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex justify-between gap-4 border-t border-[#d9dedb] pt-4 text-sm font-semibold">
              <span>Total sementara</span>
              <span className="tabular-nums">{formatCurrency(totalPrice)}</span>
            </div>
            <p className="mt-3 text-xs leading-5 text-[#59666c]">
              Harga dan stok akan diverifikasi kembali oleh server saat pesanan
              dikirim.
            </p>
            <Link
              href="/#ringkasan-pesanan"
              className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[#175c9c] underline underline-offset-4 hover:text-[#104a7d]"
            >
              <ArrowLeft aria-hidden="true" size={15} />
              Kembali ke ringkasan pesanan
            </Link>
          </aside>
        </div>
      </main>

      <AlertDialog
        open={isConfirmationOpen}
        onOpenChange={(open) => {
          setIsConfirmationOpen(open);
          if (!open && !isSubmittingOrder) {
            setPendingCheckout(null);
          }
        }}
      >
        <AlertDialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
          <AlertDialogHeader>
            <AlertDialogTitle className="tracking-normal normal-case">
              Konfirmasi transaksi
            </AlertDialogTitle>
          <AlertDialogDescription>
              Periksa kembali data pemesan, bukti transfer, dan ringkasan pesanan
              sebelum dikirim.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {pendingCheckout && (
            <div className="space-y-4 border-y border-[#d9dedb] py-4 text-sm">
              <dl className="grid gap-2">
                <div className="flex justify-between gap-4">
                  <dt className="text-[#59666c]">Nama</dt>
                  <dd className="text-right font-medium text-[#1d252b]">
                    {pendingCheckout.customer_name}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#59666c]">Telepon</dt>
                  <dd className="text-right font-medium tabular-nums text-[#1d252b]">
                    {pendingCheckout.customer_phone}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#59666c]">Pembayaran</dt>
                  <dd className="text-right font-medium text-[#1d252b]">
                    {pendingCheckout.payment_method === "cod"
                      ? "COD"
                      : "Transfer bank"}
                  </dd>
                </div>
              </dl>

              {pendingCheckout.payment_method === "transfer" && (
                <p className="border border-[#3f6b51] bg-[#f1f7f2] px-3 py-2 text-xs text-[#31553f]">
                  Bukti transfer siap dikirim.
                </p>
              )}

              <div>
                <p className="font-semibold text-[#1d252b]">Pesanan</p>
                <ul className="mt-2 divide-y divide-[#d9dedb]">
                  {items.map((item) => (
                    <li
                      key={item.productId}
                      className="flex justify-between gap-4 py-2 text-xs"
                    >
                      <span className="min-w-0 text-[#59666c]">
                        {item.quantity} × {item.name}
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums text-[#1d252b]">
                        {formatCurrency(item.price * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex justify-between gap-4 border-t border-[#d9dedb] pt-3 font-semibold">
                  <span>Total sementara</span>
                  <span className="tabular-nums">
                    {formatCurrency(totalPrice)}
                  </span>
                </div>
              </div>
            </div>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={isSubmittingOrder}
              onClick={() => setPendingCheckout(null)}
            >
              Periksa lagi
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isSubmittingOrder || !pendingCheckout}
              onClick={() => {
                if (!pendingCheckout) return;
                setIsConfirmationOpen(false);
                void submitOrder(pendingCheckout);
              }}
              className="bg-[#175c9c] text-white hover:bg-[#104a7d]"
            >
              {isSubmittingOrder ? "Mengirim pesanan..." : "Ya, kirim pesanan"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
