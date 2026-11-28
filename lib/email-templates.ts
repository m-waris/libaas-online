export type EmailTemplate<T> = (data: T) => {
  subject: string;
  text: string;
  html: string;
};

type EmailSection = { label: string; content: string };

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]!);
}

function section(label: string, content: string): EmailSection {
  return { label, content };
}

function renderEmail({
  eyebrow,
  heading,
  intro,
  sections,
  ctaLabel = "VISIT LIBAAS ONLINE",
  ctaUrl = "https://libaasonline.store",
  note,
}: {
  eyebrow: string;
  heading: string;
  intro: string;
  sections: EmailSection[];
  ctaLabel?: string;
  ctaUrl?: string;
  note?: string;
}) {
  const safeCtaUrl = escapeHtml(ctaUrl);
  const cards = sections
    .map(
      ({ label, content }) => `<tr><td style="padding-top:8px;padding-right:32px;padding-bottom:8px;padding-left:32px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#fbf8f3" style="width:100%;background-color:#fbf8f3;border:1px solid #e7e0d7;border-radius:14px"><tr><td style="padding-top:18px;padding-right:20px;padding-bottom:18px;padding-left:20px"><p style="margin:0;font-size:10px;line-height:16px;color:#716960;letter-spacing:1.3px">${escapeHtml(label.toUpperCase())}</p><p style="margin-top:5px;margin-right:0;margin-bottom:0;margin-left:0;font-size:14px;line-height:23px;color:#25211e">${content}</p></td></tr></table></td></tr>`,
    )
    .join("");

  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><meta http-equiv="X-UA-Compatible" content="IE=edge"><title>Libaas Online</title></head><body style="margin:0;padding:0;background-color:#f7f5f1;font-family:Arial,Helvetica,sans-serif;color:#25211e"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f7f5f1" style="width:100%;background-color:#f7f5f1"><tr><td align="center" style="padding-top:32px;padding-right:16px;padding-bottom:32px;padding-left:16px"><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:#ffffff;border:1px solid #e7e0d7;border-radius:20px;overflow:hidden"><tr><td style="padding-top:26px;padding-right:32px;padding-bottom:22px;padding-left:32px;border-bottom:1px solid #e7e0d7"><p style="margin:0;font-family:Georgia,serif;font-size:23px;line-height:30px;color:#211d1a;letter-spacing:1px">LIBAAS ONLINE</p><p style="margin-top:5px;margin-right:0;margin-bottom:0;margin-left:0;font-size:11px;line-height:17px;color:#716960;letter-spacing:1.5px">A STOREFRONT THAT FEELS LIKE YOURS</p></td></tr><tr><td style="padding-top:34px;padding-right:32px;padding-bottom:12px;padding-left:32px"><p style="margin:0;font-size:11px;line-height:17px;color:#716960;letter-spacing:1.5px">${escapeHtml(eyebrow.toUpperCase())}</p><h1 style="margin-top:10px;margin-right:0;margin-bottom:12px;margin-left:0;font-family:Georgia,serif;font-size:32px;line-height:39px;font-weight:normal;color:#211d1a">${escapeHtml(heading)}</h1><p style="margin:0;font-size:15px;line-height:25px;color:#716960">${escapeHtml(intro)}</p></td></tr>${cards}<tr><td style="padding-top:20px;padding-right:32px;padding-bottom:28px;padding-left:32px"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#39332e" style="background-color:#39332e;border-radius:12px"><a href="${safeCtaUrl}" style="display:inline-block;padding-top:13px;padding-right:22px;padding-bottom:13px;padding-left:22px;font-size:13px;line-height:18px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:12px">${escapeHtml(ctaLabel)}</a></td></tr></table></td></tr><tr><td style="padding-top:18px;padding-right:32px;padding-bottom:20px;padding-left:32px;background-color:#f7f5f1;border-top:1px solid #e7e0d7"><p style="margin:0;font-size:12px;line-height:20px;color:#716960">Need a hand? Reply to this email and our support team will help.</p><p style="margin-top:10px;margin-right:0;margin-bottom:0;margin-left:0;font-family:Georgia,serif;font-size:14px;line-height:20px;color:#39332e">Libaas Online · Made for independent stores</p>${note ? `<p style="margin-top:10px;margin-right:0;margin-bottom:0;margin-left:0;font-size:10px;line-height:16px;color:#716960">${escapeHtml(note)}</p>` : ""}</td></tr></table></td></tr></table></body></html>`;
}

