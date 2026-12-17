import type { Metadata, Viewport } from "next";
import { DM_Sans, Dancing_Script } from "next/font/google";
import "./globals.css";
import { PUBLIC_URL } from "@/lib/domains";
import { VercelAnalytics } from "@/components/VercelAnalytics";

const dmSans = DM_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-dm-sans" });
const script = Dancing_Script({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-script" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || (process.env.NODE_ENV === "production" ? PUBLIC_URL : "http://localhost:3000")),
  title: { default: "Amahkel Cuisine | Nigerian food in Leicester", template: "%s | Amahkel Cuisine" },
  description:
    "Order authentic Nigerian food from Amahkel Cuisine, Leicester. Jollof, soups, peppered meats, small chops and party trays. Delivery in Leicester and across the UK. Love at first bite.",
  openGraph: { images: ["/images/hero-food.jpg"] },
};

export const viewport: Viewport = { themeColor: "#146b22" };

// Every page reads live data from the database.
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${dmSans.variable} ${script.variable}`}>
      <body className="min-h-dvh" suppressHydrationWarning>
        {children}
        <VercelAnalytics />
      </body>
    </html>
  );
}
