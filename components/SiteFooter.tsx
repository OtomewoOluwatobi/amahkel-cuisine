import Image from "next/image";
import Link from "next/link";
import { PinIcon, WhatsAppIcon } from "./icons";
import { waMeLink } from "@/lib/whatsapp-link";

export function SiteFooter({ whatsappNumber }: { whatsappNumber: string }) {
  return (
    <footer className="mt-20 bg-brand-900 text-brand-50">
      <div className="container-page grid gap-10 py-12 md:grid-cols-2 md:py-16 xl:grid-cols-4">
        <div className="xl:col-span-2">
          <div className="inline-block rounded-2xl bg-white p-3 shadow-sm">
            <Image src="/images/logo.png" alt="Amahkel Cuisine" width={900} height={300} className="h-12 w-auto" />
          </div>
          <p className="mt-4 max-w-md text-sm text-brand-100/80">
            Authentic Nigerian home cooking from Leicester: party jollof, rich soups, peppered meats and small chops, made fresh for
            you and your events.
          </p>
          <p className="mt-3 font-script text-2xl text-sun-400">…love at first bite</p>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-sun-400">Order</h3>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link href="/menu" className="hover:text-sun-400">Full menu</Link></li>
            <li><Link href="/cart" className="hover:text-sun-400">Your cart</Link></li>
            <li><Link href="/events" className="hover:text-sun-400">Events &amp; bulk cooking</Link></li>
            <li><Link href="/#how-it-works" className="hover:text-sun-400">How ordering works</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-sun-400">Contact</h3>
          <ul className="mt-4 space-y-3 text-sm">
            <li className="flex items-start gap-2"><PinIcon className="mt-0.5 shrink-0" width={16} height={16} /> Leicester City, United Kingdom</li>
            {whatsappNumber && (
              <li>
                <a href={waMeLink(whatsappNumber, "Hello Amahkel Cuisine!")} target="_blank" rel="noopener" className="flex items-center gap-2 hover:text-sun-400">
                  <WhatsAppIcon width={16} height={16} /> +{whatsappNumber}
                </a>
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-6 text-[13px] text-brand-100/60 md:flex-row md:justify-between">
          <p>© {new Date().getFullYear()} Amahkel Cuisine®. All rights reserved.</p>
          <p>Payment must be confirmed before an order is placed.</p>
        </div>
      </div>
    </footer>
  );
}
