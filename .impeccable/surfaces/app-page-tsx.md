---
version: 1
slug: "app-page-tsx"
primary_target: "app/page.tsx"
related_targets: ["app/cart/page.tsx"]
---

## Scope and visitor mode
Storefront catalog at `/` and guest cart at `/cart`; Operate. The visitor is choosing products and managing an order before checkout.

## Audience and job
Indonesian-speaking customers browsing the seeded electronics catalog without signing in. Help them find products and compare the actual price and available stock.

## Action and task
Search or filter active products, add products to the cart, adjust quantities within known stock, remove items, review the total, and continue toward checkout.

## Proof, content, and constraints
Use only current product names, descriptions, prices, stock, categories, and supplied product images from Supabase. Show errors, loading, empty, and unavailable-stock states. Keep purchase-critical facts visible; do not make unsupported quality or delivery claims.

## Chosen direction and memorable moment
Japanese Electronics Catalog (user-selected model-pick, direction seed `bf504006`): a precise catalog with product photography, aligned price and stock, a calm search/category rail, and direct add controls. The memorable moment is seeing the order summary update immediately when a product is added. Code-led; no comp round. First viewport: brand/navigation and cart count above search and category filters, then the active product grid. Signature interaction: adding an item updates its cart count and total without leaving the catalog. Motion grammar: restrained, brief state transitions only; respect reduced motion and keep content visible by default.

## Unresolved decisions
Checkout behavior in this increment: use an explicitly labeled placeholder until QO-04 implements checkout. Exact category ordering and product sort order are not specified; use a stable, understandable default.

## Seed key
`bf504006`
