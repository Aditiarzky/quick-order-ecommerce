---
version: 1
slug: "admin-products-page-tsx"
primary_target: "app/admin/products/page.tsx"
related_targets:
  - "app/admin/products/new/page.tsx"
  - "app/admin/products/[id]/page.tsx"
  - "features/admin/AdminProducts.tsx"
  - "features/admin/AdminProductForm.tsx"
  - "features/admin/ProductImageUploader.tsx"
---

## Scope and visitor mode

Admin product catalog and create/edit forms at `/admin/products`; Operate. The administrator maintains the public catalog and stock.

## Audience and job

Indonesian-speaking store administrators. Help them locate a product, understand its category, price, stock and active state, then make a safe change.

## Action and task

Search by product name, filter by category and active state, page through results, edit a product, toggle availability, or attempt permanent deletion with a clear order-history safeguard. Create and edit forms validate product details and allow an optional signed image upload, preview, replacement, or removal.

## Proof, content, and constraints

Use the database as the source for product data and permissions. Only admins may mutate products or request Cloudinary signatures/deletions. Keep Cloudinary secrets server-side. Products with order-item references cannot be permanently deleted; offer deactivation and preserve the order snapshots. Upload JPG, PNG, or WebP up to 2 MB. New assets go to `quickorder/products`; legacy seed assets in `my-app-folder` are also eligible for cleanup, as explicitly confirmed for this increment.

## Chosen direction

Extend the established QuickOrder admin/storefront system: warm near-white canvas, crisp gray rules, deep blue actions, precise tables, and compact labels. Keep the first viewport task-focused: page heading and add action, search and filters, then the product table. The form keeps related fields together and gives the image preview a clear, quiet place beside the upload controls. Signature interaction: upload a validated image directly with a short-lived server signature, preview it immediately, and persist its URL/public ID only when the product form is saved. Motion stays restrained and respects reduced-motion preferences.
