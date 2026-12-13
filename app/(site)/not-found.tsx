import Link from "next/link";
export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="font-script text-4xl text-brand-600">Oops…</p>
      <h1 className="mt-2 text-3xl font-semibold text-brand-900">Page not found</h1>
      <p className="mt-2 text-neutral-600">The page or order you're looking for doesn't exist.</p>
      <Link href="/menu" className="btn-primary mt-6">Browse the menu</Link>
    </div>
  );
}
