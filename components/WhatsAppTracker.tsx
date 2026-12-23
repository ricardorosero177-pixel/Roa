"use client";

import { useEffect } from "react";
import { trackContact } from "@/lib/track";

/**
 * Mide los clics en cualquier enlace de WhatsApp de la tienda (evento «contacto_whatsapp»
 * para GA4/TikTok vía GTM y «Contact» para Meta). La ubicación sale del atributo data-wa.
 * No mide el panel /admin: ahí los enlaces son para escribirle a clientes.
 */
export function WhatsAppTracker() {
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (window.location.pathname.startsWith("/admin")) return;
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link) return;
      const href = link.href;
      if (!/(^https?:\/\/(api\.whatsapp\.com|wa\.me)\/)/i.test(href)) return;
      trackContact(link.dataset.wa || "otro");
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
