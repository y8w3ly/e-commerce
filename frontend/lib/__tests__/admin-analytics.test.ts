import {
  emptyAnalyticsFilters,
  getAnalyticsOverview
} from '@/lib/admin-analytics';
import { getAdminOrdersSnapshot, resetAdminOrdersMockState } from '@/lib/admin-orders';
import { resetAdminProductsMockState } from '@/lib/admin-products';
import { resetAdminPromotionsMockState } from '@/lib/admin-promotions';

describe('admin analytics service', () => {
  beforeEach(async () => {
    resetAdminProductsMockState();
    resetAdminOrdersMockState();
    await resetAdminPromotionsMockState();
  });

  it('builds a complete analytics payload from current mock state', async () => {
    const analytics = await getAnalyticsOverview('7d');

    expect(analytics.kpis).toHaveLength(8);
    expect(analytics.revenuePoints.length).toBeGreaterThan(0);
    expect(analytics.topProducts.length).toBeGreaterThan(0);
    expect(analytics.categories).toHaveLength(6);
    expect(analytics.insights.length).toBeGreaterThan(0);
  });

  it('recognizes realized revenue only from delivered orders', async () => {
    const analytics = await getAnalyticsOverview('30d');
    const expected = getAdminOrdersSnapshot().orders
      .filter((order) => order.revenueRecognized)
      .reduce((sum, order) => sum + order.total, 0);

    expect(analytics.revenueAccounting.realizedRevenue).toBe(expected);
  });

  it('filters product analytics by category', async () => {
    const analytics = await getAnalyticsOverview('30d', {
      ...emptyAnalyticsFilters,
      category: 'Hauts'
    });

    expect(analytics.topProducts.length).toBeGreaterThan(0);
    expect(analytics.topProducts.every((product) => product.category === 'Hauts')).toBe(true);
  });

  it('tracks promotion and coupon analytics from the current orders', async () => {
    const analytics = await getAnalyticsOverview('30d');
    const discountedOrders = getAdminOrdersSnapshot().orders.filter((order) => order.discount > 0);

    expect(analytics.promotionAnalytics.activePromotions).toBeGreaterThan(0);
    expect(analytics.promotionAnalytics.couponUsageCount).toBe(discountedOrders.length);
    expect(analytics.promotionAnalytics.couponDiscountTotal).toBe(
      discountedOrders.reduce((sum, order) => sum + order.discount, 0)
    );
  });
});
