import type { Product } from "@/lib/types";

const cache = new Map<string, Product>();

export function cacheProduct(product: Product) {
  cache.set(product.id, product);
}

export function cacheProducts(products: Product[]) {
  for (const p of products) {
    cache.set(p.id, p);
  }
}

export function getCachedProduct(id: string): Product | undefined {
  return cache.get(id);
}
