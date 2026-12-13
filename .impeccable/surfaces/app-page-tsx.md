---
version: 1
slug: "app-page-tsx"
primary_target: "app/page.tsx"
related_targets: ["app/cart/page.tsx","app/checkout/page.tsx"]
---

## Scope and visitor mode
Storefront catalog with an embedded guest order summary at `/`, legacy `/cart` redirected to that summary, and checkout at `/checkout`; Operate. Preserve the existing visual system, data, and transaction behavior while keeping catalog and order management together.

## Audience and job
Indonesian-speaking customers browsing the current electronics catalog without signing in. Help them compare real product details and prepare an order confidently.

## Action and task
Search or filter active products, add products, adjust cart quantities within known stock in the adjacent order summary, remove items, review the subtotal, enter checkout details, choose an available payment method, and submit the order.

## Proof, content, and constraints
Use only current product names, descriptions, prices, stock, categories, and supplied product images from Supabase. Preserve existing loading, error, empty, unavailable-stock, validation, cart persistence, and order-submission behavior. Do not invent product facts or make unsupported quality, availability, or delivery claims.

## Chosen direction and memorable moment
Kartu Harga Kios (assigned direction, seed `c4a276d9`): a contemporary local electronics counter expressed through uncoated-paper price cards, ink-like typography, crisp blue actions, and the orderly cadence of a handwritten order note. The warm paper field, charcoal ink, blue action color, and restrained brass accent organize existing product facts; product photography remains the visual proof. First viewport: QuickOrder and its navigation lead into a clear shopping statement, search and category controls, then the active product grid. Visitor path: compare a product's photo, name, category, stock, and price; add it; review the resulting line and totals beside the catalog; confirm the same order in checkout. Signature interaction: adding a product immediately updates the order summary without leaving the catalog. At desktop widths, the catalog leads from the left with the editable order summary alongside on the right; at narrow widths, the summary follows the catalog in reading order. Checkout uses the same paper, ink, rules, numeric hierarchy, and rectangular action language. Keep product facts in consistent scan positions, use real product images rather than invented characters, and use tabular figures for prices and quantities. Motion is brief and restrained, keeps content visible by default, and respects reduced-motion preferences. Honest risk: paper cues must not compete with product photography, price, or the next action. Code-led; no comp round.

## Unresolved decisions
Keep the existing product ordering and category ordering behavior; no new sorting rules or product data are authorized. Checkout fields and payment options remain as currently implemented. The legacy `/cart` route returns visitors to the embedded summary.

## Seed key
`c4a276d9`
