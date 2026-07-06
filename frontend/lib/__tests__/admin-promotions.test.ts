import {
  addHomepageFeaturedProduct,
  calculateDiscountedPrice,
  calculateProfitPreview,
  createCoupon,
  createProductPromotion,
  getAdminPromotionsSnapshot,
  getPromotionPreview,
  isCouponUsable,
  resetAdminPromotionsMockState,
  updateCoupon,
} from "@/lib/admin-promotions";

describe("admin promotions service", () => {
  beforeEach(async () => {
    await resetAdminPromotionsMockState();
  });

  it("calculates discounted price and profit preview from percentage promotions", () => {
    expect(calculateDiscountedPrice(10000, 10)).toBe(9000);

    const preview = calculateProfitPreview({
      buyPrice: 5000,
      sellPrice: 9000,
      percentage: 20,
    });

    expect(preview.discountedPrice).toBe(7200);
    expect(preview.profitBefore).toBe(4000);
    expect(preview.profitAfter).toBe(2200);
    expect(preview.marginBefore).toBe(44);
    expect(preview.marginAfter).toBe(31);
  });

  it("creates a multi-product percentage promotion and builds preview rows", async () => {
    const products = getAdminPromotionsSnapshot().catalogProducts.slice(0, 2);
    await createProductPromotion({
      name: "Weekend test",
      percentage: 12,
      productIds: products.map((product) => product.id),
      isActive: true,
    });

    const promotions = getAdminPromotionsSnapshot().promotions;
    expect(promotions[0]?.name).toBe("Weekend test");
    expect(promotions[0]?.productIds).toHaveLength(2);

    const preview = await getPromotionPreview(
      products.map((product) => product.id),
      12,
    );
    expect(preview).toHaveLength(2);
    expect(preview[0]?.discountedPrice).toBeLessThan(
      preview[0]?.sellPrice ?? 0,
    );
  });

  it("returns a stable snapshot reference until state changes", async () => {
    const first = getAdminPromotionsSnapshot();
    const second = getAdminPromotionsSnapshot();

    expect(second).toBe(first);

    await createCoupon({
      code: "SNAP-10",
      type: "percentage",
      value: 10,
      usageLimit: 1,
      isActive: true,
      validFrom: "",
      validTo: "",
      singleUse: false,
    });

    const third = getAdminPromotionsSnapshot();
    expect(third).not.toBe(first);
  });

  it("handles single-use coupon availability via usage limit", async () => {
    const coupon = await createCoupon({
      code: "UNIQUE-1",
      type: "fixed",
      value: 500,
      usageLimit: 1,
      isActive: true,
      validFrom: "",
      validTo: "",
      singleUse: true,
    });

    expect(isCouponUsable(coupon)).toBe(true);

    const consumed = await updateCoupon(coupon.id, {
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      usageLimit: coupon.usageLimit,
      isActive: coupon.isActive,
      validFrom: coupon.validFrom,
      validTo: coupon.validTo,
      singleUse: coupon.singleUse,
      usedCount: 1,
    });

    expect(isCouponUsable(consumed)).toBe(false);
  });

  it("treats zero usage limit as unlimited and single use as one redemption", () => {
    const today = new Date().toISOString().slice(0, 10);

    expect(
      isCouponUsable({
        id: "1",
        code: "UNLIMITED",
        type: "percentage",
        value: 10,
        usageLimit: 0,
        usedCount: 99,
        isActive: true,
        validFrom: today,
        validTo: today,
        singleUse: false,
      }),
    ).toBe(true);

    expect(
      isCouponUsable({
        id: "2",
        code: "ONCE",
        type: "fixed",
        value: 500,
        usageLimit: 0,
        usedCount: 0,
        isActive: true,
        validFrom: today,
        validTo: today,
        singleUse: true,
      }),
    ).toBe(true);

    expect(
      isCouponUsable({
        id: "3",
        code: "ONCE-USED",
        type: "fixed",
        value: 500,
        usageLimit: 0,
        usedCount: 1,
        isActive: true,
        validFrom: today,
        validTo: today,
        singleUse: true,
      }),
    ).toBe(false);
  });

  it("enforces the homepage featured limit unless replacing a slot", async () => {
    const { catalogProducts, featured } = getAdminPromotionsSnapshot();
    const featuredProductIds = new Set(featured.map((item) => item.productId));
    const candidate = catalogProducts.find(
      (product) => !featuredProductIds.has(product.id),
    );
    expect(candidate).toBeDefined();

    await expect(
      addHomepageFeaturedProduct(candidate!.id),
    ).rejects.toMatchObject({
      code: "featured-limit-reached",
      limit: 4,
    });

    await addHomepageFeaturedProduct(candidate!.id, {
      replaceId: featured[0]!.id,
    });

    const nextFeatured = getAdminPromotionsSnapshot().featured;
    expect(nextFeatured).toHaveLength(4);
    expect(nextFeatured.map((item) => item.productId)).toContain(candidate!.id);
  });
});
