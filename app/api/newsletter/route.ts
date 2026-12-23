import { NextResponse } from "next/server";
import crypto from "crypto";
import { isValidEmail, normalizeEmail, subscribe } from "@/lib/subscribers";

export const runtime = "nodejs";

/** Suscripción al newsletter: guarda el correo y entrega el código del 10%. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => ({} as Record<string, unknown>));
  const email = normalizeEmail(body.email);
  if (!isValidEmail(email)) {
    return NextResponse.json({ ok: false, error: "Escribe un correo válido." }, { status: 400 });
  }
  if (body.acepta !== true) {
    return NextResponse.json(
      { ok: false, error: "Marca la casilla para aceptar recibir nuestros correos." },
      { status: 400 },
    );
  }

  // Huella de la IP (no la IP tal cual) para limitar suscripciones en masa.
  const ip =
    request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "desconocida";
  const salt = process.env.ADMIN_SECRET || process.env.ADMIN_PASSWORD || "roa";
  const ipHash = crypto.createHmac("sha256", salt).update(ip).digest("hex").slice(0, 32);

  const result = await subscribe(email, ipHash);
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: result.status });
  }
  return NextResponse.json({ ok: true, code: result.code, isNew: result.isNew, used: result.used });
}
