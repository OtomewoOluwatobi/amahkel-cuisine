"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type CatalogEntry = {
  variantId: number;
  label: string;
  pricePence: number;
  dishId: number;
  dishName: string;
  imageUrl: string | null;
};
export type CartLine = { variantId: number; quantity: number };
export type ResolvedLine = CatalogEntry & { quantity: number; lineTotal: number };

type CartCtx = {
  lines: ResolvedLine[];
  count: number;
  subtotal: number;
  ready: boolean;
  add: (variantId: number, quantity?: number) => void;
  setQuantity: (variantId: number, quantity: number) => void;
  remove: (variantId: number) => void;
  clear: () => void;
  lastAdded: { name: string; at: number } | null;
};

const Ctx = createContext<CartCtx | null>(null);
const KEY = "amahkel-cart-v1";
const MAX_QTY = 50;

export function CartProvider({ catalog, children }: { catalog: Record<string, CatalogEntry>; children: React.ReactNode }) {
  const [raw, setRaw] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  const [lastAdded, setLastAdded] = useState<CartCtx["lastAdded"]>(null);

  useEffect(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem(KEY) || "[]");
      if (Array.isArray(parsed)) {
        setRaw(
          parsed
            .filter((l) => Number.isInteger(l?.variantId) && Number.isInteger(l?.quantity) && l.quantity > 0)
            .map((l) => ({ variantId: l.variantId, quantity: Math.min(MAX_QTY, l.quantity) })),
        );
      }
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(raw));
  }, [raw, ready]);

  // Keep tabs in sync
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) {
        try { setRaw(JSON.parse(e.newValue || "[]")); } catch {}
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Re-price from the live catalogue; silently drop items that are no longer sold.
  const lines = useMemo(
    () =>
      raw.flatMap((l) => {
        const c = catalog[l.variantId];
        return c ? [{ ...c, quantity: l.quantity, lineTotal: c.pricePence * l.quantity }] : [];
      }),
    [raw, catalog],
  );

  const add = useCallback(
    (variantId: number, quantity = 1) => {
      setRaw((prev) => {
        const found = prev.find((l) => l.variantId === variantId);
        if (found) return prev.map((l) => (l.variantId === variantId ? { ...l, quantity: Math.min(MAX_QTY, l.quantity + quantity) } : l));
        return [...prev, { variantId, quantity: Math.min(MAX_QTY, quantity) }];
      });
      const c = catalog[variantId];
      if (c) setLastAdded({ name: `${c.dishName} · ${c.label}`, at: Date.now() });
    },
    [catalog],
  );
  const setQuantity = useCallback((variantId: number, quantity: number) => {
    setRaw((prev) =>
      quantity <= 0
        ? prev.filter((l) => l.variantId !== variantId)
        : prev.map((l) => (l.variantId === variantId ? { ...l, quantity: Math.min(MAX_QTY, quantity) } : l)),
    );
  }, []);
  const remove = useCallback((variantId: number) => setRaw((p) => p.filter((l) => l.variantId !== variantId)), []);
  const clear = useCallback(() => setRaw([]), []);

  const value = useMemo<CartCtx>(
    () => ({
      lines,
      count: lines.reduce((s, l) => s + l.quantity, 0),
      subtotal: lines.reduce((s, l) => s + l.lineTotal, 0),
      ready,
      add,
      setQuantity,
      remove,
      clear,
      lastAdded,
    }),
    [lines, ready, add, setQuantity, remove, clear, lastAdded],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
