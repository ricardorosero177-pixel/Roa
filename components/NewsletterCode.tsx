"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { NEWSLETTER_CODE_KEY } from "./NewsletterForm";

type Saved = { code: string; used: boolean; isNew: boolean };

/** Muestra el código guardado al suscribirse (no va en la URL). */
export function NewsletterCode() {
  // Lee sessionStorage solo en el navegador (en el servidor queda undefined).
  const raw = useSyncExternalStore(
    () => () => {},
    () => {
      try {
        return sessionStorage.getItem(NEWSLETTER_CODE_KEY);
      } catch {
        return null;
      }
    },
    () => undefined,
  );
  const saved = useMemo<Saved | null | undefined>(() => {
    if (raw === undefined) return undefined;
    try {
      return raw ? (JSON.parse(raw) as Saved) : null;
    } catch {
      return null;
    }
  }, [raw]);
  const [copied, setCopied] = useState(false);

  if (saved === undefined) return null;

  if (!saved) {
    return (
      <>
        <h1 className="mt-6 font-display text-3xl">Newsletter RÖA</h1>
        <p className="mt-3 max-w-md text-tinta-70">
          Suscríbete al final de cualquier página para recibir tu código del 10% en tu primera compra.
        </p>
        <Link href="/tienda" className="btn-dorado mt-8">Ver la tienda</Link>
      </>
    );
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(saved!.code);
      setCopied(true);
    } catch {}
  }

  return (
    <>
      <h1 className="mt-6 font-display text-3xl">
        {saved.isNew ? "¡Gracias por suscribirte!" : "Ya estabas en nuestro newsletter"}
      </h1>
      {saved.used ? (
        <p className="mt-3 max-w-md text-tinta-70">
          Tu código {saved.code} ya se usó en una compra. Igual te seguiremos enviando novedades 💛
        </p>
      ) : (
        <>
          <p className="mt-3 max-w-md text-tinta-70">
            Este es tu código del 10% para tu primera compra. Guárdalo: escríbelo en el carrito antes
            de pagar, usando el mismo correo con que te suscribiste.
          </p>
          <div className="mt-6 flex items-center gap-3 rounded-2xl border border-dashed border-dorado bg-white px-6 py-4">
            <span className="font-display text-2xl tracking-wider">{saved.code}</span>
            <button type="button" onClick={copy} className="text-sm underline hover:text-dorado">
              {copied ? "¡Copiado!" : "Copiar"}
            </button>
          </div>
        </>
      )}
      <div className="mt-8 flex gap-3">
        <Link href="/tienda" className="btn-dorado">Ir a la tienda</Link>
        <Link href="/" className="btn-ghost">Volver al inicio</Link>
      </div>
    </>
  );
}
