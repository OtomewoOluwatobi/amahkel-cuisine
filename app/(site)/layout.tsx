import { CartProvider } from "@/components/cart/CartProvider";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PageViewTracker } from "@/components/PageViewTracker";
import { CartToast } from "@/components/cart/CartToast";
import { getCatalog } from "@/lib/queries";
import { whatsappNumber } from "@/lib/site";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [catalog, contactNumber] = await Promise.all([getCatalog(), whatsappNumber()]);
  return (
    <CartProvider catalog={catalog}>
      <div className="flex min-h-dvh flex-col">
        <SiteHeader whatsappNumber={contactNumber} />
        <main className="flex-1">{children}</main>
        <SiteFooter whatsappNumber={contactNumber} />
      </div>
      <CartToast />
      <PageViewTracker />
    </CartProvider>
  );
}
