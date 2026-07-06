import { getCachedProduct } from "@/lib/product-cache";
import type { CartItem, CartLine } from "@/lib/types";

export function resolveCartLines(items: CartItem[]): CartLine[] {
  return items
    .map((item) => {
      const product = getCachedProduct(item.productId);
      const variant = product?.variants.find(
        (candidate) => candidate.id === item.variantId,
      );
      if (!product || !variant) return null;
      return {
        ...item,
        product,
        variant,
      };
    })
    .filter((line): line is CartLine => Boolean(line));
}
