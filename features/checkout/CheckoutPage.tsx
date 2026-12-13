"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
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
import { startNavigationProgress } from "@/components/shared/NavigationProgress";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";

function getOrderErrorMessage(message: string) {
  const trimmedMessage = message.trim();
  const knownOrderErrors =
    /^(Nama minimal|Nomor telepon|Alamat|Metode pembayaran|Bukti pembayaran wajib|URL bukti pembayaran|Keranjang|Item pesanan|Produk|Kuantitas|Jumlah total produk|Stok |Tidak dapat membuat kode pesanan)/i;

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
  const [redirectingOrderCode, setRedirectingOrderCode] = useState<
    string | null
  >(null);
  const [isConfirmationOpen, setIsConfirmationOpen] = useState(false);
  const [pendingCheckout, setPendingCheckout] = useState<CheckoutValues | null>(
    null,
  );
  const {
    register,
    handleSubmit,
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
    if (isSubmittingOrder || redirectingOrderCode || items.length === 0) {
      return;
    }

    setSubmitError(null);
    setPendingCheckout(values);
    setIsConfirmationOpen(true);
  }

  async function submitOrder(values: CheckoutValues) {
    if (
      isSubmittingOrder ||
      redirectingOrderCode ||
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
        p_customer_address: values.customer_address.trim(),
        p_note: values.note?.trim() || null,
        p_payment_method: values.payment_method,
        p_payment_proof_url: null,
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

      const parsedCode = orderCodeSchema.safeParse(
        typeof data === "object" && data !== null && "order_code" in data
          ? data.order_code
          : data,
      );
      if (!parsedCode.success) {
        console.error(
          "QuickOrder create_order RPC returned an invalid order code.",
          parsedCode.error,
        );
        throw new Error("The order service returned an invalid order code.");
      }

      const orderCode = parsedCode.data;
      const codeWasSaved = rememberOrderCode(orderCode);

      setRedirectingOrderCode(orderCode);
      clear();

      if (codeWasSaved) {
        toast.success(`Pesanan ${orderCode} berhasil dibuat.`);
      } else {
        toast.warning(
          `Pesanan berhasil dibuat. Catat kode ${orderCode}; kode tidak tersimpan otomatis.`,
        );
      }

      startNavigationProgress();
      router.replace(`/order/${encodeURIComponent(orderCode)}`);
    } catch (error) {
      console.error("Unable to complete QuickOrder checkout.", error);
      setRedirectingOrderCode(null);
      const message =
        "Pesanan belum dapat dibuat. Periksa koneksi lalu coba lagi.";
      setSubmitError(message);
      toast.error(message);
    } finally {
      setIsSubmittingOrder(false);
    }
  }

  const isReady = isCartHydrated && areOrderCodesHydrated;
  const isOrderRequestPending =
    isSubmitting || isSubmittingOrder || Boolean(redirectingOrderCode);

  if (redirectingOrderCode && items.length === 0) {
    return (
      <div
        data-storefront
        className="relative isolate flex min-h-screen flex-col bg-[#fafaf8] text-[#1d252b]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-0 h-80 bg-linear-to-b from-[#175c9c]/10 via-[#175c9c]/4 to-transparent"
        />
        <div className="relative z-10 flex flex-1 flex-col">
          <StorefrontHeader />
          <main
            role="status"
            aria-live="polite"
            className="mx-auto flex w-full max-w-225 flex-1 flex-col justify-center px-4 py-16 sm:px-8"
          >
            <p className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-[#175c9c]">
              Pesanan berhasil dibuat
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-[#1d252b] sm:text-4xl">
              Membuka detail pesanan...
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#59666c] sm:text-base">
              Kode pesanan{" "}
              <span className="font-mono font-semibold text-[#1d252b]">
                {redirectingOrderCode}
              </span>{" "}
              sedang disiapkan. Mohon tunggu sebentar.
            </p>
            <div className="mt-7 max-w-md space-y-2.5 motion-safe:animate-pulse">
              <div className="h-3 w-full bg-[#e8eae7]" />
              <div className="h-3 w-2/3 bg-[#e8eae7]" />
            </div>
          </main>
        </div>
      </div>
    );
  }

  if (!isReady) {
    return (
      <div
        data-storefront
        className="min-h-screen bg-[#fafaf8] bg-[linear-gradient(to_bottom,rgba(23,92,156,0.10)_0px,rgba(23,92,156,0.04)_160px,transparent_320px)] bg-no-repeat text-[#1d252b]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-0 h-80 bg-linear-to-b from-[#175c9c]/10 via-[#175c9c]/4 to-transparent"
        />

        <div className="relative z-10">
          <StorefrontHeader />
          <main className="mx-auto max-w-300 px-4 pb-16 pt-8 sm:px-8 sm:pt-11 lg:px-12">
            <div className="border-b border-[#d9dedb] pb-5 motion-safe:animate-pulse">
              <div className="h-3 w-44 bg-[#e8eae7]" />
              <div className="mt-3 h-9 w-48 bg-[#e8eae7]" />
              <div className="mt-3 h-4 w-72 max-w-full bg-[#e8eae7]" />
            </div>

            <div className="grid gap-8 pt-8 motion-safe:animate-pulse lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_26rem] xl:gap-10">
              <div className="space-y-6">
                <div className="space-y-5 border border-[#d9dedb] bg-white p-5 sm:p-6">
                  <div className="h-5 w-32 bg-[#e8eae7]" />
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="h-12 bg-[#f0f1ee]" />
                    <div className="h-12 bg-[#f0f1ee]" />
                  </div>
                  <div className="h-20 bg-[#f0f1ee]" />
                  <div className="h-20 bg-[#f0f1ee]" />
                </div>
                <div className="space-y-4 border border-[#d9dedb] bg-white p-5 sm:p-6">
                  <div className="h-5 w-40 bg-[#e8eae7]" />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="h-20 bg-[#f0f1ee]" />
                    <div className="h-20 bg-[#f0f1ee]" />
                  </div>
                </div>
              </div>

              <div className="space-y-4 border border-[#d9dedb] bg-white p-5">
                <div className="h-5 w-36 bg-[#e8eae7]" />
                <div className="h-16 bg-[#f0f1ee]" />
                <div className="h-16 bg-[#f0f1ee]" />
                <div className="h-11 bg-[#e8eae7]" />
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div
        data-storefront
        className="relative isolate min-h-screen bg-[#fafaf8] text-[#1d252b]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-0 h-80 bg-linear-to-b from-[#175c9c]/10 via-[#175c9c]/4 to-transparent"
        />
        <div className="relative z-10">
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
      </div>
    );
  }

  return (
    <div data-storefront className="min-h-screen bg-[#fafaf8] text-[#1d252b]">
      <StorefrontHeader />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-80 bg-linear-to-b from-[#175c9c]/10 via-[#175c9c]/4 to-transparent"
      />
      <main className="mx-auto max-w-300 px-4 pb-16 pt-8 sm:px-8 sm:pt-11 lg:px-12">
        <header className="border-b border-[#d9dedb] pb-5">
          <h1 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
            Checkout
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#59666c]">
            Isi data pemesan dan pilih cara pembayaran sebelum konfirmasi.
          </p>
        </header>

        {(cartStorageError || orderCodesStorageError) && (
          <p
            role="alert"
            className="mt-5 border border-[#c17a31] border-l-4 bg-[#fff9ed] px-4 py-3 text-sm text-[#583a1d]"
          >
            {cartStorageError ?? orderCodesStorageError}
          </p>
        )}

        <div className="grid gap-8 pt-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_26rem] xl:gap-10">
          <form
            noValidate
            onSubmit={handleSubmit(requestOrderConfirmation)}
            className="min-w-0 space-y-6"
          >
            <Card className="gap-0 border-[#d9dedb] bg-white p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4 border-b border-[#e4e6e2] pb-4">
                <div>
                  <h2 className="mt-1 text-base font-semibold text-[#1d252b]">
                    Informasi pemesan
                  </h2>
                  <p className="mt-1 text-xs text-[#59666c]">
                    Dipakai untuk konfirmasi pesanan dan pengiriman.
                  </p>
                </div>
                <span className="shrink-0 text-[0.7rem] text-[#59666c]">
                  <span className="text-[#9b3d32]">*</span> Wajib
                </span>
              </div>

              <div className="mt-5 grid gap-5 sm:grid-cols-2 sm:gap-6">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="customer_name"
                    className="text-xs font-semibold"
                  >
                    Nama lengkap <span className="text-[#9b3d32]">*</span>
                  </Label>
                  <Input
                    id="customer_name"
                    autoComplete="name"
                    placeholder="Contoh: Budi Santoso"
                    className="placeholder:text-sm"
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
                      className="text-xs text-[#9b3d32]"
                    >
                      {errors.customer_name.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="customer_phone"
                    className="text-xs font-semibold"
                  >
                    Nomor WhatsApp / telepon{" "}
                    <span className="text-[#9b3d32]">*</span>
                  </Label>
                  <Input
                    id="customer_phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="08xxxxxxxxxx"
                    className="placeholder:text-sm"
                    aria-invalid={Boolean(errors.customer_phone)}
                    aria-describedby={
                      errors.customer_phone
                        ? "customer_phone-error"
                        : "customer_phone-hint"
                    }
                    {...register("customer_phone")}
                  />
                  {errors.customer_phone?.message ? (
                    <p
                      id="customer_phone-error"
                      role="alert"
                      className="text-xs text-[#9b3d32]"
                    >
                      {errors.customer_phone.message}
                    </p>
                  ) : (
                    <p
                      id="customer_phone-hint"
                      className="text-[0.7rem] text-[#59666c]"
                    >
                      Format aktif Indonesia, contoh 0812 atau +62812.
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-6 space-y-5 border-t pt-5">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="customer_address"
                    className="text-xs font-semibold"
                  >
                    Alamat pengiriman atau pengambilan{" "}
                    <span className="text-[#9b3d32]">*</span>
                  </Label>
                  <Textarea
                    id="customer_address"
                    autoComplete="street-address"
                    required
                    rows={3}
                    placeholder="Jalan, nomor rumah/toko, kecamatan, atau patokan lokasi"
                    className="placeholder:text-sm"
                    aria-invalid={Boolean(errors.customer_address)}
                    aria-describedby={
                      errors.customer_address
                        ? "customer_address-error"
                        : undefined
                    }
                    {...register("customer_address")}
                  />
                  {errors.customer_address?.message && (
                    <p
                      id="customer_address-error"
                      role="alert"
                      className="text-xs text-[#9b3d32]"
                    >
                      {errors.customer_address.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <Label htmlFor="note" className="text-xs font-semibold">
                      Catatan pesanan
                    </Label>
                    <span className="text-[0.7rem] text-[#59666c]">
                      Maks. 300 karakter
                    </span>
                  </div>
                  <Textarea
                    id="note"
                    rows={2}
                    maxLength={300}
                    placeholder="Jam terima, permintaan packing, atau keterangan lain"
                    className="placeholder:text-sm"
                    aria-invalid={Boolean(errors.note)}
                    aria-describedby={errors.note ? "note-error" : undefined}
                    {...register("note")}
                  />
                  {errors.note?.message && (
                    <p
                      id="note-error"
                      role="alert"
                      className="text-xs text-[#9b3d32]"
                    >
                      {errors.note.message}
                    </p>
                  )}
                </div>
              </div>
            </Card>

            <fieldset className="border border-[#d9dedb] bg-white p-5 sm:p-6">
              <legend className="text-xs font-semibold uppercase tracking-wide">
                Metode pembayaran
              </legend>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="flex cursor-pointer items-start gap-3 border border-[#b8c0bd] px-4 py-3 text-sm has-checked:border-[#175c9c]">
                  <input
                    type="radio"
                    value="cod"
                    className="mt-1 accent-[#175c9c]"
                    {...register("payment_method")}
                  />
                  <span>
                    <span className="block font-semibold">COD</span>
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
                    <span className="block font-semibold">Transfer bank</span>
                    <span className="mt-1 block text-xs text-[#59666c]">
                      Instruksi dan upload bukti tersedia setelah order dibuat.
                    </span>
                  </span>
                </label>
              </div>
            </fieldset>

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
                  />{" "}
                  Memproses...
                </>
              ) : (
                <>
                  <PackageCheck aria-hidden="true" size={16} /> Buat pesanan
                </>
              )}
            </Button>
          </form>

          <aside
            aria-labelledby="checkout-summary-heading"
            className="h-fit lg:sticky lg:top-24"
          >
            <Card className="gap-0 border-[#d9dedb] bg-white p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3 border-b border-[#e4e6e2] pb-4">
                <div>
                  <h2
                    id="checkout-summary-heading"
                    className="mt-1 text-base font-semibold text-[#1d252b]"
                  >
                    Ringkasan pesanan
                  </h2>
                  <p className="mt-1 text-xs tabular-nums text-[#59666c]">
                    {totalItems} item dari {items.length} produk
                  </p>
                </div>
              </div>

              <ScrollArea className="mt-2 h-[min(45dvh,22rem)] w-full pr-3">
                <ul className="divide-y divide-[#e4e6e2]">
                  {items.map((item) => (
                    <li
                      key={item.productId}
                      className="flex items-start justify-between gap-4 py-3 text-sm"
                    >
                      <span className="min-w-0">
                        <span className="line-clamp-2 block font-medium leading-snug text-[#1d252b]">
                          {item.name}
                        </span>
                        <span className="mt-1 block text-xs tabular-nums text-[#59666c]">
                          {item.quantity} × {formatCurrency(item.price)}
                        </span>
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums text-[#1d252b]">
                        {formatCurrency(item.price * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
              </ScrollArea>

              <div className="mt-3 space-y-1.5 border-t border-[#d9dedb] pt-4 text-sm">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="font-semibold text-[#1d252b]">
                    Total pembayaran
                  </span>
                  <span className="text-base font-bold tabular-nums text-[#175c9c]">
                    {formatCurrency(totalPrice)}
                  </span>
                </div>
              </div>

              <Link
                href="/#produk"
                className="mt-5 inline-flex min-h-10 w-full items-center justify-center gap-2 border border-[#b8c0bd] bg-white px-4 text-xs font-semibold text-[#1d252b] transition-colors hover:border-[#175c9c] hover:text-[#175c9c]"
              >
                <ArrowLeft aria-hidden="true" size={14} />
                Tambah produk lain
              </Link>
            </Card>
          </aside>
        </div>
      </main>

      <AlertDialog
        open={isConfirmationOpen}
        onOpenChange={(open) => {
          if (!open && isSubmittingOrder) return;
          setIsConfirmationOpen(open);
          if (!open) {
            setPendingCheckout(null);
          }
        }}
      >
        <AlertDialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden border-[#d9dedb] bg-white p-0 sm:max-w-lg">
          <AlertDialogHeader className="shrink-0 border-b border-[#e4e6e2] px-5 py-4 text-left">
            <AlertDialogTitle className="text-lg font-semibold tracking-normal normal-case text-[#1d252b]">
              Konfirmasi transaksi
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs leading-5 text-[#59666c]">
              {pendingCheckout?.payment_method === "transfer"
                ? "Periksa kembali data pemesan dan ringkasan pesanan. Instruksi transfer tersedia setelah pesanan dibuat."
                : "Periksa kembali data pemesan dan ringkasan pesanan sebelum dikirim."}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {pendingCheckout && (
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4 text-sm">
              <dl className="grid gap-2.5 bg-[#f7f8f6] p-3.5 text-xs">
                <div className="flex justify-between gap-4">
                  <dt className="text-[#59666c]">Nama</dt>
                  <dd className="text-right font-semibold text-[#1d252b]">
                    {pendingCheckout.customer_name}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#59666c]">Telepon</dt>
                  <dd className="text-right font-semibold tabular-nums text-[#1d252b]">
                    {pendingCheckout.customer_phone}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#59666c]">Pembayaran</dt>
                  <dd className="text-right font-semibold text-[#1d252b]">
                    {pendingCheckout.payment_method === "cod"
                      ? "COD"
                      : "Transfer bank"}
                  </dd>
                </div>
              </dl>

              {pendingCheckout.payment_method === "transfer" && (
                <p className="border border-[#c17a31] bg-[#fff9ed] px-3 py-2 text-xs font-medium text-[#7b4a1b]">
                  Instruksi transfer dan upload bukti tersedia setelah pesanan
                  dibuat.
                </p>
              )}

              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#59666c]">
                    Pesanan
                  </p>
                  <span className="text-xs tabular-nums text-[#59666c]">
                    {items.reduce((sum, item) => sum + item.quantity, 0)} item
                  </span>
                </div>

                <ul className="mt-2 max-h-48 divide-y divide-[#e4e6e2] overflow-y-auto pr-1">
                  {items.map((item) => (
                    <li
                      key={item.productId}
                      className="flex justify-between gap-4 py-2.5 text-xs"
                    >
                      <span className="min-w-0 text-[#36424a]">
                        <span className="font-semibold tabular-nums text-[#1d252b]">
                          {item.quantity}×
                        </span>{" "}
                        {item.name}
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums text-[#1d252b]">
                        {formatCurrency(item.price * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-3 flex justify-between gap-4 border-t border-[#d9dedb] pt-3 text-sm font-bold text-[#1d252b]">
                  <span>Total sementara</span>
                  <span className="tabular-nums">
                    {formatCurrency(totalPrice)}
                  </span>
                </div>
              </div>
            </div>
          )}

          <AlertDialogFooter className="shrink-0 border-t border-[#e4e6e2] bg-[#fafaf8] px-5 py-3.5">
            <AlertDialogCancel
              disabled={isSubmittingOrder}
              onClick={() => setPendingCheckout(null)}
              className="border-[#b8c0bd] bg-white text-[#1d252b] hover:bg-[#f0f1ee]"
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
