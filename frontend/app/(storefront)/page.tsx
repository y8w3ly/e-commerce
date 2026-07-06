import { HomePageView } from '@/components/store/home-page-view';
import { getHomePageFeaturedProducts, getStorefrontCategories, getStorefrontContactContent } from '@/lib/api';

export default async function HomePage() {
  const [categories, featuredProducts, contactContent] = await Promise.all([
    getStorefrontCategories(),
    getHomePageFeaturedProducts(),
    getStorefrontContactContent()
  ]);

  return (
    <HomePageView
      categories={categories}
      featuredProducts={featuredProducts}
      contactContent={contactContent}
    />
  );
}
