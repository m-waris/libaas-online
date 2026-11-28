"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  isAdminAuthenticated,
  signInAdmin,
  signOutAdmin,
} from "../../lib/admin-auth";
import { createAdminClient } from "../../lib/supabase/admin";
import { emailTemplates } from "../../lib/email-templates";

export async function adminLogin(formData: FormData) {
  const ok = await signInAdmin(
    String(formData.get("email") ?? ""),
    String(formData.get("password") ?? ""),
  );
  if (!ok) redirect("/login?error=admin");
  redirect("/dashboard");
}

export async function adminLogout() {
  await signOutAdmin();
  redirect("/login?signedOut=1");
}

export async function createStore(formData: FormData) {
  if (!(await isAdminAuthenticated())) redirect("/login");
  const slug = String(formData.get("slug") ?? "")
    .trim()
    .toLowerCase();
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim();
  if (
    !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(slug) ||
    slug.length < 2 ||
    !name ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !phone ||
    phone.length > 40
  ) {
    redirect("/dashboard/stores?error=invalid");
  }
  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL) {
    redirect("/dashboard/stores?error=email-config");
  }
  const password = randomBytes(24).toString("base64url");
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { role: "store_owner", created_via: "admin" },
    app_metadata: { role: "store_owner" },
  });
  if (error || !data.user) redirect("/dashboard/stores?error=owner");
  const { error: storeError } = await admin
    .from("stores")
    .insert({ slug, name, phone, owner_id: data.user.id });
  if (storeError) {
    await admin.auth.admin.deleteUser(data.user.id);
    redirect("/dashboard/stores?error=store");
  }
  const appUrl = (process.env.APP_BASE_URL || process.env.NEXT_PUBLIC_APP_URL || "https://libaasonline.store").replace(/\/$/, "");
  const storeUrl = `https://${slug}.libaasonline.store`;
  const emailContent = emailTemplates.newStore({
    storeName: name,
    storeUrl,
    loginUrl: `${appUrl}/login`,
    email,
    temporaryPassword: password,
  });
  let emailSent = false;
  try {
    const emailResponse = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.RESEND_FROM_EMAIL,
      to: [email],
      ...emailContent,
    }),
    });
    emailSent = emailResponse.ok;
  } catch {
    emailSent = false;
  }
  if (!emailSent) {
    await admin.from("stores").delete().eq("owner_id", data.user.id);
    await admin.auth.admin.deleteUser(data.user.id);
    redirect("/dashboard/stores?error=email");
  }
  revalidatePath("/dashboard/stores");
  redirect("/dashboard/stores?created=1");
}

export async function updateStore(formData: FormData) {
  if (!(await isAdminAuthenticated())) redirect("/login");
  const id = String(formData.get("id") ?? "");
  const slug = String(formData.get("slug") ?? "")
    .trim()
    .toLowerCase();
  const name = String(formData.get("name") ?? "").trim();
  const active = String(formData.get("is_active")) === "true";
  if (
    !id ||
    !name ||
    !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(slug) ||
    slug.length < 2
  )
    redirect("/dashboard/stores?error=invalid");
  const admin = createAdminClient();
  const { error } = await admin
    .from("stores")
    .update({ slug, name, is_active: active })
    .eq("id", id);
  if (error) redirect("/dashboard/stores?error=store");
  revalidatePath("/dashboard/stores");
  redirect("/dashboard/stores?updated=1");
}
