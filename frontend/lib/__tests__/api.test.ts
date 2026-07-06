import {
  getHomePageFeaturedProducts,
  getStorefrontCategories,
  getStorefrontContactContent,
  getStorefrontFooterContent,
  getStorefrontPromotion
} from '@/lib/api';
import { resetAdminProductsMockState } from '@/lib/admin-products';
import { resetAdminPromotionsMockState } from '@/lib/admin-promotions';
import { resetAdminSettingsMockState } from '@/lib/admin-settings';
import { categories } from '@/lib/mock-data';

describe('category API helpers', () => {
  beforeEach(async () => {
    resetAdminSettingsMockState();
    resetAdminProductsMockState();
    await resetAdminPromotionsMockState();
  });

  it('returns only visible and active storefront categories in source order', async () => {
    const storefrontCategories = await getStorefrontCategories();
    const expected = categories
      .filter((category) => category.visible)
      .map((category) => category.id);

    expect(storefrontCategories.map((category) => category.id)).toEqual(expected);
  });

  it('keeps the storefront taxonomy at six categories and removes lingerie', async () => {
    const storefrontCategories = await getStorefrontCategories();

    expect(storefrontCategories).toHaveLength(6);
    expect(storefrontCategories.some((category) => category.name_fr === 'Lingerie')).toBe(false);
    expect(storefrontCategories.some((category) => category.slug === 'ensembles' && category.name_fr === 'Ensembles')).toBe(true);
  });

  it('returns homepage featured products from fetched storefront content', async () => {
    const featuredProducts = await getHomePageFeaturedProducts();

    expect(featuredProducts).toHaveLength(4);
    expect(featuredProducts.every((item) => item.imageSrc.startsWith('/product'))).toBe(true);
    expect(featuredProducts.every((item) => item.product.variants.some((variant) => variant.available && variant.stockQuantity > 0))).toBe(true);
  });

  it('returns storefront contact, footer, and promo content through async services', async () => {
    const [contactContent, footerContent, promotion] = await Promise.all([
      getStorefrontContactContent(),
      getStorefrontFooterContent(),
      getStorefrontPromotion()
    ]);

    expect(contactContent.socialLinks).toHaveLength(3);
    expect(contactContent.address.fr).toContain('Alger');
    expect(footerContent.agencyName).toBe('[AGENCY_NAME]');
    expect(footerContent.socialLinks.map((link) => link.platform)).toEqual(['facebook', 'instagram', 'tiktok']);
    expect(promotion?.active).toBe(true);
  });
});
