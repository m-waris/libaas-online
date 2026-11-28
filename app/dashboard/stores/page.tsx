import { redirect } from "next/navigation";
import Link from "next/link";
import { Check, LayoutDashboard, LogOut, Store } from "lucide-react";
import { AppIcon } from "../../../components/ui/app-icon";
import { StoreCreateDialog } from "../../../components/admin/store-create-dialog";
import { isAdminAuthenticated } from "../../../lib/admin-auth";
import { createAdminClient } from "../../../lib/supabase/admin";
import { createStore, adminLogout, updateStore } from "../../admin/actions";
import { ToastNotice } from "../../../components/ui/toast-notice";

export const dynamic = "force-dynamic";

export default async function StoresAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; created?: string; updated?: string }>;
}) {
  if (!(await isAdminAuthenticated())) redirect("/login");
  const params = await searchParams;
  const admin = createAdminClient();
  const { data: stores, error } = await admin
    .from("stores")
    .select("id, slug, name, phone, owner_id, is_active, created_at")
    .order("created_at", { ascending: false });
  if (error) {
    const missingPhoneColumn =
      (error.code === "42703" || error.code === "PGRST204") &&
      error.message.toLowerCase().includes("phone");
    console.error(
      "Failed to load stores from Supabase:",
      JSON.stringify({ code: error.code, message: error.message }),
    );
    throw new Error(
      missingPhoneColumn
        ? "Unable to load stores because the phone column is missing. Apply supabase/migrations/20261127150000_store_phone.sql to the connected Supabase database, then reload this page."
        : `Unable to load stores from Supabase (${error.code || "unknown error"}): ${error.message || "No error details returned."}`,
    );
  }
  const rows = await Promise.all(
    (stores ?? []).map(async (store) => {
      const { data } = await admin.auth.admin.getUserById(store.owner_id);
      return { ...store, email: data.user?.email ?? "Unknown owner" };
    }),
  );
  const messages: Record<string, string> = {
    invalid:
      "Check the store name, slug, owner email, and phone number.",
    "email-config": "Store email delivery is not configured. Add RESEND_API_KEY and RESEND_FROM_EMAIL.",
    email: "The store could not be created because the access email could not be sent. Check email delivery settings and try again.",
    owner:
      "Could not create the owner account. Check whether that email is already in use.",
    store: "Could not save the store. The slug may already be in use.",
    created: "Store created. Temporary login details were emailed to the owner.",
    updated: "Store updated.",
  };
  const feedbackKey = params.error ?? params.created ?? params.updated;
  const feedback = feedbackKey ? messages[feedbackKey] : undefined;
  return (
    <main className="admin-stores-page min-h-screen bg-[#f7f5f1] px-5 py-8 text-zinc-900">
      <ToastNotice
        message={feedback}
        kind={params.error ? "error" : "success"}
      />
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm uppercase tracking-widest text-zinc-500">
              <span className="inline-flex items-center gap-2">
                <AppIcon icon={Store} size={16} />
                Libaas Online
              </span>
            </p>
            <h1 className="mt-1 font-serif text-3xl">Store administration</h1>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 px-4 py-2 text-sm"
            >
              <AppIcon icon={LayoutDashboard} size={15} />
              Dashboard
            </Link>
            <form action={adminLogout}>
              <button className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 px-4 py-2 text-sm">
                <AppIcon icon={LogOut} size={15} />
                Sign out
              </button>
            </form>
          </div>
        </header>
        {params.error || params.created || params.updated ? (
          <p role="status" className="mb-5 rounded-lg bg-white p-3 text-sm">
            {messages[params.error ?? params.created ?? params.updated ?? ""]}
          </p>
        ) : null}
        <section className="rounded-2xl bg-white p-6 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
            <h2 className="inline-flex items-center gap-2 font-serif text-2xl">
              <AppIcon icon={Store} size={20} />
              Stores{" "}
              <span className="font-sans text-base text-zinc-500">
                ({rows.length})
              </span>
            </h2>
            <StoreCreateDialog action={createStore} />
          </div>
          {rows.length ? (
            <div className="space-y-4">
              {rows.map((store) => (
                <form
                  action={updateStore}
                  key={store.id}
                  className="grid gap-3 rounded-xl border border-zinc-200 p-4 sm:grid-cols-2 lg:grid-cols-6 lg:items-end"
                >
                  <input type="hidden" name="id" value={store.id} />
                  <label className="text-xs text-zinc-500">
                    Store name
                    <input
                      required
                      name="name"
                      defaultValue={store.name}
                      className="mt-1 block w-full rounded-lg border p-2 text-sm text-zinc-900"
                    />
                  </label>
                  <label className="text-xs text-zinc-500">
                    Slug
                    <input
                      required
                      name="slug"
                      defaultValue={store.slug}
                      minLength={2}
                      maxLength={63}
                      className="mt-1 block w-full rounded-lg border p-2 text-sm text-zinc-900"
                    />
                  </label>
                  <div className="text-xs text-zinc-500">
                    Owner email
                    <p className="mt-2 text-sm text-zinc-900">{store.email}</p>
                  </div>
                  <div className="text-xs text-zinc-500">
                    Phone number
                    <p className="mt-2 text-sm text-zinc-900">{store.phone || "—"}</p>
                  </div>
                  <div className="text-xs text-zinc-500">
                    Storefront
                    <p className="mt-2 text-sm text-zinc-900">
                      {store.slug}.libaasonline.com
                    </p>
                  </div>
                  <label className="text-sm">
                    <span className="sr-only">Store status</span>
                    <select
                      name="is_active"
                      defaultValue={String(store.is_active)}
                      className="w-full rounded-lg border p-2"
                    >
                      <option value="true">Enabled</option>
                      <option value="false">Disabled</option>
                    </select>
                  </label>
                  <button className="inline-flex items-center justify-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm text-white">
                    <AppIcon icon={Check} size={15} />
                    Save
                  </button>
                </form>
              ))}
            </div>
          ) : (
            <p className="text-sm text-zinc-500">No stores yet.</p>
          )}
        </section>
      </div>
    </main>
  );
}