export const emailTemplates = {
  newStore: ({
    storeName,
    storeUrl,
    loginUrl,
    email,
    temporaryPassword,
  }: {
    storeName: string;
    storeUrl: string;
    loginUrl: string;
    email: string;
    temporaryPassword: string;
  }) => ({
    subject: `Your ${storeName} store is ready`,
    text: `Your store is ready.\n\nStore: ${storeName}\nStorefront: ${storeUrl}\nOwner login: ${loginUrl}\nEmail: ${email}\nTemporary password: ${temporaryPassword}\n\nPlease sign in and change your password as soon as possible.`,
    html: renderEmail({
      eyebrow: "Store owner update",
      heading: "Your store is ready",
      intro: `Your ${storeName} store is ready to welcome customers. We’ve gathered the important details below so you can get started.`,
      sections: [
        section("Your storefront", `<a href="${escapeHtml(storeUrl)}" style="color:#39332e">${escapeHtml(storeUrl)}</a>`),
        section("Owner access", `Login: <a href="${escapeHtml(loginUrl)}" style="color:#39332e">Open owner login</a><br>Email: ${escapeHtml(email)}<br>Temporary password: <strong>${escapeHtml(temporaryPassword)}</strong><br><span style="color:#716960">Please change your password after signing in.</span>`),
      ],
      ctaLabel: "OPEN YOUR STOREFRONT",
      ctaUrl: storeUrl,
    }),
  }),

  orderBooking: ({
    storeName,
    orderNumber,
    customerName,
    orderSummary,
    total,
  }: {
    storeName: string;
    orderNumber: string;
    customerName: string;
    orderSummary: string;
    total: string;
  }) => ({
    subject: `Order ${orderNumber} confirmed at ${storeName}`,
    text: `Thank you for your order from ${storeName}.\n\nOrder: ${orderNumber}\nName: ${customerName}\nItems: ${orderSummary}\nTotal: ${total}\n\nThe store will contact you with any updates.`,
    html: renderEmail({
      eyebrow: "Order update",
      heading: "Order received",
      intro: `Thank you for ordering from ${storeName}, ${customerName}. Your order details are below.`,
      sections: [
        section("Order details", `Order: ${escapeHtml(orderNumber)}<br>${escapeHtml(orderSummary)}`),
        section("Total", `<strong>${escapeHtml(total)}</strong>`),
      ],
      ctaLabel: "VISIT THE STOREFRONT",
    }),
  }),

  storeDisabled: ({ storeName, loginUrl }: { storeName: string; loginUrl: string }) => ({
    subject: `${storeName} store has been disabled`,
    text: `Your ${storeName} storefront has been disabled by Libaas Online administration. Customers can no longer access it. Contact platform support if you believe this is a mistake. Owner login: ${loginUrl}`,
    html: renderEmail({
      eyebrow: "Store status",
      heading: "Store disabled",
      intro: `Your ${storeName} storefront has been disabled by Libaas Online administration. Customers can no longer access it.`,
      sections: [
        section("What happens now", "Your customers cannot access the storefront while it is disabled. Contact our support team if you believe this is a mistake."),
      ],
      ctaLabel: "OWNER LOGIN",
      ctaUrl: loginUrl,
    }),
  }),
} satisfies {
  newStore: EmailTemplate<{
    storeName: string;
    storeUrl: string;
    loginUrl: string;
    email: string;
    temporaryPassword: string;
  }>;
  orderBooking: EmailTemplate<{
    storeName: string;
    orderNumber: string;
    customerName: string;
    orderSummary: string;
    total: string;
  }>;
  storeDisabled: EmailTemplate<{ storeName: string; loginUrl: string }>;
};
