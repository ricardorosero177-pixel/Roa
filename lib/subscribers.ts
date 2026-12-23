import "server-only";
import crypto from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { getSupabase } from "./supabase";

// Newsletter: cada persona que deja su correo recibe un código propio del
// 10% para su primera compra. El código:
// - sirve una sola vez (se marca usado cuando Mercado Pago aprueba el pago),
// - solo funciona con el mismo correo con que se suscribió.

export const DISCOUNT_PERCENT = 10;
const MAX_PER_IP_PER_HOUR = 3;
const TABLE = "subscribers";
const LOCAL_FILE = path.join(process.cwd(), ".data", "subscribers.json");

export type Subscriber = {
  id?: string;
  email: string;
  code: string;
  usedAt?: string | null;
  usedPaymentId?: string | null;
  createdAt?: string;
};

type LocalRow = Subscriber & { ipHash?: string };

export const normalizeEmail = (v: unknown) => String(v ?? "").trim().toLowerCase().slice(0, 160);
export const normalizeCode = (v: unknown) =>
  String(v ?? "").trim().toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 20);
export const isValidEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

/** Código fácil de dictar: ROA10-XXXXX, sin letras que se confunden (O/0, I/1). */
function newCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(5);
  let s = "";
  for (const b of bytes) s += alphabet[b % alphabet.length];
  return `ROA10-${s}`;
}

async function readLocal(): Promise<LocalRow[]> {
  try {
    return JSON.parse(await fs.readFile(LOCAL_FILE, "utf8")) as LocalRow[];
  } catch {
    return [];
  }
}
async function writeLocal(rows: LocalRow[]) {
  await fs.mkdir(path.dirname(LOCAL_FILE), { recursive: true });
  await fs.writeFile(LOCAL_FILE, JSON.stringify(rows, null, 2), "utf8");
}

export type SubscribeResult =
  | { ok: true; code: string; isNew: boolean; used: boolean }
  | { ok: false; error: string; status: number };

export async function subscribe(email: string, ipHash: string): Promise<SubscribeResult> {
  const supabase = getSupabase();
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();

  if (!supabase) {
    const rows = await readLocal();
    const existing = rows.find((r) => r.email === email);
    if (existing) return { ok: true, code: existing.code, isNew: false, used: Boolean(existing.usedAt) };
    const recent = rows.filter((r) => r.ipHash === ipHash && (r.createdAt ?? "") >= since).length;
    if (recent >= MAX_PER_IP_PER_HOUR) return tooMany();
    const code = newCode();
    rows.unshift({ email, code, ipHash, usedAt: null, createdAt: new Date().toISOString() });
    await writeLocal(rows);
    return { ok: true, code, isNew: true, used: false };
  }

  const { data: existing, error: findError } = await supabase
    .from(TABLE)
    .select("code, used_at")
    .eq("email", email)
    .maybeSingle();
  if (findError) return dbError(findError.message);
  if (existing) return { ok: true, code: existing.code, isNew: false, used: Boolean(existing.used_at) };

  const { count, error: countError } = await supabase
    .from(TABLE)
    .select("id", { count: "exact", head: true })
    .eq("ip_hash", ipHash)
    .gte("created_at", since);
  if (countError) return dbError(countError.message);
  if ((count ?? 0) >= MAX_PER_IP_PER_HOUR) return tooMany();

  // Reintenta si por azar el código ya existía.
  for (let i = 0; i < 3; i++) {
    const code = newCode();
    const { error } = await supabase.from(TABLE).insert({ email, code, ip_hash: ipHash });
    if (!error) return { ok: true, code, isNew: true, used: false };
    if (error.code === "23505" && error.message.includes("email")) {
      // Otro envío del mismo correo llegó al mismo tiempo.
      const { data } = await supabase.from(TABLE).select("code, used_at").eq("email", email).maybeSingle();
      if (data) return { ok: true, code: data.code, isNew: false, used: Boolean(data.used_at) };
    }
    if (error.code !== "23505") return dbError(error.message);
  }
  return dbError("no se pudo generar un código único");
}

function tooMany(): SubscribeResult {
  return {
    ok: false,
    status: 429,
    error: "Recibimos varias suscripciones desde tu conexión. Intenta de nuevo en una hora.",
  };
}
function dbError(msg: string): SubscribeResult {
  console.error("[newsletter] error Supabase:", msg);
  return { ok: false, status: 500, error: "No pudimos guardar tu correo. Intenta de nuevo." };
}

export type CodeCheck = { ok: true; percent: number } | { ok: false; error: string };

/**
 * Revisa un código. Si se entrega el correo, exige que sea el mismo de la
 * suscripción (el carrito lo revisa sin correo; el pago, con correo).
 */
export async function checkCode(rawCode: string, rawEmail?: string): Promise<CodeCheck> {
  const code = normalizeCode(rawCode);
  if (!code) return { ok: false, error: "Escribe tu código." };

  let row: { email: string; used_at?: string | null; usedAt?: string | null } | null = null;
  const supabase = getSupabase();
  if (!supabase) {
    row = (await readLocal()).find((r) => r.code === code) ?? null;
  } else {
    const { data, error } = await supabase.from(TABLE).select("email, used_at").eq("code", code).maybeSingle();
    if (error) {
      console.error("[newsletter] error al revisar código:", error.message);
      return { ok: false, error: "No pudimos revisar el código. Intenta de nuevo." };
    }
    row = data;
  }

  if (!row) return { ok: false, error: "Ese código no existe. Revisa que esté bien escrito." };
  if (row.used_at || row.usedAt) return { ok: false, error: "Ese código ya se usó en una compra." };
  if (rawEmail !== undefined && normalizeEmail(rawEmail) !== row.email) {
    return {
      ok: false,
      error: "El código solo funciona con el correo con que te suscribiste. Escribe ese correo en tus datos.",
    };
  }
  return { ok: true, percent: DISCOUNT_PERCENT };
}

/** Marca el código como usado al aprobarse el pago (una sola vez). */
export async function markCodeUsed(rawCode: string, paymentId: string): Promise<void> {
  const code = normalizeCode(rawCode);
  if (!code) return;
  const supabase = getSupabase();
  if (!supabase) {
    const rows = await readLocal();
    const r = rows.find((x) => x.code === code && !x.usedAt);
    if (r) {
      r.usedAt = new Date().toISOString();
      r.usedPaymentId = paymentId;
      await writeLocal(rows);
    }
    return;
  }
  const { error } = await supabase
    .from(TABLE)
    .update({ used_at: new Date().toISOString(), used_payment_id: paymentId })
    .eq("code", code)
    .is("used_at", null);
  if (error) console.error("[newsletter] error al marcar código usado:", error.message);
}

export async function listSubscribers(): Promise<Subscriber[]> {
  const supabase = getSupabase();
  if (!supabase) return readLocal();
  const { data, error } = await supabase
    .from(TABLE)
    .select("id, email, code, used_at, used_payment_id, created_at")
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) {
    console.error("[newsletter] error al listar:", error.message);
    return [];
  }
  return (data ?? []).map((r) => ({
    id: r.id,
    email: r.email,
    code: r.code,
    usedAt: r.used_at,
    usedPaymentId: r.used_payment_id,
    createdAt: r.created_at,
  }));
}

export async function deleteSubscriber(id: string): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase) return false;
  const { error } = await supabase.from(TABLE).delete().eq("id", id);
  if (error) console.error("[newsletter] error al eliminar:", error.message);
  return !error;
}
