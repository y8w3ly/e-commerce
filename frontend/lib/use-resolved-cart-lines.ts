"use client";

import { useEffect, useMemo, useState } from "react";
import { getProductById } from "@/lib/api";
import { resolveCartLines } from "@/lib/cart";
import { cacheProduct, getCachedProduct } from "@/lib/product-cache";
import type { CartItem, CartLine } from "@/lib/types";

const inFlightProductFetches = new Map<string, Promise<void>>();

function getCartSignature(items: CartItem[]) {
  return items
    .map((item) => `${item.productId}:${item.variantId}:${item.quantity}`)
    .join("|");
}

async function ensureProductCached(productId: string) {
  if (getCachedProduct(productId)) {
    return;
  }

  const existing = inFlightProductFetches.get(productId);
  if (existing) {
    await existing;
    return;
  }

  const request = getProductById(productId)
    .then((product) => {
      if (product) {
        cacheProduct(product);
      }
    })
    .finally(() => {
      inFlightProductFetches.delete(productId);
    });

  inFlightProductFetches.set(productId, request);
  await request;
}

export function useResolvedCartLines(items: CartItem[]) {
  const [lines, setLines] = useState<CartLine[]>(() => resolveCartLines(items));
  const [isHydrating, setIsHydrating] = useState(false);
  const signature = useMemo(() => getCartSignature(items), [items]);

  useEffect(() => {
    let cancelled = false;
    const unresolvedIds = Array.from(new Set(items.map((item) => item.productId))).filter(
      (productId) => !getCachedProduct(productId),
    );

    setLines(resolveCartLines(items));

    if (unresolvedIds.length === 0) {
      setIsHydrating(false);
      return () => {
        cancelled = true;
      };
    }

    setIsHydrating(true);

    Promise.all(unresolvedIds.map((productId) => ensureProductCached(productId)))
      .then(() => {
        if (cancelled) {
          return;
        }
        setLines(resolveCartLines(items));
      })
      .finally(() => {
        if (!cancelled) {
          setIsHydrating(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [items, signature]);

  return { lines, isHydrating } as const;
}
