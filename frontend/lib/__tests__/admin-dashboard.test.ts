import { products } from '@/lib/mock-data';
import { getAdminProductsSnapshot, resetAdminProductsMockState } from '@/lib/admin-products';
import { resetAdminPromotionsMockState } from '@/lib/admin-promotions';
import { resetAdminSettingsMockState } from '@/lib/admin-settings';
import { getDashboardData, getDashboardKpis, getPromotionSnapshot, getStorefrontStatus } from '@/lib/admin-dashboard';

describe('admin dashboard service', () => {
  beforeEach(async () => {
    resetAdminSettingsMockState();
    resetAdminProductsMockState();
    await resetAdminPromotionsMockState();
  });

  it('returns a full dashboard response for the default admin range', async () => {
    const data = await getDashboardData('7d');

    expect(data.kpis).toHaveLength(3);
    expect(data.sales).toHaveLength(7);
    expect(data.orderStatus).toHaveLength(6);
  });

  it('reports storefront and promotion snapshot values from current mock config', async () => {
    const [storefrontStatus, promotionSnapshot, kpis] = await Promise.all([
      getStorefrontStatus(),
      getPromotionSnapshot(),
      getDashboardKpis('30d')
    ]);

    const archivedProducts = getAdminProductsSnapshot().products.filter((product) => product.status === 'archived').length;
    expect(storefrontStatus.featuredProductsConfigured).toBe(4);
    expect(storefrontStatus.featuredProductsTarget).toBe(4);
    expect(storefrontStatus.publishedProducts + storefrontStatus.draftProducts + archivedProducts).toBe(products.length);
    expect(promotionSnapshot.featuredHomepageProducts).toHaveLength(4);
    expect(promotionSnapshot.productsOnSale).toBeGreaterThan(0);
    expect(kpis.map((item) => item.id)).toEqual(['revenue', 'orders', 'pendingOrders']);
  });
});
