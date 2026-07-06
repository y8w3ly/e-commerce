import { getShopCollection, parseShopCollectionSearchParams, parseShopCollectionURLSearchParams, shopCollectionPageSize } from '@/lib/shop-collection';

describe('shop collection', () => {
  it('parses default search params for the collection page', () => {
    expect(parseShopCollectionSearchParams({})).toEqual({
      page: 1,
      pageSize: shopCollectionPageSize,
      categories: [],
      sizes: [],
      colors: [],
      price: undefined,
      onSale: false
    });
  });

  it('returns paginated products with French-only product naming fields', () => {
    const response = getShopCollection({
      page: 1,
      pageSize: shopCollectionPageSize,
      categories: [],
      sizes: [],
      colors: [],
      onSale: false
    });

    expect(response.items).toHaveLength(shopCollectionPageSize);
    expect(response.totalPages).toBeGreaterThan(1);
    expect(response.items[0]).toHaveProperty('nameFr');
    expect(response.items[0]).not.toHaveProperty('nameAr');
  });

  it('filters products by category, color, size, and price range', () => {
    const response = getShopCollection({
      page: 1,
      pageSize: shopCollectionPageSize,
      categories: ['pantalons'],
      sizes: ['38'],
      colors: ['Ivoire'],
      price: '8000-12000',
      onSale: false
    });

    expect(response.items.length).toBeGreaterThan(0);
    expect(
      response.items.every(
        (product) =>
          product.categorySlug === 'pantalons' &&
          product.variants.some(
            (variant) =>
              variant.inStock &&
              variant.colorFr === 'Ivoire' &&
              variant.size === '38' &&
              variant.price >= 8000 &&
              variant.price <= 12000
          )
      )
    ).toBe(true);
  });

  it('parses URLSearchParams for static client-side shop state', () => {
    const params = new URLSearchParams('page=2&category=pantalons&size=38&color=Ivoire&price=8000-12000');

    expect(parseShopCollectionURLSearchParams(params)).toEqual({
      page: 2,
      pageSize: shopCollectionPageSize,
      categories: ['pantalons'],
      sizes: ['38'],
      colors: ['Ivoire'],
      price: '8000-12000',
      onSale: false
    });
  });

  it('filters products to sale items only', () => {
    const response = getShopCollection({
      page: 1,
      pageSize: shopCollectionPageSize,
      categories: [],
      sizes: [],
      colors: [],
      onSale: true
    });

    expect(response.items.length).toBeGreaterThan(0);
    expect(response.items.every((product) => product.isOnSale)).toBe(true);
  });

  it('requires color and size filters to match the same in-stock variant', () => {
    const response = getShopCollection({
      page: 1,
      pageSize: shopCollectionPageSize,
      categories: ['pantalons'],
      sizes: ['44'],
      colors: ['Olive fumé'],
      onSale: false
    });

    expect(response.items.some((product) => product.slug === 'pantalon-ruban-olive')).toBe(false);
  });

  it('locks category pages to their category and removes the category filter config', () => {
    const response = getShopCollection(
      {
        page: 1,
        pageSize: shopCollectionPageSize,
        categories: [],
        sizes: [],
        colors: [],
        onSale: false
      },
      {
        lockedCategorySlug: 'jupes',
        includeCategoryFilter: false
      }
    );

    expect(response.items.length).toBeGreaterThan(0);
    expect(response.items.every((product) => product.categorySlug === 'jupes')).toBe(true);
    expect(response.filters.categories).toEqual([]);
  });

  it('keeps non-category filters working inside a locked category page', () => {
    const response = getShopCollection(
      {
        page: 1,
        pageSize: shopCollectionPageSize,
        categories: [],
        sizes: ['38'],
        colors: ['Ivoire'],
        price: '8000-12000',
        onSale: false
      },
      {
        lockedCategorySlug: 'pantalons',
        includeCategoryFilter: false
      }
    );

    expect(response.items.length).toBeGreaterThan(0);
    expect(
      response.items.every(
        (product) =>
          product.categorySlug === 'pantalons' &&
          product.variants.some(
            (variant) =>
              variant.inStock &&
              variant.colorFr === 'Ivoire' &&
              variant.size === '38' &&
              variant.price >= 8000 &&
              variant.price <= 12000
          )
      )
    ).toBe(true);
  });
});
