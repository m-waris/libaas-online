# Routes, API, and workflows

For the route file map, see [Project structure](project-structure.md). For how requests acquire tenant context, see [Tenant routing](tenant-routing.md).

## Page routes

| Route                 | Behavior                                                                                                                                                                                                                                                         |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                   | On configured root domains, shows the public platform landing page. On tenant subdomains, wraps the catalog in the shared store shell and supports product search via `?q=...` and stock filters via `?filter=all`, `?filter=instock`, and `?filter=outofstock`. |
| `/products/[id]`      | Loads the active product by ID within the resolved tenant, then renders its images, description, price, stock state, and variant selector.                                                                                                                       |
| `/cart`               | Loads the tenant record and renders cart contents from the browser cart context.                                                                                                                                                                                 |
| `/checkout`           | Loads the tenant record and renders customer details plus a cart preview.                                                                                                                                                                                        |
| `/login`              | Shows admin login and a store-owner portal on root domains; the owner portal checks the submitted slug against active public stores and sends valid stores to the selected store host before authentication. Unknown/unavailable stores show an error. Tenant hosts show store-owner email/password login. Authenticated admins and owners go to `/dashboard`.         |
| `/dashboard`          | Shows platform store totals and recent stores on the root domain; on a tenant host, shows the owner's catalog and order summary with links to products and orders.                                                                                               |
| `/dashboard/stores`   | Admin-only store list, create, edit, and enable/disable page.                                                                                                                                                                                                    |
| `/dashboard/products` | Requires an authenticated owner and a tenant slug matching the owner's store. Displays products and variants and supports creation, stock edits, and visibility toggles.                                                                                         |
| `/dashboard/orders`   | Requires an authenticated owner and matching tenant. Displays up to 100 recent orders with customer details and supports owner-authorized status changes.                                                                                                        |

Storefront/cart/checkout/product routes are tenant-scoped. Login and dashboard behavior also depends on the tenant subdomain. Dashboard pages verify the authenticated owner and matching tenant slug before querying. Order updates use the authenticated owner session and RLS. The UI offers pending → confirmed/cancelled, confirmed → shipped/cancelled, and shipped → delivered/cancelled. Customer WhatsApp links use the order phone and a prefilled message; opening WhatsApp does not change order state.

The shared tenant header appears on catalog, product, cart, and checkout pages. Its search form submits a GET request to the tenant catalog; availability filters use `?filter=instock` and `?filter=outofstock`, with a mobile bottom sheet. Cart count hydrates from local browser storage.

## `POST /api/checkout`

The checkout form sends JSON to [`app/api/checkout/route.ts`](../app/api/checkout/route.ts):

```json
{
  "store_slug": "rifah",
  "customer_name": "Customer Name",
  "customer_phone": "...",
  "customer_address": "...",
  "notes": "optional",
  "items": [{ "variant_id": "uuid", "quantity": 2 }]
}
```

The handler caps the request body at 16 KiB, accepts at most 30 distinct variants and 100 units per variant, validates UUIDs and customer field lengths, looks up the store through the safe `storefront_stores` view, and invokes `create_order_with_items`. It returns `{ "success": true, "order": ..., "items": [...] }` on success. It returns 400 for invalid input, 404 for an unknown store, 409 when inventory/order validation fails, 413 for an oversized request, and a generic 500 for unexpected failures. Durable rate limiting must be configured at the deployment/API gateway layer; there is no distributed application rate limiter in this repository yet.

The API uses the public/publishable key. It does not trust the cart's displayed prices: the database function recalculates prices from the selected variants and product base prices, checks that each item is active and belongs to the requested store, conditionally decrements stock, and creates a pending order and order items. See [Supabase and data security](supabase-and-data-security.md).

## Customer purchase flow

1. Catalog and product detail pages read active products for the current store.
2. Variant selection adds a variant ID and quantity to the cart context, persisted in `localStorage`.
3. Cart/checkout resolve product data for display using the public Supabase client.
4. Checkout posts contact details and selected variant IDs to the API.
5. The database RPC validates and writes the order transactionally; the browser cart is cleared after successful submission.

The client-side cart and order preview are convenience UI. The database RPC is authoritative for price and stock at purchase time. Checkout asks for city and full delivery address separately, then stores them together as labeled lines in the existing `customer_address` field; the API/schema contract has not changed. The displayed COD total is the item subtotal; delivery charges are not included or calculated by the current schema/API.

## Platform admin workflow

The public root landing page links to `/login`. There, platform admin sign-in authenticates the configured admin email (`m.warismahmood@gmail.com`) against the server-only `ADMIN_PASSWORD`; a signed-in admin is redirected to `/dashboard`. An HttpOnly signed cookie protects `/dashboard/stores`. The store-owner portal checks a submitted slug against `storefront_stores` using the publishable client; only an active store proceeds to `<slug>.libaasonline.store/login`, while missing stores show an error and stay on the root login page. Supabase Auth then establishes the host-scoped session before redirecting successful owners to `/dashboard`. Server actions use the service-role client to create an owner Auth user and store, update store name/slug, and enable or disable a store. Store creation opens from the stores card in a dialog with store name, editable auto-generated slug, owner email, and phone. It creates a cryptographically random temporary password and renders transactional email content through the shared rounded brand layout in [`lib/email-templates.ts`](../lib/email-templates.ts) and sends through Resend using `RESEND_FROM_EMAIL`. The same layout is defined for order booking and store disabling. Configure server-only `RESEND_API_KEY` and `RESEND_FROM_EMAIL`; failed email delivery removes the newly created store and auth user. Disabled stores are omitted from public store lookup, order inserts are rejected by a database trigger, and owner dashboard access clears the session and displays a disabled-store message on login.

## Owner product workflow

The login page authenticates with Supabase Auth. It redirects only when the current user owns the tenant store. A stale session for another tenant is recoverable through a client-side sign-out, which can update the browser cookies. The dashboard checks the authenticated user, loads their store, and requires that its slug matches the tenant slug. Product and variant writes use the browser session and rely on RLS to enforce ownership.

## `POST /api/owner/product-images`

The authenticated owner product dashboard sends `multipart/form-data` with `product_id` and an optimized WebP `file`. The handler verifies the signed-in user with Supabase Auth, resolves the store from the current tenant header and owner row, checks the product belongs to that store, limits products to eight images, and rejects files above 3.8 MB or without a WebP signature. It signs a Cloudinary upload using server-only credentials and places the asset in `libaas-online/<store-slug>`. The same authenticated Supabase session inserts the returned secure URL into `product_images`, so existing RLS remains the data authorization boundary. Success returns `{ "image": { "id", "product_id", "url", "sort_order" } }`; invalid files return 400/413/415, missing auth returns 401, tenant/product mismatch returns 403/404, configuration errors return 503, and upload/database failures return a generic error. Failed database inserts trigger best-effort deletion of the just-uploaded Cloudinary asset. No schema or service-role changes are required.

Document new endpoints here with method, path, payload, response shape, error behavior, tenant requirements, and where validation/authorization occurs.
