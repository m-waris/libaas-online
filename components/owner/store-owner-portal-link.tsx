"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, Store } from "lucide-react";
import { createClient } from "../../lib/supabase/client";
import { AppIcon } from "../ui/app-icon";
import { useToast } from "../ui/toast-provider";

export function StoreOwnerPortalLink() {
  const [slug, setSlug] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isCheckingStore, setIsCheckingStore] = useState(false);
  const { notify } = useToast();

  async function openStoreLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isCheckingStore) return;

    const normalizedSlug = slug.trim().toLowerCase();

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalizedSlug)) {
      const message =
        "Enter your store address, using letters, numbers, and hyphens.";
      setError(message);
      notify(message, "error");
      return;
    }

    const current = new URL(window.location.href);
    const hostname = current.hostname;
    let storeHost: string;

    if (hostname === "localhost" || hostname === "127.0.0.1") {
      storeHost = `${normalizedSlug}.${hostname}${current.port ? `:${current.port}` : ""}`;
    } else if (
      hostname === "libaasonline.com" ||
      hostname === "www.libaasonline.com"
    ) {
      storeHost = `${normalizedSlug}.libaasonline.com`;
    } else if (
      hostname === "libaasonline.store" ||
      hostname === "www.libaasonline.store"
    ) {
      storeHost = `${normalizedSlug}.libaasonline.store`;
    } else if (hostname === "libaasonline.netlify.app") {
      storeHost = `${normalizedSlug}.libaasonline.netlify.app`;
    } else {
      const message = "Open the main Libaas Online site to choose your store.";
      setError(message);
      notify(message, "error");
      return;
    }

    setIsCheckingStore(true);

    try {
      const supabase = createClient();
      const { data: store, error: lookupError } = await supabase
        .from("storefront_stores")
        .select("slug")
        .eq("slug", normalizedSlug)
        .maybeSingle<{ slug: string }>();

      if (lookupError) {
        const message = "We couldn't check that store. Please try again.";
        setError(message);
        notify(message, "error");
        return;
      }

      if (!store) {
        const message = "That store does not exist. Please contact the admin.";
        setError(message);
        notify(message, "error");
        return;
      }

      window.location.assign(`${current.protocol}//${storeHost}/login`);
    } catch {
      const message = "We couldn't check that store. Please try again.";
      setError(message);
      notify(message, "error");
    } finally {
      setIsCheckingStore(false);
    }
  }

  return (
    <form onSubmit={openStoreLogin} className="root-login__form">
      <label className="block text-sm font-medium text-zinc-700">
        <span className="inline-flex items-center gap-2">
          <AppIcon icon={Store} size={16} />
          Store slug
        </span>
        <div className="mt-2 flex overflow-hidden rounded-xl border border-zinc-300 bg-zinc-50">
          <input
            required
            value={slug}
            onChange={(event) => {
              setSlug(event.target.value);
              setError(null);
            }}
            autoCapitalize="none"
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent px-3 py-2 outline-none"
            placeholder="your-store"
            aria-describedby={
              error ? "store-login-help store-login-error" : "store-login-help"
            }
            aria-invalid={Boolean(error)}
          />
        </div>
      </label>
      <p id="store-login-help" className="text-xs text-zinc-500">
        For example, “noor” opens noor.libaasonline.store.
      </p>
      {error ? (
        <p id="store-login-error" role="alert" className="text-sm text-red-700">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={isCheckingStore}
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-900 transition hover:bg-zinc-100 disabled:cursor-wait disabled:opacity-60"
      >
        {isCheckingStore ? "Checking store…" : "Continue to store login"}
        <AppIcon icon={ArrowRight} size={17} />
      </button>
    </form>
  );
}
