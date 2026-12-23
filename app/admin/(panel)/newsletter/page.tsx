import { requireAdmin } from "@/lib/admin";
import { listSubscribers, DISCOUNT_PERCENT } from "@/lib/subscribers";
import { isSupabaseConfigured } from "@/lib/supabase";
import { deleteSubscriberAction } from "../../actions";
import { ConfirmButton } from "@/components/admin/FormButtons";
import { Card, Flash, type PanelSearchParams } from "@/components/admin/ui";

export default async function NewsletterPage({ searchParams }: { searchParams: PanelSearchParams }) {
  await requireAdmin();
  const subs = await listSubscribers();
  const used = subs.filter((s) => s.usedAt).length;

  return (
    <div className="mt-8">
      <h2 className="font-display text-xl">Newsletter ({subs.length})</h2>
      <p className="mt-1 text-sm text-tinta-70">
        Cada persona recibe un código propio del {DISCOUNT_PERCENT}% para su primera compra. Usados:{" "}
        {used} de {subs.length}.
      </p>
      <Flash searchParams={searchParams} />

      {subs.length === 0 ? (
        <p className="mt-4 text-tinta-70">
          Aún no hay suscripciones. El formulario está al final de todas las páginas de la tienda.
        </p>
      ) : (
        <>
          <Card className="mt-6">
            <p className="text-sm font-medium">Todos los correos (para copiar y pegar en tu envío)</p>
            <textarea
              readOnly
              rows={3}
              className="mt-2 w-full rounded-lg border border-linea bg-arena-100 p-2 text-xs"
              defaultValue={subs.map((s) => s.email).join(", ")}
            />
          </Card>

          <div className="mt-6 overflow-x-auto rounded-2xl border border-linea bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-linea text-xs uppercase tracking-wider text-tinta-50">
                <tr>
                  <th className="p-3">Correo</th>
                  <th className="p-3">Código</th>
                  <th className="p-3">Estado</th>
                  <th className="p-3">Fecha</th>
                  <th className="p-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-linea">
                {subs.map((s) => (
                  <tr key={s.id ?? s.email}>
                    <td className="p-3">{s.email}</td>
                    <td className="p-3 font-mono text-xs">{s.code}</td>
                    <td className="p-3">
                      {s.usedAt ? (
                        <span className="text-green-700">Usado (pago #{s.usedPaymentId})</span>
                      ) : (
                        <span className="text-tinta-70">Sin usar</span>
                      )}
                    </td>
                    <td className="p-3 text-tinta-70">
                      {s.createdAt ? new Date(s.createdAt).toLocaleDateString("es-CL") : ""}
                    </td>
                    <td className="p-3 text-right">
                      {isSupabaseConfigured() && s.id && (
                        <form action={deleteSubscriberAction}>
                          <input type="hidden" name="id" value={s.id} />
                          <ConfirmButton message={`¿Eliminar a ${s.email} del newsletter?`}>Eliminar</ConfirmButton>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-tinta-50">
            Si alguien pide darse de baja, elimínalo aquí.
          </p>
        </>
      )}
    </div>
  );
}
