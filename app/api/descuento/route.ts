import { NextResponse } from "next/server";
import { checkCode } from "@/lib/subscribers";

export const runtime = "nodejs";

/** Revisa un código de descuento desde el carrito (sin aplicarlo: eso lo hace /api/checkout). */
export async function POST(request: Request) {
  const body = await request.json().catch(() => ({} as Record<string, unknown>));
  const result = await checkCode(String(body.code ?? ""));
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
