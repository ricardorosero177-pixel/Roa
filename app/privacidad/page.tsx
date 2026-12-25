import type { Metadata } from "next";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Política de privacidad y datos",
  description:
    "Cómo RÖA recopila, usa y protege tus datos personales, conforme a la Ley 21.719 de protección de datos de Chile.",
  alternates: { canonical: "/privacidad" },
  robots: { index: true, follow: true },
};

export default function PrivacidadPage() {
  return (
    <div className="container-roa max-w-3xl py-12">
      <h1 className="font-display text-4xl">Política de privacidad</h1>
      <p className="mt-3 text-tinta-70">
        Última actualización: {new Date().toLocaleDateString("es-CL")}. En {site.legalName}{" "}
        respetamos tu privacidad y tratamos tus datos conforme a la Ley 21.719 sobre protección de
        datos personales.
      </p>

      <div className="mt-8 space-y-6 text-tinta-70">
        <section>
          <h2 className="font-display text-xl text-tinta">Responsable del tratamiento</h2>
          <p className="mt-2">
            {site.legalName}, con contacto en {site.contact.email}, es responsable del tratamiento de
            los datos que nos entregas.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl text-tinta">Qué datos recopilamos</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              Datos que entregas al comprar o contactarnos: nombre, apellido, correo, teléfono,
              dirección y comuna de entrega.
            </li>
            <li>Tu correo, si te suscribes al newsletter.</li>
            <li>El detalle de tu consulta o los productos de tu carrito.</li>
            <li>Datos de navegación y cookies, solo si aceptas (analítica y publicidad).</li>
          </ul>
        </section>

        <section>
          <h2 className="font-display text-xl text-tinta">Para qué los usamos</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Procesar tus compras y coordinar la entrega.</li>
            <li>
              Mejorar nuestra tienda y medir nuestras campañas (con tu consentimiento), incluida la
              medición de anuncios de Google que explicamos más abajo.
            </li>
            <li>
              Enviarte novedades y ofertas solo si te suscribes al newsletter. Puedes darte de baja
              cuando quieras escribiéndonos.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="font-display text-xl text-tinta">Cookies y publicidad</h2>
          <p className="mt-2">
            Usamos cookies propias y de terceros (Google, Meta y TikTok) para medir y personalizar la
            publicidad. Puedes aceptarlas o rechazarlas en el aviso de cookies. Si rechazas, no se
            cargan los rastreadores de marketing.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl text-tinta">Con quién compartimos tus datos</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Mercado Pago, para procesar el pago de tu compra.</li>
            <li>
              Google, Meta y TikTok, para medir nuestra publicidad, solo si aceptas las cookies.
              Algunas de estas empresas están fuera de Chile.
            </li>
            <li>No vendemos tus datos a nadie.</li>
          </ul>
        </section>

        <section id="anuncios">
          <h2 className="font-display text-xl text-tinta">Medición de anuncios de Google</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              <strong>Qué datos:</strong> solo tu correo y tu teléfono, y solo cuando completas una
              compra. No compartimos tu nombre, dirección ni datos de pago.
            </li>
            <li>
              <strong>Cómo:</strong> antes de salir de tu navegador se convierten en un código
              irreversible (hash), del que no se puede recuperar el dato original.
            </li>
            <li>
              <strong>Para qué:</strong> que Google Ads pueda saber si una compra vino de uno de
              nuestros anuncios (conversiones avanzadas) y así medir y mejorar nuestra publicidad.
            </li>
            <li>
              <strong>Base legal:</strong> tu consentimiento, que das al aceptar las cookies. Si las
              rechazas, no se comparte nada.
            </li>
            <li>
              <strong>Quién los recibe:</strong> Google LLC, en Estados Unidos (transferencia
              internacional), bajo sus condiciones de tratamiento de datos para anunciantes.
            </li>
            <li>
              <strong>Plazo:</strong> en nuestra tienda solo se guardan en tu navegador mientras
              dura la compra y luego se borran. Google los conserva según sus propias políticas.
            </li>
            <li>
              <strong>Retirar tu consentimiento:</strong> borra las cookies de somosroa.cl para que
              vuelva a aparecer el aviso y elige «Rechazar», o escríbenos a {site.contact.email}.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="font-display text-xl text-tinta">Tus derechos</h2>
          <p className="mt-2">
            Puedes solicitar acceso, rectificación, eliminación, oposición, portabilidad o bloqueo
            de tus datos escribiéndonos a {site.contact.email}. Responderemos en los plazos que
            establece la ley. Si no quedas conforme, puedes reclamar ante la Agencia de Protección
            de Datos Personales.
          </p>
        </section>
      </div>
    </div>
  );
}
