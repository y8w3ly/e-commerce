"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ShopCollectionCard } from "@/components/store/shop-collection-card";
import { t } from "@/lib/i18n";
import type {
  ShopCollectionContext,
  ShopCollectionFilterOption,
  ShopCollectionPriceFilter,
  PaginatedShopCollectionResponse,
} from "@/lib/shop-collection";
import {
  getShopCollection,
  parseShopCollectionURLSearchParams,
} from "@/lib/shop-collection";
import { useLocaleStore } from "@/lib/stores/locale-store";
import { cn, getDirection } from "@/lib/utils";

interface FilterDraft {
  categories: string[];
  sizes: string[];
  colors: string[];
  price?: ShopCollectionPriceFilter;
  onSale: boolean;
}

function createDraft(
  query: ReturnType<typeof parseShopCollectionURLSearchParams>,
): FilterDraft {
  return {
    categories: [...query.categories],
    sizes: [...query.sizes],
    colors: [...query.colors],
    price: query.price,
    onSale: query.onSale,
  };
}

function buildShopHref(
  page: number,
  draft: FilterDraft,
  pathname: string,
  includeCategoryFilter: boolean,
) {
  const params = new URLSearchParams();

  if (page > 1) {
    params.set("page", String(page));
  }

  if (includeCategoryFilter) {
    draft.categories.forEach((value) => params.append("category", value));
  }
  draft.sizes.forEach((value) => params.append("size", value));
  draft.colors.forEach((value) => params.append("color", value));

  if (draft.price) {
    params.set("price", draft.price);
  }

  if (draft.onSale) {
    params.set("sale", "1");
  }

  const queryString = params.toString();
  return queryString ? `${pathname}?${queryString}` : pathname;
}

function toggleValue(values: string[], nextValue: string) {
  return values.includes(nextValue)
    ? values.filter((value) => value !== nextValue)
    : [...values, nextValue];
}

function FilterSection({
  label,
  options,
  selected,
  onToggle,
  locale,
  showSwatch = false,
  splitBySizeType = false,
}: {
  label: string;
  options: ShopCollectionFilterOption[];
  selected: string[];
  onToggle: (value: string) => void;
  locale: "fr" | "ar";
  showSwatch?: boolean;
  splitBySizeType?: boolean;
}) {
  function renderOption(option: ShopCollectionFilterOption) {
    const active = selected.includes(option.value);

    return (
      <button
        key={`${label}-${option.value}`}
        type="button"
        onClick={() => onToggle(option.value)}
        className={cn(
          "inline-flex items-center gap-2 border px-3 py-2 text-[11px] font-medium uppercase tracking-[0.12em] transition-colors",
          active
            ? "border-charcoal bg-charcoal text-cream"
            : "border-charcoal/12 text-charcoal/72 hover:border-charcoal/22",
        )}
      >
        {showSwatch && option.hex ? (
          <span
            className="h-3 w-3 border border-current/15"
            style={{ backgroundColor: option.hex }}
          />
        ) : null}
        <span>{locale === "ar" ? option.labelAr : option.labelFr}</span>
      </button>
    );
  }

  if (splitBySizeType) {
    const alphaOptions = options.filter(
      (option) => !/^\d+$/.test(option.value),
    );
    const numericOptions = options.filter((option) =>
      /^\d+$/.test(option.value),
    );

    return (
      <section className="space-y-3">
        <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-charcoal/46">
          {label}
        </p>
        <div className="space-y-2">
          {alphaOptions.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {alphaOptions.map(renderOption)}
            </div>
          ) : null}
          {numericOptions.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {numericOptions.map(renderOption)}
            </div>
          ) : null}
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-3">
      <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-charcoal/46">
        {label}
      </p>
      <div className="flex flex-wrap gap-2">{options.map(renderOption)}</div>
    </section>
  );
}

