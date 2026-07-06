import {
  archiveProduct,
  calculateProfitPreview,
  createGlobalColor,
  createEmptyProductDraft,
  deleteGlobalColor,
  generateVariantsFromSelections,
  getAdminProductsSnapshot,
  getProductStockBreakdown,
  resetAdminProductsMockState,
  validateProductDraft,
  toggleGlobalColor,
  toggleProductFeatured,
  updateGlobalColor,
  type GlobalColor,
} from "@/lib/admin-products";

describe("admin products service", () => {
  beforeEach(() => {
    resetAdminProductsMockState();
  });

  it("enforces the featured limit when trying to add a fifth featured product", async () => {
    await expect(
      toggleProductFeatured("maille-lune-moka"),
    ).rejects.toMatchObject({
      code: "featured-limit-reached",
      limit: 4,
    });
  });

  it("can replace an existing featured product when the limit is reached", async () => {
    await toggleProductFeatured("maille-lune-moka", {
      replaceFeaturedProductId: "robe-soiree-terracotta",
    });

    const featuredIds = getAdminProductsSnapshot()
      .products.filter(
        (product) => product.isFeatured && product.status !== "archived",
      )
      .map((product) => product.id);

    expect(featuredIds).toContain("maille-lune-moka");
    expect(featuredIds).not.toContain("robe-soiree-terracotta");
    expect(featuredIds).toHaveLength(4);
  });

  it("generates variant combinations from colors and sizes while preserving existing stock values", () => {
    const colors = getAdminProductsSnapshot().colors;
    const variants = generateVariantsFromSelections({
      productId: "test-product",
      colorIds: ["sable", "noir"],
      sizes: ["S", "M"],
      colors,
      existingVariants: [
        {
          id: "existing",
          productId: "test-product",
          colorId: "sable",
          colorNameFr: "Sable",
          size: "S",
          sku: "SKU-1",
          stockQty: 7,
          isActive: true,
        },
      ],
    });

    expect(variants).toHaveLength(4);
    expect(
      variants.find(
        (variant) => variant.colorId === "sable" && variant.size === "S",
      )?.stockQty,
    ).toBe(7);
    expect(
      variants.find(
        (variant) => variant.colorId === "noir" && variant.size === "M",
      )?.stockQty,
    ).toBe(0);
  });

  it("removes featured state when a featured product is archived", async () => {
    await archiveProduct("robe-soiree-terracotta");

    const archived = getAdminProductsSnapshot().products.find(
      (product) => product.id === "robe-soiree-terracotta",
    );
    expect(archived?.status).toBe("archived");
    expect(archived?.isFeatured).toBe(false);
  });

  it("calculates unit profit with and without promotion", () => {
    const profit = calculateProfitPreview({
      buyPrice: 5000,
      sellPrice: 9000,
      salePrice: 7800,
    });

    expect(profit.profitUnit).toBe(4000);
    expect(profit.profitWithPromo).toBe(2800);
    expect(profit.marginPercent).toBe(44);
    expect(profit.marginWithPromoPercent).toBe(36);
  });

  it("validates required product fields and per-color images before saving", () => {
    const colors: GlobalColor[] = [
      {
        id: "noir",
        nameFr: "Noir",
        nameAr: "أسود",
        hex: "#111111",
        isActive: true,
      },
      {
        id: "beige",
        nameFr: "Beige",
        nameAr: "بيج",
        hex: "#E5D3C2",
        isActive: true,
      },
    ];
    const draft = createEmptyProductDraft();
    draft.nameFr = "Test validation";
    draft.slug = "test-validation";
    draft.category = "Hauts";
    draft.buyPrice = 5000;
    draft.sellPrice = 9000;
    draft.colorIds = [colors[0].id, colors[1].id];
    draft.colorImages = [
      {
        id: "new-1",
        colorId: colors[0].id,
        image: "",
        order: 0,
        isPrimary: true,
      },
      {
        id: "new-2",
        colorId: colors[1].id,
        image: "",
        order: 0,
        isPrimary: false,
      },
    ];

    const errors = validateProductDraft(draft, colors);
    expect(errors.some((error) => error.message.includes("image"))).toBe(true);
    expect(
      errors.some((error) =>
        error.message.includes(colors[0].nameFr) || error.message.includes(colors[1].nameFr),
      ),
    ).toBe(true);
  });

  it("groups stock by color and keeps color-size quantities visible", () => {
    const breakdown = getProductStockBreakdown({
      id: "demo",
      nameFr: "Demo",
      slug: "demo",
      category: "Hauts",
      shortDescriptionFr: "",
      longDescriptionFr: "",
      buyPrice: 0,
      sellPrice: 0,
      isFeatured: false,
      status: "draft",
      colorIds: [],
      sizes: [],
      colorImages: [],
      variants: [
        {
          id: "1",
          productId: "demo",
          colorId: "noir",
          colorNameFr: "Noir",
          size: "S",
          sku: "",
          stockQty: 4,
          isActive: true,
        },
        {
          id: "2",
          productId: "demo",
          colorId: "noir",
          colorNameFr: "Noir",
          size: "M",
          sku: "",
          stockQty: 2,
          isActive: true,
        },
        {
          id: "3",
          productId: "demo",
          colorId: "beige",
          colorNameFr: "Beige",
          size: "S",
          sku: "",
          stockQty: 1,
          isActive: false,
        },
      ],
      createdAt: "",
      updatedAt: "",
    });

    expect(breakdown).toHaveLength(2);
    expect(breakdown[0].colorNameFr).toBe("Noir");
    expect(breakdown[0].variants).toEqual([
      { size: "S", stockQty: 4, isActive: true },
      { size: "M", stockQty: 2, isActive: true },
    ]);
  });

  it("creates and updates a global color while syncing variant labels", async () => {
    const created = await createGlobalColor({
      nameFr: "Bleu nuit",
      nameAr: "أزرق ليلي",
      hex: "#1F3355",
      isActive: true,
    });

    expect(created?.id).toBe("bleu-nuit");

    await updateGlobalColor("sable", {
      nameFr: "Sable dore",
      nameAr: "رملي ذهبي",
      hex: "#D9C8B0",
      isActive: true,
    });

    const snapshot = getAdminProductsSnapshot();
    expect(snapshot.colors.some((color) => color.nameFr === "Bleu nuit")).toBe(
      true,
    );
    expect(
      snapshot.products.some((product) =>
        product.variants.some(
          (variant) =>
            variant.colorId === "sable" && variant.colorNameFr === "Sable dore",
        ),
      ),
    ).toBe(true);
  });

  it("toggles a global color active state", async () => {
    await toggleGlobalColor("berry");

    const color = getAdminProductsSnapshot().colors.find(
      (item) => item.id === "berry",
    );
    expect(color?.isActive).toBe(false);
  });

  it("blocks deleting a global color that is still used by products", async () => {
    await expect(deleteGlobalColor("sable")).rejects.toThrow("color-in-use");
  });
});
