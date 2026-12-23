import type { Metadata } from "next";
import { NewsletterCode } from "@/components/NewsletterCode";

export const metadata: Metadata = {
  title: "¡Gracias por suscribirte!",
  description: "Tu código de descuento de RÖA.",
  robots: { index: false, follow: false },
};

export default function NewsletterGraciasPage() {
  return (
    <div className="container-roa flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-dorado text-3xl text-white">
        ✓
      </div>
      <NewsletterCode />
    </div>
  );
}
