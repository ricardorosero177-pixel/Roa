import "server-only";
import crypto from "crypto";
import { headers } from "next/headers";
import { getSupabase } from "@/lib/supabase";

// Límite de intentos del login del panel (/admin/login).
// - 5 intentos fallidos por conexión (IP) cada 15 minutos.
// - 30 intentos fallidos en total cada 15 minutos (por si prueban desde muchas IP).
// Se guarda en Supabase porque en Vercel cada petición puede correr en un
// servidor distinto y la memoria no se comparte.

const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_IP = 5;
const MAX_TOTAL = 30;
const TABLE = "login_attempts";

async function ipHash(): Promise<string> {
  const h = await headers();
  const ip =
    h.get("x-real-ip") ||
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "desconocida";
  // Huella de la IP: sirve para contar intentos sin guardar la IP tal cual.
  const salt = process.env.ADMIN_SECRET || process.env.ADMIN_PASSWORD || "roa";
  return crypto.createHmac("sha256", salt).update(ip).digest("hex").slice(0, 32);
}

/** true si esta conexión (o el total) ya superó el límite y debe esperar. */
export async function isLoginBlocked(): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase) return false;
  const since = new Date(Date.now() - WINDOW_MS).toISOString();
  const hash = await ipHash();
  const [mine, all] = await Promise.all([
    supabase.from(TABLE).select("id", { count: "exact", head: true })
      .eq("ip_hash", hash).gte("created_at", since),
    supabase.from(TABLE).select("id", { count: "exact", head: true })
      .gte("created_at", since),
  ]);
  if (mine.error || all.error) {
    console.error("[login] no se pudo revisar el límite:", mine.error ?? all.error);
    return false;
  }
  return (mine.count ?? 0) >= MAX_PER_IP || (all.count ?? 0) >= MAX_TOTAL;
}

/** Anota un intento fallido y espera un segundo (frena a los programas que prueban claves). */
export async function recordFailedLogin(): Promise<void> {
  const supabase = getSupabase();
  if (supabase) {
    const { error } = await supabase.from(TABLE).insert({ ip_hash: await ipHash() });
    if (error) console.error("[login] no se pudo anotar el intento:", error);
    // Limpieza: borra intentos de hace más de un día.
    await supabase.from(TABLE).delete()
      .lt("created_at", new Date(Date.now() - 24 * 3600 * 1000).toISOString());
  }
  await new Promise((r) => setTimeout(r, 1000));
}

/** Al entrar bien, se olvidan los intentos fallidos de esa conexión. */
export async function clearFailedLogins(): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;
  await supabase.from(TABLE).delete().eq("ip_hash", await ipHash());
}
