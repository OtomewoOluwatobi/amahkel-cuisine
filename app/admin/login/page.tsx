import type { Metadata } from "next";
import Image from "next/image";
import { LoginForm } from "@/components/admin/LoginForm";
import { adminConfigured } from "@/lib/auth";

export const metadata: Metadata = { title: "Admin login", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="grid min-h-dvh place-items-center bg-brand-950 px-4">
      <div className="w-full max-w-sm rounded-3xl bg-white p-8 shadow-2xl">
        <Image src="/images/logo.png" alt="Amahkel Cuisine" width={900} height={300} className="mx-auto h-14 w-auto" />
        <h1 className="mt-6 text-center text-xl font-semibold text-neutral-900">Admin sign in</h1>
        <p className="mt-1 text-center text-sm text-neutral-500">Manage orders, menu and prices.</p>
        {!adminConfigured() && (
          <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
            Set <code>ADMIN_PASSWORD</code> and <code>ADMIN_SESSION_SECRET</code> in <code>.env.local</code> and restart the server.
          </p>
        )}
        <LoginForm next={next ?? ""} />
      </div>
    </div>
  );
}
