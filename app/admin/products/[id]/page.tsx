import { Suspense } from "react";
import { AdminProductForm } from "@/features/admin/AdminProductForm";

export default function EditAdminProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<ProductFormFallback />}>
      <EditProduct params={params} />
    </Suspense>
  );
}

async function EditProduct({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AdminProductForm productId={id} />;
}

function ProductFormFallback() {
  return (
    <main className="mx-auto max-w-[1000px] px-4 py-8 sm:px-8 lg:px-12">
      <p className="text-sm text-[#59666c]" aria-live="polite">
        Memuat formulir produk...
      </p>
    </main>
  );
}
