import { CartProvider } from "@/components/cart/CartProvider";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PageViewTracker } from "@/components/PageViewTracker";
import { CartToast } from "@/components/cart/CartToast";
import { getCatalog } from "@/lib/queries";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const catalog = await getCatalog();
  return (
    <CartProvider catalog={catalog}>
      <div className="flex min-h-dvh flex-col">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </div>
      <CartToast />
      <PageViewTracker />
    </CartProvider>
  );
}
