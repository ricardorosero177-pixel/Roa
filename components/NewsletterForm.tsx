"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { trackLead } from "@/lib/track";

export const NEWSLETTER_CODE_KEY = "roa_newsletter_code";

/** Franja del newsletter: correo + aceptación → código del 10% en /newsletter/gracias. */
export function NewsletterForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [acepta, setAcepta] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    setError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Escribe un correo válido.");
      return;
    }
    if (!acepta) {
      setError("Marca la casilla para aceptar recibir nuestros correos.");
      return;
    }
    setSending(true);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, acepta }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "No pudimos guardar tu correo.");
      // El Lead se cuenta solo la primera vez que ese correo se suscribe.
      if (data.isNew) trackLead(0);
      try {
        sessionStorage.setItem(
          NEWSLETTER_CODE_KEY,
          JSON.stringify({ code: data.code, used: data.used, isNew: data.isNew }),
        );
      } catch {}
      router.push("/newsletter/gracias");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos guardar tu correo.");
      setSending(false);
    }
  }

  return (
    <section className="bg-arena-100" aria-labelledby="newsletter-title">
      <div className="container-roa grid items-center gap-8 py-14 md:grid-cols-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-dorado">Newsletter RÖA</p>
          <h2 id="newsletter-title" className="mt-3 font-display text-3xl leading-tight md:text-4xl">
            10% de descuento en tu primera compra
          </h2>
          <p className="mt-3 max-w-md text-tinta-70">
            Déjanos tu correo y recibe novedades, lanzamientos e ideas para decorar. Te damos tu código
            al instante.
          </p>
        </div>

        <form onSubmit={onSubmit} noValidate className="w-full">
          <label htmlFor="newsletter-email" className="sr-only">Tu correo</label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              id="newsletter-email"
              type="email"
              autoComplete="email"
              placeholder="tucorreo@ejemplo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full flex-1 rounded-full border border-linea bg-white px-5 py-3 outline-none focus:border-dorado"
            />
            <button type="submit" disabled={sending} className="btn-dorado whitespace-nowrap disabled:opacity-60">
              {sending ? "Enviando..." : "Quiero mi 10%"}
            </button>
          </div>
          <label className="mt-3 flex items-start gap-2 text-sm text-tinta-70">
            <input
              type="checkbox"
              checked={acepta}
              onChange={(e) => setAcepta(e.target.checked)}
              className="mt-1 accent-[var(--dorado)]"
            />
            <span>
              Acepto recibir correos de RÖA con novedades y ofertas. Puedo darme de baja cuando quiera.{" "}
              <Link href="/privacidad" className="underline hover:text-dorado">Privacidad</Link>
            </span>
          </label>
          {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
        </form>
      </div>
    </section>
  );
}
