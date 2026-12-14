"use client";

import { useEffect, useRef } from "react";
import { useCart, STORAGE_KEY } from "./cart/CartContext";
import { trackPurchaseFromCheckout } from "@/lib/track";

/**
 * Va en /gracias cuando Mercado Pago devuelve un pago aprobado:
 * mide la compra (GA4 + Píxel) y vacía el carro.
 */
export function PurchaseTracker({ transactionId }: { transactionId: string }) {
  const { clear } = useCart();
  const done = useRef(false);

  useEffect(() => {
    if (done.current) return;
    done.current = true;
    trackPurchaseFromCheckout(transactionId);
    // Este efecto corre antes de que el carro se cargue desde el navegador:
    // se borra lo guardado primero para que no vuelva a aparecer.
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
    clear();
  }, [transactionId, clear]);

  return null;
}
