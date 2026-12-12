import { Suspense } from "react";
import { StorefrontHeader } from "@/features/cart/StorefrontHeader";
import { OrderConfirmationPage } from "@/features/orders/OrderConfirmationPage";

export default function OrderPage(props: PageProps<"/order/[code]">) {
  return (
    <Suspense fallback={<OrderLoading />}>
      {props.params.then(({ code }) => (
        <OrderConfirmationPage code={code} />
      ))}
    </Suspense>
  );
}

function OrderLoading() {
  return (
    <div
      data-storefront
      className="min-h-screen bg-[#fafaf8] text-[#1d252b]"
    >
      <StorefrontHeader />
      <main className="mx-auto max-w-[900px] px-4 py-12 sm:px-8">
        <p className="text-sm text-[#59666c]" aria-live="polite">
          Memuat detail pesanan...
        </p>
      </main>
    </div>
  );
}
