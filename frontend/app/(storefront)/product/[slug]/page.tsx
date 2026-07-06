import { notFound } from "next/navigation";
import { ProductDetailView } from "@/components/store/product-detail-view";
import { getCatalogColors, getProductBySlug, getCheckoutConfig } from "@/lib/api";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const [{ slug }, colorDefinitions, checkoutConfig] = await Promise.all([
    params,
    getCatalogColors(),
    getCheckoutConfig(),
  ]);
  const product = await getProductBySlug(slug);
  if (!product) notFound();
  return (
    <ProductDetailView
      product={product}
      colorDefinitions={colorDefinitions}
      checkoutConfig={checkoutConfig}
    />
  );
}