function PriceSection({
  locale,
  selectedPrice,
  onSelect,
}: {
  locale: "fr" | "ar";
  selectedPrice?: ShopCollectionPriceFilter;
  onSelect: (value?: ShopCollectionPriceFilter) => void;
}) {
  const options: Array<{ value?: ShopCollectionPriceFilter; label: string }> = [
    { value: undefined, label: t(locale, "shopPage.allPrices") },
    { value: "under-8000", label: t(locale, "shopPage.priceUnder") },
    { value: "8000-12000", label: t(locale, "shopPage.priceMid") },
    { value: "over-12000", label: t(locale, "shopPage.priceOver") },
  ];

  return (
    <section className="space-y-3">
      <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-charcoal/46">
        {t(locale, "shopPage.price")}
      </p>
      <div className="space-y-2">
        {options.map((option) => {
          const active =
            option.value === selectedPrice || (!option.value && !selectedPrice);

          return (
            <button
              key={option.value ?? "all"}
              type="button"
              onClick={() => onSelect(option.value)}
              className={cn(
                "flex w-full items-center justify-between border px-3 py-2.5 text-[11px] font-medium uppercase tracking-[0.12em] transition-colors",
                active
                  ? "border-charcoal bg-charcoal text-cream"
                  : "border-charcoal/12 text-charcoal/72 hover:border-charcoal/22",
              )}
            >
              <span>{option.label}</span>
              <span className="text-[10px]">{active ? "•" : ""}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function SaleSection({
  locale,
  active,
  onToggle,
}: {
  locale: "fr" | "ar";
  active: boolean;
  onToggle: () => void;
}) {
  return (
    <section className="space-y-3">
      <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-charcoal/46">
        {t(locale, "shopPage.sale")}
      </p>
      <button
        type="button"
        onClick={onToggle}
        className={cn(
          "inline-flex items-center gap-2 border px-3 py-2 text-[11px] font-medium uppercase tracking-[0.12em] transition-colors",
          active
            ? "border-charcoal bg-charcoal text-cream"
            : "border-charcoal/12 text-charcoal/72 hover:border-charcoal/22",
        )}
      >
        <span>{t(locale, "shopPage.onSale")}</span>
      </button>
    </section>
  );
}

function FilterDrawer({
  isOpen,
  locale,
  draft,
  filters,
  showCategoryFilter,
  onClose,
  onApply,
  onClear,
  onToggleCategory,
  onToggleSize,
  onToggleColor,
  onSelectPrice,
  onToggleSale,
}: {
  isOpen: boolean;
  locale: "fr" | "ar";
  draft: FilterDraft;
  filters: Awaited<ReturnType<typeof getShopCollection>>["filters"];
  showCategoryFilter: boolean;
  onClose: () => void;
  onApply: () => void;
  onClear: () => void;
  onToggleCategory: (value: string) => void;
  onToggleSize: (value: string) => void;
  onToggleColor: (value: string) => void;
  onSelectPrice: (value?: ShopCollectionPriceFilter) => void;
  onToggleSale: () => void;
}) {
  return (
    <div
      inert={!isOpen}
      aria-hidden={!isOpen}
      className={cn(
        "fixed inset-0 z-[55] transition-opacity duration-300",
        isOpen
          ? "pointer-events-auto opacity-100"
          : "pointer-events-none opacity-0",
      )}
    >
      <button
        type="button"
        aria-label={t(locale, "shopPage.close")}
        onClick={onClose}
        className="absolute inset-0 z-0 bg-charcoal/24"
      />
      <aside
        dir={getDirection(locale)}
        className={cn(
          "absolute left-0 top-0 z-10 h-dvh w-full overflow-y-auto overscroll-contain border-r border-charcoal/10 bg-white text-charcoal shadow-[0_20px_60px_rgba(0,0,0,0.12)] transition-transform duration-300 [touch-action:pan-y] md:w-[min(29rem,38vw)] lg:w-[min(30rem,34vw)]",
          isOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-charcoal/10 bg-white px-4 py-3 sm:px-5">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-charcoal/42">
              {t(locale, "shopPage.filters")}
            </p>
            <h2 className="mt-1 text-[18px] font-medium text-charcoal">
              {t(locale, "shopPage.filterTitle")}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[11px] font-medium uppercase tracking-[0.16em] text-charcoal/56 transition-colors hover:text-charcoal"
          >
            {t(locale, "shopPage.close")}
          </button>
        </div>

        <div className="space-y-6 px-4 py-4 sm:px-5">
          {showCategoryFilter ? (
            <FilterSection
              label={t(locale, "shopPage.category")}
              options={filters.categories}
              selected={draft.categories}
              onToggle={onToggleCategory}
              locale={locale}
            />
          ) : null}
          <FilterSection
            label={t(locale, "shopPage.size")}
            options={filters.sizes}
            selected={draft.sizes}
            onToggle={onToggleSize}
            locale={locale}
            splitBySizeType
          />
          <FilterSection
            label={t(locale, "shopPage.color")}
            options={filters.colors}
            selected={draft.colors}
            onToggle={onToggleColor}
            locale={locale}
            showSwatch
          />
          <SaleSection
            locale={locale}
            active={draft.onSale}
            onToggle={onToggleSale}
          />
          <PriceSection
            locale={locale}
            selectedPrice={draft.price}
            onSelect={onSelectPrice}
          />
          <div className="grid grid-cols-2 gap-2 border-t border-charcoal/10 pt-5">
            <button
              type="button"
              onClick={onClear}
              className="border border-charcoal/12 px-4 py-3 text-[11px] font-medium uppercase tracking-[0.16em] text-charcoal transition-colors hover:border-charcoal/24"
            >
              {t(locale, "shopPage.clear")}
            </button>
            <button
              type="button"
              onClick={onApply}
              className="border border-charcoal bg-charcoal px-4 py-3 text-[11px] font-medium uppercase tracking-[0.16em] text-cream transition-colors hover:bg-[#24201d]"
            >
              {t(locale, "shopPage.apply")}
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}

export function ShopCollectionView({
  lockedCategory,
}: {
  lockedCategory?: {
    slug: string;
    nameFr: string;
    nameAr: string;
    descriptionFr: string;
    descriptionAr: string;
  };
}) {
  const locale = useLocaleStore((state) => state.locale);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchParamsKey = searchParams.toString();
  const query = useMemo(
    () =>
      parseShopCollectionURLSearchParams(new URLSearchParams(searchParamsKey)),
    [searchParamsKey],
  );
  const collectionContext = useMemo<ShopCollectionContext>(
    () => ({
      lockedCategorySlug: lockedCategory?.slug,
      includeCategoryFilter: !lockedCategory,
    }),
    [lockedCategory],
  );
  const normalizedQuery = useMemo(
    () => ({
      ...query,
      categories: lockedCategory ? [lockedCategory.slug] : query.categories,
    }),
    [lockedCategory, query],
  );
  const [activeQuery, setActiveQuery] = useState(normalizedQuery);
  const [collection, setCollection] =
    useState<PaginatedShopCollectionResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadCollection() {
      setLoading(true);
      try {
        const result = await getShopCollection(activeQuery, collectionContext);
        if (!cancelled) {
          setCollection(result);
        }
      } catch (error) {
        if (!cancelled) {
          setCollection(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadCollection();

    return () => {
      cancelled = true;
    };
  }, [activeQuery, collectionContext]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [draft, setDraft] = useState<FilterDraft>(() =>
    createDraft(normalizedQuery),
  );
  const showCategoryFilter = !lockedCategory;
  const filterCount =
    (showCategoryFilter ? activeQuery.categories.length : 0) +
    activeQuery.sizes.length +
    activeQuery.colors.length +
    Number(Boolean(activeQuery.price)) +
    Number(activeQuery.onSale);
  const paginationDraft = createDraft(activeQuery);
  const eyebrow = locale === "ar" ? "التشكيلة" : "Collection";
  const title = lockedCategory
    ? locale === "ar"
      ? lockedCategory.nameAr
      : lockedCategory.nameFr
    : t(locale, "shopPage.title");
  const body = lockedCategory
    ? locale === "ar"
      ? lockedCategory.descriptionAr
      : lockedCategory.descriptionFr
    : t(locale, "shopPage.body");

  useEffect(() => {
    setActiveQuery(normalizedQuery);
    setDraft(createDraft(normalizedQuery));
  }, [normalizedQuery, searchParamsKey]);

  useEffect(() => {
    if (!filtersOpen) {
      return;
    }

    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;

    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setFiltersOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [filtersOpen]);

  function openFilters() {
    setDraft(createDraft(activeQuery));
    setFiltersOpen(true);
  }

  function applyFilters() {
    const nextQuery = {
      page: 1,
      pageSize: activeQuery.pageSize,
      categories: showCategoryFilter
        ? [...draft.categories]
        : [lockedCategory!.slug],
      sizes: [...draft.sizes],
      colors: [...draft.colors],
      price: draft.price,
      onSale: draft.onSale,
    };

    setActiveQuery(nextQuery);
    router.push(buildShopHref(1, draft, pathname, showCategoryFilter));
    setFiltersOpen(false);
  }

  function clearFilters() {
    const clearedQuery = {
      page: 1,
      pageSize: activeQuery.pageSize,
      categories: showCategoryFilter ? [] : [lockedCategory!.slug],
      sizes: [],
      colors: [],
      price: undefined,
      onSale: false,
    };

    setActiveQuery(clearedQuery);
    setDraft(createDraft(clearedQuery));
    router.push(pathname);
    setFiltersOpen(false);
  }

  if (!collection) {
    return (
      <div className="relative left-1/2 w-screen -translate-x-1/2 space-y-5 px-3 sm:px-4 lg:px-5 xl:px-6 lg:space-y-6">
        {/* Header skeleton */}
        <div className="space-y-2 pt-1">
          <div className="skeleton h-2.5 w-16 rounded-sm" />
          <div className="skeleton h-7 w-48 rounded-sm" />
          <div className="skeleton h-3.5 w-72 rounded-sm" />
        </div>
        {/* Filter bar skeleton */}
        <div className="flex items-center justify-between border-y border-charcoal/8 py-3">
          <div className="skeleton h-9 w-24 rounded-sm" />
          <div className="skeleton h-3 w-8 rounded-sm" />
        </div>
        {/* Product grid skeleton */}
        <div className="grid grid-cols-2 gap-x-2 gap-y-5 sm:gap-x-3 sm:gap-y-6 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="space-y-3">
              <div className="skeleton aspect-[0.78] w-full" />
              <div className="space-y-1.5">
                <div className="skeleton h-3 w-3/4 rounded-sm" />
                <div className="skeleton h-3 w-1/3 rounded-sm" />
              </div>
              <div className="flex gap-1.5">
                {Array.from({ length: 3 }).map((_, j) => (
                  <div key={j} className="skeleton h-4 w-4 rounded-sm" />
                ))}
              </div>
              <div className="skeleton h-10 w-full rounded-sm" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <>
      <div
        dir={getDirection(locale)}
        className="relative left-1/2 w-screen -translate-x-1/2 space-y-5 px-3 sm:px-4 lg:px-5 xl:px-6 lg:space-y-6"
      >
        <section className="space-y-2">
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-charcoal/46">
            {eyebrow}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3 md:items-end">
            <div
              className={cn(
                "space-y-1.5",
                locale === "ar" ? "text-right" : "text-left",
              )}
            >
              <h1 className="text-[24px] font-medium tracking-[-0.03em] text-charcoal sm:text-[28px] md:text-[30px]">
                {title}
              </h1>
              <p className="max-w-[34rem] text-sm leading-6 text-charcoal/60">
                {body}
              </p>
            </div>
            <div className="shrink-0 text-[11px] font-medium uppercase tracking-[0.16em] text-charcoal/46 sm:pt-1 sm:text-right">
              {collection.totalItems} {t(locale, "shopPage.results")}
            </div>
          </div>
        </section>

        <section>
          <div className="space-y-4 sm:space-y-5">
            <div className="flex items-center justify-between gap-3 border-y border-charcoal/8 py-2.5 sm:py-3">
              <button
                type="button"
                onClick={openFilters}
                className="inline-flex min-h-[2.75rem] items-center gap-2.5 border border-charcoal/12 px-3.5 py-2.5 text-[11px] font-medium uppercase tracking-[0.16em] text-charcoal transition-colors hover:border-charcoal/24 sm:min-h-0 sm:px-4 sm:py-3"
              >
                <span>{t(locale, "shopPage.filters")}</span>
                {filterCount > 0 ? (
                  <span className="border border-charcoal/12 px-1.5 py-0.5 text-[10px]">
                    {filterCount}
                  </span>
                ) : null}
              </button>
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-charcoal/46">
                {collection.page}/{collection.totalPages}
              </p>
            </div>

            {collection.items.length > 0 ? (
              <div className="grid grid-cols-2 gap-x-2 gap-y-5 sm:gap-x-3 sm:gap-y-6 lg:grid-cols-3 xl:grid-cols-4">
                {collection.items.map((product) => (
                  <ShopCollectionCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div className="border border-charcoal/8 px-5 py-10 text-center text-sm text-charcoal/58">
                {t(locale, "shopPage.noResults")}
              </div>
            )}

            {collection.totalPages > 1 ? (
              <nav
                aria-label="Shop pagination"
                className="flex flex-wrap items-center justify-center gap-1.5 border-t border-charcoal/8 pt-5 sm:gap-2 sm:pt-6"
              >
                {collection.page > 1 ? (
                  <Link
                    href={buildShopHref(
                      collection.page - 1,
                      paginationDraft,
                      pathname,
                      showCategoryFilter,
                    )}
                    className="border border-charcoal/12 px-3 py-2.5 text-[11px] font-medium uppercase tracking-[0.16em] text-charcoal transition-colors hover:border-charcoal/24 sm:px-4 sm:py-3"
                  >
                    {t(locale, "shopPage.previousPage")}
                  </Link>
                ) : null}

                {Array.from(
                  { length: collection.totalPages },
                  (_, index) => index + 1,
                ).map((pageNumber) => {
                  const active = pageNumber === collection.page;

                  return (
                    <Link
                      key={`page-${pageNumber}`}
                      href={buildShopHref(
                        pageNumber,
                        paginationDraft,
                        pathname,
                        showCategoryFilter,
                      )}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "min-w-[2.5rem] border px-2.5 py-2.5 text-center text-[11px] font-medium uppercase tracking-[0.16em] transition-colors sm:min-w-[2.75rem] sm:px-3 sm:py-3",
                        active
                          ? "border-charcoal bg-charcoal text-cream"
                          : "border-charcoal/12 text-charcoal hover:border-charcoal/24",
                      )}
                    >
                      {pageNumber}
                    </Link>
                  );
                })}

                {collection.page < collection.totalPages ? (
                  <Link
                    href={buildShopHref(
                      collection.page + 1,
                      paginationDraft,
                      pathname,
                      showCategoryFilter,
                    )}
                    className="border border-charcoal/12 px-3 py-2.5 text-[11px] font-medium uppercase tracking-[0.16em] text-charcoal transition-colors hover:border-charcoal/24 sm:px-4 sm:py-3"
                  >
                    {t(locale, "shopPage.nextPage")}
                  </Link>
                ) : null}
              </nav>
            ) : null}
          </div>
        </section>
      </div>

      <FilterDrawer
        isOpen={filtersOpen}
        locale={locale}
        draft={draft}
        filters={collection.filters}
        showCategoryFilter={showCategoryFilter}
        onClose={() => setFiltersOpen(false)}
        onApply={applyFilters}
        onClear={clearFilters}
        onToggleCategory={(value) =>
          setDraft((current) => ({
            ...current,
            categories: toggleValue(current.categories, value),
          }))
        }
        onToggleSize={(value) =>
          setDraft((current) => ({
            ...current,
            sizes: toggleValue(current.sizes, value),
          }))
        }
        onToggleColor={(value) =>
          setDraft((current) => ({
            ...current,
            colors: toggleValue(current.colors, value),
          }))
        }
        onSelectPrice={(value) =>
          setDraft((current) => ({ ...current, price: value }))
        }
        onToggleSale={() =>
          setDraft((current) => ({ ...current, onSale: !current.onSale }))
        }
      />
    </>
  );
}
