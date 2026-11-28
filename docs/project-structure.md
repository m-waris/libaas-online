# Project structure

Use this map to locate implementation. For route behavior, see [API and workflows](api-and-workflows.md); for tenant headers, see [Tenant routing](tenant-routing.md).

## App routes

| Path                        | File                                    | Role                                                                                         |
| --------------------------- | --------------------------------------- | -------------------------------------------------------------------------------------------- |
| `/`                         | `app/page.tsx`                          | Public platform landing page on root domains or tenant catalog with search and stock filters |
| `/products/[id]`            | `app/products/[id]/page.tsx`            | Tenant-scoped product details and variant selector                                           |
| `/cart`                     | `app/cart/page.tsx`                     | Loads tenant and renders client cart                                                         |
| `/checkout`                 | `app/checkout/page.tsx`                 | Loads tenant and renders checkout form                                                       |
| `/api/checkout`             | `app/api/checkout/route.ts`             | POST endpoint for order submission                                                           |
| `/api/owner/product-images` | `app/api/owner/product-images/route.ts` | Authenticated tenant-owner image upload and product image record creation                    |
| `/login`                    | `app/login/page.tsx`                    | Root admin login and store-owner portal, or tenant owner login                               |
| `/dashboard`                | `app/dashboard/page.tsx`                | Host-aware admin overview or authenticated store-owner overview                              |
| `/dashboard/stores`         | `app/dashboard/stores/page.tsx`         | Platform admin store management                                                              |
| `/api/auth/disabled`        | `app/api/auth/disabled/route.ts`        | Clears the owner session for a disabled store                                                |
| `/dashboard/products`       | `app/dashboard/products/page.tsx`       | Authenticated owner product, stock, and visibility dashboard                                 |
| `/dashboard/orders`         | `app/dashboard/orders/page.tsx`         | Authenticated owner orders and status management                                             |

`app/layout.tsx` is the root layout and wraps route content with `CartProvider`. `app/globals.css` contains global styles and the shared neutral storefront tokens. Tenant catalog, product, cart, and checkout pages use `StorefrontShell`; owner routes and platform administration stay outside that shell.

## Shared code

- `lib/email-templates.ts`: shared branded transactional email layout and templates for store creation, order booking, and store disabling.
- `components/storefront/`: tenant-aware shell/header, mobile catalog filter sheet, interactive product gallery, cart context/views with responsive item/summary layout, variant selector, and checkout form.
- `lib/cloudinary-image.ts`: Cloudinary delivery URL transformations for optimized catalog crops and product detail images; leaves other HTTPS image sources untouched.
- `lib/format-currency.ts`: shared customer-facing PKR formatter.
- `components/owner/`: root store-owner portal slug lookup and host navigation, tenant login form, shared store-branded admin shell, product/inventory table with create/edit/variant dialogs, and order-management dashboard.
- `components/admin/store-create-dialog.tsx`: platform admin store creation dialog with editable slug autofill.
- `app/api/owner/product-images/route.ts`: validates tenant-owner access, signs bounded WebP uploads to Cloudinary, and writes image records through the authenticated Supabase client.
- `components/ui/`: once-only reveal and fine-pointer tilt primitives, a shared light-stroke Lucide icon wrapper, and the app-wide success/error/info toast provider; CSS-only theme, glow, and responsive treatments remain in `app/globals.css`.
- `lib/queries/index.ts`: public storefront store/product queries and their result types.
- `lib/storefront-theme.ts`: validates safe public logo URLs and theme accent values for storefront rendering.
- `lib/supabase/client.ts`: browser Supabase client.
- `lib/supabase/server.ts`: cookie-backed server Supabase client.
- `lib/supabase/middleware.ts`: Supabase session refresh used by `proxy.ts`.
- `lib/types/index.ts`: shared type definitions; check usage before extending it.
- `proxy.ts`: tenant hostname resolution and request context headers.
- `scripts/create-store.mjs`: command-line store/owner bootstrap.
- `app/admin/actions.ts`, `lib/admin-auth.ts`, `lib/supabase/admin.ts`: server-side admin auth and privileged store operations.
- `supabase/migrations/`: schema, policies, and checkout RPC migrations.
- `supabase/migrations/20261127150000_store_phone.sql`: store owner contact phone field.

## Where changes usually belong

- New URL page or route handler: `app/` using App Router file conventions.
- Reusable UI: the relevant `components/owner/` or `components/storefront/` area.
- Storefront read logic: `lib/queries/`.
- Authenticated browser/server Supabase access: `lib/supabase/`.
- Schema, policy, or database function change: a new migration under `supabase/migrations/` following repository/CLI conventions.
- Host-to-tenant behavior: `proxy.ts` and `docs/tenant-routing.md`.

Update this map when adding, removing, or moving architectural building blocks.
