"use client";

import { useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { AppIcon } from "../ui/app-icon";

export function StoreCreateDialog({
  action,
}: {
  action: (formData: FormData) => void | Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);

  function updateSlug(value: string) {
    if (!slugEdited) {
      setSlug(
        value
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "")
          .slice(0, 63),
      );
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2.5 text-sm text-white"
      >
        <AppIcon icon={Plus} size={17} />
        Create store
      </button>
      <dialog
        ref={dialog}
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current?.close();
        }}
        className="m-auto w-[min(92vw,38rem)] rounded-2xl bg-white p-0 text-zinc-900 shadow-2xl backdrop:bg-black/40"
      >
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-5">
          <div>
            <h2 className="font-serif text-2xl">Create a store</h2>
            <p className="mt-1 text-sm text-zinc-500">Owner access details will be emailed after setup.</p>
          </div>
          <button type="button" aria-label="Close" onClick={() => dialog.current?.close()} className="rounded-lg p-2 hover:bg-zinc-100">
            <AppIcon icon={X} size={18} />
          </button>
        </div>
        <form action={action} className="grid gap-4 p-6 sm:grid-cols-2">
          <label className="text-sm sm:col-span-2">
            Store name
            <input required name="name" onChange={(event) => updateSlug(event.target.value)} className="mt-1 block w-full rounded-lg border p-2.5" />
          </label>
          <label className="text-sm sm:col-span-2">
            Store slug
            <input required name="slug" value={slug} onChange={(event) => { setSlugEdited(true); setSlug(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "")); }} pattern="[a-z0-9]+([a-z0-9-]*[a-z0-9])?" minLength={2} maxLength={63} className="mt-1 block w-full rounded-lg border p-2.5" />
            <span className="mt-1 block text-xs text-zinc-500">Used in the store’s web address. You can edit it.</span>
          </label>
          <label className="text-sm">
            Owner email
            <input required type="email" name="email" autoComplete="email" className="mt-1 block w-full rounded-lg border p-2.5" />
          </label>
          <label className="text-sm">
            Phone number
            <input required type="tel" name="phone" autoComplete="tel" maxLength={40} className="mt-1 block w-full rounded-lg border p-2.5" />
          </label>
          <p className="rounded-lg bg-zinc-50 p-3 text-xs leading-5 text-zinc-600 sm:col-span-2">A secure temporary password will be generated and sent to the owner’s email.</p>
          <button className="inline-flex items-center justify-center gap-2 rounded-lg bg-zinc-900 px-4 py-2.5 text-sm text-white sm:col-span-2">
            <AppIcon icon={Plus} size={16} /> Create store and send access email
          </button>
        </form>
      </dialog>
    </>
  );
}
