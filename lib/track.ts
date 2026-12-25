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
export function trackBeginCheckout(lines: CartLine[], value: number) {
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
    sessionStorage.setItem(CHECKOUT_KEY, JSON.stringify({ lines, value }));
  } catch {}
}

/**
 * En /gracias con pago aprobado: compra. Usa el carro guardado en trackBeginCheckout
 * y lo borra, así recargar la página no cuenta la venta dos veces.
 */
export function trackPurchaseFromCheckout(transactionId: string): boolean {
  let saved: { lines: CartLine[]; value: number } | null = null;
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
  });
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
