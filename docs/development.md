# Development setup and commands

See [`README.md`](../README.md) for the quick start. This guide lists repository-specific local conventions.

## Environment

The app expects:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` for server-side store provisioning and admin management
- `RESEND_API_KEY` and `RESEND_FROM_EMAIL` for emailing new store owners their generated temporary password

- `APP_BASE_URL` optionally to set the owner login URL included in onboarding email (defaults to `https://libaasonline.com`)
- `ADMIN_PASSWORD` for the root-domain platform admin login (`m.warismahmood@gmail.com`)
- `TENANT_STORE_SLUG` optionally to force a tenant in local development
- `PLATFORM_WHATSAPP_NUMBER` optionally to enable the root-domain platform contact CTA (international digits, without `+`)
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` for authenticated owner product photo uploads. Keep the API secret server-only and set all three in the deployment environment too.

Never put the service-role key, email provider key, or admin password in a public/browser variable or client module. Admin store management requires `SUPABASE_SERVICE_ROLE_KEY` at runtime; creating stores also requires the Resend settings above.

Local Supabase Auth signup is disabled because stores are provisioned through the admin dashboard or CLI. Hosted project Auth settings are separate and must also disable public signup if onboarding is intended to remain admin-managed.

Owner product photos are resized to at most 2400×3000 pixels and encoded as WebP in the browser before upload. The server accepts only WebP uploads up to 3.8 MB, verifies the signed-in owner and current tenant product, uploads to Cloudinary under `libaas-online/<store-slug>`, and records the secure URL in `product_images` through the authenticated Supabase session. Storefront delivery uses Cloudinary automatic format and quality with width-specific 4:5 catalog crops or uncropped detail images.

## Package scripts

Defined in [`package.json`](../package.json):

- `npm run dev`: start the Next.js development server.
- `npm run build`: production build.
- `npm start`: serve a production build.
- `npm run lint`: run ESLint.
- `npm run format`: format repository files with Prettier.
- `npm run format:check`: check formatting.
- `npm run dev:vinext`: start the Cloudflare/Vinext development server on port 3001.
- `npm run build:vinext`: build the Cloudflare Worker and static assets.
- `npm run start:vinext`: preview the built Worker locally.
- `npm run deploy:vinext`: build and deploy the Worker through Cloudflare.

## Cloudflare hosting

`vite.config.ts` configures Next.js compatibility through vinext and Cloudflare's Vite plugin. `cloudflare.config.ts` defines the `libaas-online` Worker and its static asset binding. Build-time prerendering is not enabled, so tenant pages render per request and can use the request host, cookies, and tenant data. No data cache is configured, and image delivery remains with Cloudinary.

The Cloudflare CLI package currently requires Node.js `^22.23.0 || ^24.22.0 || ^26.12.0`; use a supported Node version for Cloudflare CLI commands. Configure the app's environment variables and secrets in the Cloudflare Worker environment before deploying. Keep secret values server-side and out of Git.

Cloudflare initialization does not deploy the app or move the production site. Netlify remains the production host until a Cloudflare Worker deployment is configured, checked, and deliberately switched over. GitHub-based continuous deployment and Cloudflare credentials are separate setup steps.

Do not run verification commands unless the user asks for verification. When asked, choose the narrowest command that covers the change.

## Tenant testing

- Start the development server and visit `http://{slug}.localhost:3000` to exercise subdomain mode where the local browser/network supports it.
- Alternatively set `TENANT_STORE_SLUG={slug}` and use `http://localhost:3000` to force a tenant.
- Use an unset override when checking actual host parsing.

The exact host mapping and tenant headers are documented in [Tenant routing](tenant-routing.md).
