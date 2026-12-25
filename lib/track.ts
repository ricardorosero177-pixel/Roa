/**
 * Helpers de conversión para marketing (lado cliente).
 * Empujan eventos a GTM/GA4 (dataLayer) y a Meta Pixel.
 */

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

export function trackEvent(name: string, params: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  // Limpia el ecommerce anterior para que GA4 no mezcle productos de eventos previos.
  if ("ecommerce" in params) window.dataLayer?.push({ ecommerce: null });
  window.dataLayer?.push({ event: name, ...params });
}

type CartLine = { id: number; name: string; price: number; qty: number };

const CHECKOUT_KEY = "roa_checkout";

/** Datos mínimos para las conversiones avanzadas de Google Ads (Ley 21.719: solo correo y teléfono). */
type BuyerContact = { email?: string; phone_number?: string };

function hasMarketingConsent(): boolean {
  try {
    return localStorage.getItem("roa_consent") === "granted";
  } catch {
    return false;
  }
}

/** Teléfono chileno en formato internacional (+569XXXXXXXX); si no calza, no se envía. */
function normalizePhone(raw: string): string | undefined {
  let d = raw.replace(/\D/g, "");
  if (d.length === 9 && d.startsWith("9")) d = "56" + d;
  if (d.length === 8) d = "569" + d;
  return /^56\d{9}$/.test(d) ? "+" + d : undefined;
}

/**
 * Solo si el cliente aceptó las cookies: correo y teléfono para Google Ads.
 * Google los convierte en un código irreversible (hash) antes de enviarlos.
 */
function buyerContact(c?: { email?: string; whatsapp?: string }): BuyerContact | undefined {
  if (!c || !hasMarketingConsent()) return undefined;
  const email = c.email?.trim().toLowerCase() || undefined;
  const phone_number = c.whatsapp ? normalizePhone(c.whatsapp) : undefined;
  if (!email && !phone_number) return undefined;
  return { email, phone_number };
}

/** Meta: lista de productos con cantidad y precio (para anuncios de catálogo). */
function metaContents(lines: CartLine[]) {
  return lines.map((l) => ({ id: String(l.id), quantity: l.qty, item_price: l.price }));
}

function gaItems(lines: CartLine[]) {
  return lines.map((l) => ({
    item_id: String(l.id),
    item_name: l.name,
    price: l.price,
    quantity: l.qty,
  }));
}

/** Al abrir la página del carrito con productos: ver carrito (solo GA4; Meta y TikTok no tienen este evento). */
export function trackViewCart(lines: CartLine[], value: number) {
  trackEvent("view_cart", {
    ecommerce: { currency: "CLP", value, items: gaItems(lines) },
  });
}

/** Al presionar «Pagar»: inicio de pago. Guarda el carro para medir la compra al volver. */
export function trackBeginCheckout(
  lines: CartLine[],
  value: number,
  customer?: { email?: string; whatsapp?: string },
) {
  trackEvent("begin_checkout", {
    ecommerce: { currency: "CLP", value, items: gaItems(lines) },
  });
  window.fbq?.("track", "InitiateCheckout", {
    content_ids: lines.map((l) => String(l.id)),
    contents: metaContents(lines),
    content_type: "product",
    num_items: lines.reduce((n, l) => n + l.qty, 0),
    value,
    currency: "CLP",
  });
  try {
    // El contacto queda solo en esta pestaña y se borra al confirmar la compra.
    sessionStorage.setItem(
      CHECKOUT_KEY,
      JSON.stringify({ lines, value, contact: buyerContact(customer) }),
    );
  } catch {}
}

/**
 * En /gracias con pago aprobado: compra. Usa el carro guardado en trackBeginCheckout
 * y lo borra, así recargar la página no cuenta la venta dos veces.
 */
export function trackPurchaseFromCheckout(transactionId: string): boolean {
  let saved: { lines: CartLine[]; value: number; contact?: BuyerContact } | null = null;
  try {
    const raw = sessionStorage.getItem(CHECKOUT_KEY);
    if (raw) saved = JSON.parse(raw);
    sessionStorage.removeItem(CHECKOUT_KEY);
  } catch {}
  if (!saved || !Array.isArray(saved.lines) || !saved.lines.length) return false;

  trackEvent("purchase", {
    ecommerce: {
      transaction_id: transactionId,
      currency: "CLP",
      value: saved.value,
      items: gaItems(saved.lines),
    },
    // Va aparte de «ecommerce»: solo lo lee la conversión de Google Ads, nunca Analytics.
    // Se vuelve a revisar el consentimiento por si el cliente lo retiró antes de volver.
    ...(saved.contact && hasMarketingConsent() ? { user_data: saved.contact } : {}),
  });
  // Saca el contacto de la memoria de la página apenas se usó.
  if (saved.contact) {
    setTimeout(() => window.dataLayer?.push({ user_data: null }), 3000);
  }
  window.fbq?.(
    "track",
    "Purchase",
    {
      content_ids: saved.lines.map((l) => String(l.id)),
      contents: metaContents(saved.lines),
      content_type: "product",
      num_items: saved.lines.reduce((n, l) => n + l.qty, 0),
      value: saved.value,
      currency: "CLP",
    },
    { eventID: transactionId },
  );
  return true;
}

export function trackViewContent(product: {
  id: number;
  name: string;
  price: number;
}) {
  trackEvent("view_item", {
    ecommerce: {
      currency: "CLP",
      value: product.price,
      items: [{ item_id: String(product.id), item_name: product.name, price: product.price }],
    },
  });
  window.fbq?.("track", "ViewContent", {
    content_ids: [String(product.id)],
    contents: [{ id: String(product.id), quantity: 1, item_price: product.price }],
    content_name: product.name,
    content_type: "product",
    value: product.price,
    currency: "CLP",
  });
}

export function trackAddToCart(product: { id: number; name: string; price: number }, qty = 1) {
  trackEvent("add_to_cart", {
    ecommerce: {
      currency: "CLP",
      value: product.price * qty,
      items: [
        { item_id: String(product.id), item_name: product.name, price: product.price, quantity: qty },
      ],
    },
  });
  window.fbq?.("track", "AddToCart", {
    content_ids: [String(product.id)],
    contents: [{ id: String(product.id), quantity: qty, item_price: product.price }],
    content_name: product.name,
    content_type: "product",
    value: product.price * qty,
    currency: "CLP",
  });
}

/** Evento de conversión principal: solicitud de cotización (lead). */
export function trackLead(value: number) {
  trackEvent("generate_lead", { value, currency: "CLP" });
  window.fbq?.("track", "Lead", { value, currency: "CLP" });
}

/** Clic en un botón de WhatsApp: contacto. `ubicacion` dice desde qué botón escribió. */
export function trackContact(ubicacion: string) {
  trackEvent("contacto_whatsapp", { ubicacion });
  window.fbq?.("track", "Contact", { content_name: ubicacion });
}
