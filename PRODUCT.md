# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- Customers browsing the public storefront and ordering without creating an account.
- Store administrators managing orders and the product catalog.

## Product Purpose

QuickOrder provides an Indonesian-language storefront for customers to browse products, manage a cart, and place guest orders, alongside an authenticated area for administrators to manage store operations.

## Positioning

No differentiating mechanism or market claim has been established.

## Capabilities and Constraints

- Customers can order without signing in; administrators use authenticated access.
- Product stock and order totals must remain accurate, and guest access must not expose other customers' order data.
- The application must work on mobile and desktop.
- The repository uses Next.js 16 with the App Router at the project root.

## Evidence on Hand

- `REQUIREMENTS.md` defines the product workflows, constraints, and acceptance criteria.
- The Supabase migration contains the initial product catalog and Cloudinary image URLs.
- No separate product logo, brand guide, customer proof, or differentiating claim has been established.

## Product Principles

- Let customers browse and order without requiring an account.
- Treat database stock and prices as authoritative.
- Keep customer order details private.
- Support the storefront and admin workflows across mobile and desktop.
