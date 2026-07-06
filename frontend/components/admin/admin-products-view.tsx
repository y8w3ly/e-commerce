"use client";

import {
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  MoreHorizontal,
  Plus,
  Search,
  Upload,
  X,
  Eye,
  EyeOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { StatCard } from "@/components/ui/stat-card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  archiveProduct,
  calculateProductStats,
  calculateProfitPreview,
  createEmptyProductDraft,
  createProduct,
  deleteProduct,
  emptyProductFilters,
  filterProducts,
  generateVariantsFromSelections,
  getAdminProductsSnapshot,
  getProductStockBreakdown,
  getProductStockSummary,
  productCategoryOptions,
  validateProductDraft,
  subscribeAdminProducts,
  toggleProductPublished,
  updateProduct,
  duplicateProduct,
  type GlobalColor,
  type GlobalSize,
  type Product,
  type ProductColorImage,
  type ProductDraftInput,
  type ProductFilters,
  type ProductStatus,
} from "@/lib/admin-products";
import { ApiError } from "@/lib/api-client";
import { useLocaleStore } from "@/lib/stores/locale-store";
import { cn, formatCurrency, getDirection, slugify } from "@/lib/utils";
import type { Locale } from "@/lib/types";

// ─── helpers ──────────────────────────────────────────────────────────────────

function fmt(n: number, locale: Locale) {
  return new Intl.NumberFormat(locale === "ar" ? "ar-DZ" : "fr-DZ").format(n);
}

function extractSaveErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const body = error.body;
    if (typeof body === "string" && body.trim()) {
      return body;
    }
    if (body && typeof body === "object") {
      if ("detail" in body && typeof body.detail === "string") {
        return body.detail;
      }
      for (const value of Object.values(body)) {
        if (typeof value === "string" && value.trim()) {
          return value;
        }
        if (Array.isArray(value)) {
          const first = value.find((item) => typeof item === "string" && item.trim());
          if (typeof first === "string") {
            return first;
          }
        }
      }
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return "Erreur";
}

const STATUS_LABEL: Record<ProductStatus, string> = {
  published: "Publié",
  draft: "Brouillon",
  archived: "Archivé",
};
const STATUS_VARIANT: Record<ProductStatus, BadgeProps["variant"]> = {
  published: "published",
  draft: "draft",
  archived: "archived",
};

// ─── product form sheet ───────────────────────────────────────────────────────

function ColorChip({
  color,
  selected,
  onClick,
}: {
  color: GlobalColor;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex items-center gap-1.5 border px-2 py-1 text-xs transition-colors",
        selected
          ? "border-charcoal bg-charcoal/5"
          : "border-charcoal/15 hover:border-charcoal/30",
      )}
    >
      <span
        className="h-3 w-3 rounded-full border border-charcoal/20"
        style={{ backgroundColor: color.hex }}
      />
      {color.nameFr}
      {selected && <X className="h-3 w-3" />}
    </button>
  );
}

function SizeChip({
  size,
  selected,
  onClick,
}: {
  size: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "border px-2 py-1 text-xs transition-colors",
        selected
          ? "border-charcoal bg-charcoal text-cream"
          : "border-charcoal/15 hover:border-charcoal/30",
      )}
    >
      {size}
    </button>
  );
}

function ProductForm({
  initialDraft,
  productId,
  colors,
  sizes,
  onSave,
  onCancel,
  isEdit,
}: {
  initialDraft: ProductDraftInput;
  productId?: string;
  colors: GlobalColor[];
  sizes: GlobalSize[];
  onSave: (draft: ProductDraftInput) => Promise<void>;
  onCancel: () => void;
  isEdit: boolean;
}) {
  const [draft, setDraft] = useState<ProductDraftInput>(initialDraft);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function createDraftColorImage(
    colorId: string,
    order: number,
    isPrimary = false,
  ): ProductColorImage {
    return {
      id: `new-${colorId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      colorId,
      image: "",
      order,
      isPrimary,
      file: undefined,
    };
  }

  function normalizeColorImages(images: ProductColorImage[]) {
    const byColorOrder = new Map<string, number>();
    const normalized = images.map((image) => ({ ...image }));
    const primaryImageId =
      normalized.find((image) => image.isPrimary)?.id ?? normalized[0]?.id;

    for (const image of normalized) {
      const nextOrder = byColorOrder.get(image.colorId) ?? 0;
      image.order = nextOrder;
      image.isPrimary = image.id === primaryImageId;
      byColorOrder.set(image.colorId, nextOrder + 1);
    }

    return normalized;
  }

  function set<K extends keyof ProductDraftInput>(
    key: K,
    value: ProductDraftInput[K],
  ) {
    setDraft((prev) => ({ ...prev, [key]: value }));
  }

  function toggleColor(colorId: string) {
    const next = draft.colorIds.includes(colorId)
      ? draft.colorIds.filter((id) => id !== colorId)
      : [...draft.colorIds, colorId];
    const activeColors = colors.filter((c) => next.includes(c.id));
    const existingImages = draft.colorImages.filter((ci) =>
      next.includes(ci.colorId),
    );
    const newImages: ProductColorImage[] = activeColors
      .filter((c) => !draft.colorImages.some((ci) => ci.colorId === c.id))
      .map((c, i) => ({
        ...createDraftColorImage(
          c.id,
          i,
          existingImages.length === 0 && i === 0,
        ),
      }));
    const regenerated = generateVariantsFromSelections(
      productId ?? "",
      next,
      draft.sizes,
      colors,
      draft.sellPrice,
      draft.variants,
    );
    set("colorIds", next);
    set("colorImages", normalizeColorImages([...existingImages, ...newImages]));
    set("variants", regenerated);
  }

  function toggleSize(size: string) {
    const next = draft.sizes.includes(size)
      ? draft.sizes.filter((s) => s !== size)
      : [...draft.sizes, size];
    const regenerated = generateVariantsFromSelections(
      productId ?? "",
      draft.colorIds,
      next,
      colors,
      draft.sellPrice,
      draft.variants,
    );
    set("sizes", next);
    set("variants", regenerated);
  }

  function addColorImage(colorId: string) {
    const nextImages = normalizeColorImages([
      ...draft.colorImages,
      createDraftColorImage(
        colorId,
        draft.colorImages.filter((ci) => ci.colorId === colorId).length,
        draft.colorImages.length === 0,
      ),
    ]);
    set("colorImages", nextImages);
  }

  function updateColorImage(imageId: string, file: File) {
    set(
      "colorImages",
      draft.colorImages.map((ci) =>
        ci.id === imageId
          ? { ...ci, image: URL.createObjectURL(file), file }
          : ci,
      ),
    );
  }

  function removeColorImage(imageId: string) {
    const remainingImages = normalizeColorImages(
      draft.colorImages.filter((ci) => ci.id !== imageId),
    );
    set("colorImages", remainingImages);
  }

  function setPrimaryColorImage(imageId: string) {
    set(
      "colorImages",
      draft.colorImages.map((ci) => ({
        ...ci,
        isPrimary: ci.id === imageId,
      })),
    );
  }

  function updateVariantStock(variantId: string, stockQty: number) {
    set(
      "variants",
      draft.variants.map((v) => (v.id === variantId ? { ...v, stockQty } : v)),
    );
  }

  function toggleVariantActive(variantId: string) {
    set(
      "variants",
      draft.variants.map((v) =>
        v.id === variantId ? { ...v, isActive: !v.isActive } : v,
      ),
    );
  }

  const profit = calculateProfitPreview(
    draft.buyPrice,
    draft.sellPrice,
    draft.salePrice,
    draft.salePercent,
  );
  const colorImageGroups = draft.colorIds.map((colorId) => ({
    colorId,
    color: colors.find((c) => c.id === colorId),
    images: draft.colorImages
      .filter((ci) => ci.colorId === colorId)
      .sort((a, b) => a.order - b.order),
  }));
  const availableSizes = sizes.filter(
    (size) => size.isActive || draft.sizes.includes(size.label),
  );

  function handleSubmit() {
    const validationErrors = validateProductDraft(draft, colors);
    if (validationErrors.length > 0) {
      setError(validationErrors[0].message);
      return;
    }

    startTransition(async () => {
      try {
        setError("");
        await onSave(draft);
      } catch (err) {
        setError(extractSaveErrorMessage(err));
      }
    });
  }

  return (
    <div className="flex flex-col gap-6">
      {/* basic info */}
      <section className="space-y-3">
        <h3 className="text-xs font-medium uppercase tracking-[0.14em] text-charcoal/50">
          Informations
        </h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>
              Nom <span className="text-red-500">*</span>
            </Label>
            <Input
              value={draft.nameFr}
              onChange={(e) => {
                set("nameFr", e.target.value);
                set("slug", slugify(e.target.value));
              }}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Slug</Label>
            <Input
              value={draft.slug}
              onChange={(e) => set("slug", e.target.value)}
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label>
            Catégorie <span className="text-red-500">*</span>
          </Label>
          <Select
            value={draft.category}
            onValueChange={(v) => set("category", v as typeof draft.category)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Choisir…" />
            </SelectTrigger>
            <SelectContent>
              {productCategoryOptions.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </section>

      {/* pricing */}
      <section className="space-y-3">
        <h3 className="text-xs font-medium uppercase tracking-[0.14em] text-charcoal/50">
          Prix
        </h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>
              Prix d&apos;achat (DZD) <span className="text-red-500">*</span>
            </Label>
            <Input
              type="number"
              min={0}
              value={draft.buyPrice}
              onChange={(e) => set("buyPrice", Number(e.target.value))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>
              Prix de vente (DZD) <span className="text-red-500">*</span>
            </Label>
            <Input
              type="number"
              min={0}
              value={draft.sellPrice}
              onChange={(e) => set("sellPrice", Number(e.target.value))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Prix promo (DZD)</Label>
            <Input
              type="number"
              min={0}
              value={draft.salePrice ?? ""}
              onChange={(e) =>
                set(
                  "salePrice",
                  e.target.value ? Number(e.target.value) : undefined,
                )
              }
              placeholder="Optionnel"
            />
          </div>
        </div>
        {draft.buyPrice > 0 && draft.sellPrice > 0 && (
          <p className="text-xs text-charcoal/50">
            Marge : {formatCurrency(profit.profitUnit, "fr")} (
            {profit.marginPercent.toFixed(0)}%)
            {draft.salePrice && (
              <>
                {" "}
                · Promo : {formatCurrency(profit.profitWithPromo, "fr")} (
                {profit.marginWithPromoPercent.toFixed(0)}%)
              </>
            )}
          </p>
        )}
      </section>

      {/* visibility */}
      <section className="space-y-3">
        <h3 className="text-xs font-medium uppercase tracking-[0.14em] text-charcoal/50">
          Visibilité
        </h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Statut</Label>
            <Select
              value={draft.status}
              onValueChange={(v) => set("status", v as ProductStatus)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Brouillon</SelectItem>
                <SelectItem value="published">Publié</SelectItem>
                <SelectItem value="archived">Archivé</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </section>

      {/* colors */}
      <section className="space-y-3">
        <h3 className="text-xs font-medium uppercase tracking-[0.14em] text-charcoal/50">
          Couleurs
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {colors
            .filter((c) => c.isActive)
            .map((c) => (
              <ColorChip
                key={c.id}
                color={c}
                selected={draft.colorIds.includes(c.id)}
                onClick={() => toggleColor(c.id)}
              />
            ))}
        </div>
        {draft.colorImages.length > 0 && (
          <div className="space-y-2">
            <Label>Images par couleur</Label>
            <div className="space-y-3">
              {colorImageGroups.map(({ colorId, color, images }) => (
                <div
                  key={colorId}
                  className="space-y-2 border border-charcoal/10 bg-white/70 p-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      {color ? (
                        <span
                          className="h-3 w-3 rounded-full border border-charcoal/20 shrink-0"
                          style={{ backgroundColor: color.hex }}
                        />
                      ) : null}
                      <div>
                        <p className="text-xs font-medium text-charcoal">
                          {color?.nameFr ?? colorId}
                        </p>
                        <p className="text-[11px] text-charcoal/46">
                          {images.length} image
                          {images.length !== 1 ? "s" : ""}
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 rounded-none text-[11px]"
                      onClick={() => addColorImage(colorId)}
                    >
                      <Plus className="me-1 h-3.5 w-3.5" />
                      Ajouter
                    </Button>
                  </div>

                  {images.length > 0 ? (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {images.map((ci, imageIndex) => (
                        <div
                          key={ci.id}
                          className="space-y-2 border border-charcoal/10 bg-white p-2"
                        >
                          <label className="flex min-h-[5rem] cursor-pointer items-center gap-2 border border-dashed border-charcoal/15 px-3 py-2 text-xs text-charcoal/50 transition-colors hover:border-charcoal/30">
                            <input
                              type="file"
                              accept="image/*"
                              className="sr-only"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                updateColorImage(ci.id, file);
                              }}
                            />
                            {ci.image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={ci.image}
                                alt=""
                                className="h-12 w-12 object-cover shrink-0"
                              />
                            ) : (
                              <Upload className="h-3.5 w-3.5 shrink-0" />
                            )}
                            <span className="truncate">
                              {ci.image
                                ? `Image ${imageIndex + 1}`
                                : `Choisir image ${imageIndex + 1}`}
                            </span>
                          </label>
                          <div className="flex items-center justify-between gap-2">
                            <Button
                              type="button"
                              variant={ci.isPrimary ? "default" : "outline"}
                              size="sm"
                              className="h-8 rounded-none text-[11px]"
                              onClick={() => setPrimaryColorImage(ci.id)}
                            >
                              {ci.isPrimary ? "Principale" : "Définir"}
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-8 rounded-none px-2 text-[11px] text-charcoal/54"
                              onClick={() => removeColorImage(ci.id)}
                            >
                              Supprimer
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="border border-dashed border-charcoal/14 px-3 py-4 text-xs text-charcoal/44">
                      Aucune image pour cette couleur.
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* sizes */}
      <section className="space-y-3">
        <h3 className="text-xs font-medium uppercase tracking-[0.14em] text-charcoal/50">
          Tailles
        </h3>
        {availableSizes.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {availableSizes.map((size) => (
              <SizeChip
                key={size.id}
                size={size.label}
                selected={draft.sizes.includes(size.label)}
                onClick={() => toggleSize(size.label)}
              />
            ))}
          </div>
        ) : (
          <div className="border border-dashed border-charcoal/14 px-3 py-3 text-xs text-charcoal/44">
            Aucune taille disponible. Ajoutez-en depuis Parametres &gt; Tailles.
          </div>
        )}
      </section>

      {/* variants */}
      {draft.variants.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-xs font-medium uppercase tracking-[0.14em] text-charcoal/50">
            Variantes ({draft.variants.length})
          </h3>
          <div className="border border-charcoal/10">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Couleur</TableHead>
                  <TableHead>Taille</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead>Actif</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {draft.variants.map((v) => (
                  <TableRow key={v.id}>
                    <TableCell className="text-xs">{v.colorNameFr}</TableCell>
                    <TableCell className="text-xs">{v.size}</TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min={0}
                        value={v.stockQty}
                        onChange={(e) =>
                          updateVariantStock(
                            v.id,
                            Math.max(0, Number(e.target.value)),
                          )
                        }
                        className="h-7 w-20 text-xs"
                      />
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={v.isActive}
                        onCheckedChange={() => toggleVariantActive(v.id)}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex items-center justify-end gap-2 border-t border-charcoal/10 pt-4">
        <Button variant="secondary" size="sm" onClick={onCancel}>
          Annuler
        </Button>
        <Button size="sm" disabled={isPending} onClick={handleSubmit}>
          {isEdit ? "Mettre à jour" : "Créer le produit"}
        </Button>
      </div>
    </div>
  );
}

// ─── product form dialog ──────────────────────────────────────────────────────

function ProductFormDialog({
  mode,
  product,
  colors,
  sizes,
  onClose,
}: {
  mode: "create" | "edit" | null;
  product: Product | null;
  colors: GlobalColor[];
  sizes: GlobalSize[];
  onClose: (refresh?: boolean) => void;
}) {
  if (!mode) return null;

  const initialDraft: ProductDraftInput =
    mode === "edit" && product
      ? {
          nameFr: product.nameFr,
          slug: product.slug,
          category: product.category,
          buyPrice: product.buyPrice,
          sellPrice: product.sellPrice,
          salePrice: product.salePrice,
          salePercent: product.salePercent,
          isFeatured: product.isFeatured,
          status: product.status,
          colorIds: [...product.colorIds],
          sizes: [...product.sizes],
          colorImages: product.colorImages.map((ci) => ({ ...ci })),
          variants: product.variants.map((v) => ({ ...v })),
        }
      : createEmptyProductDraft();

  async function handleSave(draft: ProductDraftInput) {
    if (mode === "edit" && product) {
      await updateProduct(product.id, draft);
    } else {
      await createProduct(draft);
    }
    onClose(true);
  }

  return (
    <Dialog
      open={Boolean(mode)}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {mode === "edit" ? "Modifier le produit" : "Nouveau produit"}
          </DialogTitle>
        </DialogHeader>
        <ProductForm
          initialDraft={initialDraft}
          productId={product?.id}
          colors={colors}
          sizes={sizes}
          onSave={handleSave}
          onCancel={() => onClose()}
          isEdit={mode === "edit"}
        />
      </DialogContent>
    </Dialog>
  );
}

// ─── main view ────────────────────────────────────────────────────────────────

export function AdminProductsView() {
  const locale = useLocaleStore((s) => s.locale);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const snapshot = useSyncExternalStore(
    subscribeAdminProducts,
    getAdminProductsSnapshot,
  );
  const editProductId = searchParams.get("edit") ?? "";

  const [filters, setFilters] = useState<ProductFilters>(emptyProductFilters);
  const deferredQuery = useDeferredValue(filters.query);
  const [formMode, setFormMode] = useState<"create" | "edit" | null>(null);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [stockProduct, setStockProduct] = useState<Product | null>(null);
  const [isPending, startTransition] = useTransition();

  const effectiveFilters = { ...filters, query: deferredQuery };
  const filtered = useMemo(
    () => filterProducts(snapshot.products, effectiveFilters),
    [snapshot.products, effectiveFilters],
  );
  const stats = calculateProductStats(snapshot.products);

  function setFilter<K extends keyof ProductFilters>(
    key: K,
    value: ProductFilters[K],
  ) {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  function openEdit(product: Product) {
    setEditProduct(product);
    setFormMode("edit");
  }

  useEffect(() => {
    if (!editProductId) return;
    const product = snapshot.products.find((item) => item.id === editProductId);
    if (!product) return;
    if (formMode === "edit" && editProduct?.id === product.id) return;
    setEditProduct(product);
    setFormMode("edit");
  }, [editProductId, editProduct?.id, formMode, snapshot.products]);

  function clearEditQueryParam() {
    if (!editProductId) return;
    const params = new URLSearchParams(searchParams.toString());
    params.delete("edit");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  async function togglePublished(product: Product) {
    startTransition(async () => {
      await toggleProductPublished(product.id);
    });
  }

  async function handleDuplicate(product: Product) {
    startTransition(async () => {
      await duplicateProduct(product.id);
    });
  }

  async function handleArchive(product: Product) {
    startTransition(async () => {
      await archiveProduct(product.id);
    });
  }

  async function handleDelete() {
    if (!deleteId) return;
    startTransition(async () => {
      await deleteProduct(deleteId);
      setDeleteId(null);
    });
  }

  return (
    <div className="space-y-5" dir={getDirection(locale)}>
      {/* header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-medium tracking-tight text-charcoal">
            Produits
          </h1>
          <p className="mt-0.5 text-sm text-charcoal/56">
            Catalogue et gestion du stock
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => {
            setEditProduct(null);
            setFormMode("create");
          }}
        >
          <Plus className="h-4 w-4 me-1" /> Nouveau produit
        </Button>
      </div>

      {/* stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          { label: "Total", value: fmt(stats.totalProducts, locale) },
          { label: "Publiés", value: fmt(stats.publishedProducts, locale) },
          { label: "Brouillons", value: fmt(stats.draftProducts, locale) },
          { label: "En promo", value: fmt(stats.saleProducts, locale) },
          { label: "Stock bas", value: fmt(stats.lowStockVariants, locale) },
        ].map(({ label, value }) => (
          <StatCard key={label} label={label} value={value} />
        ))}
      </div>

      {/* filters */}
      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-48">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-charcoal/40" />
          <Input
            placeholder="Rechercher…"
            value={filters.query}
            onChange={(e) => setFilter("query", e.target.value)}
            className="pl-8"
          />
        </div>
        <Select
          value={filters.category}
          onValueChange={(v) =>
            setFilter("category", v as typeof filters.category)
          }
        >
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Catégorie" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes catégories</SelectItem>
            {productCategoryOptions.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={filters.status}
          onValueChange={(v) => setFilter("status", v as typeof filters.status)}
        >
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Statut" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous statuts</SelectItem>
            <SelectItem value="published">Publié</SelectItem>
            <SelectItem value="draft">Brouillon</SelectItem>
            <SelectItem value="archived">Archivé</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={filters.stock}
          onValueChange={(v) => setFilter("stock", v as typeof filters.stock)}
        >
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Stock" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tout stock</SelectItem>
            <SelectItem value="in_stock">En stock</SelectItem>
            <SelectItem value="low_stock">Stock bas</SelectItem>
            <SelectItem value="out_of_stock">Rupture</SelectItem>
          </SelectContent>
        </Select>
        {JSON.stringify(filters) !== JSON.stringify(emptyProductFilters) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setFilters(emptyProductFilters)}
          >
            <X className="h-3.5 w-3.5 me-1" /> Réinitialiser
          </Button>
        )}
      </div>

      {/* table */}
      <div className="overflow-x-auto border border-charcoal/10 bg-white/80">
        <Table className="min-w-[560px]">
          <TableHeader>
            <TableRow>
              <TableHead>Produit</TableHead>
              <TableHead>Catégorie</TableHead>
              <TableHead>Prix</TableHead>
              <TableHead>Stock</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="py-10 text-center text-charcoal/40"
                >
                  Aucun produit
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((product) => {
                const primaryImage =
                  product.colorImages.find((ci) => ci.isPrimary) ??
                  product.colorImages[0];

                return (
                  <TableRow key={product.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {primaryImage?.image ? (
                          <div className="relative h-10 w-10 shrink-0 bg-sand overflow-hidden rounded-sm">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={primaryImage.image}
                              alt={product.nameFr}
                              className="h-full w-full object-cover"
                            />
                          </div>
                        ) : (
                          <div className="h-10 w-10 shrink-0 bg-sand rounded-sm" />
                        )}
                        <div>
                          <p className="font-medium text-charcoal">
                            {product.nameFr}
                          </p>
                          <p className="text-xs text-charcoal/40">
                            {product.slug}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-charcoal/60">
                      {product.category}
                    </TableCell>
                    <TableCell>
                      <p className="font-medium">
                        {formatCurrency(product.sellPrice, locale)}
                      </p>
                      {product.salePrice && (
                        <p className="text-xs text-rose">
                          {formatCurrency(product.salePrice, locale)}
                        </p>
                      )}
                    </TableCell>
                    <TableCell>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="!h-8 !rounded-none !border-charcoal/12 !px-3 !text-[10px] !font-medium !uppercase !tracking-[0.16em]"
                        onClick={() => setStockProduct(product)}
                      >
                        Voir le stock
                      </Button>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <Badge variant={STATUS_VARIANT[product.status]}>
                          {STATUS_LABEL[product.status]}
                        </Badge>
                        {product.isFeatured && (
                          <Badge variant="sale">Mis en avant</Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={isPending}
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openEdit(product)}>
                            Modifier
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => togglePublished(product)}
                          >
                            {product.status === "published" ? (
                              <>
                                <EyeOff className="h-4 w-4" /> Dépublier
                              </>
                            ) : (
                              <>
                                <Eye className="h-4 w-4" /> Publier
                              </>
                            )}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleDuplicate(product)}
                          >
                            Dupliquer
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          {product.status !== "archived" && (
                            <DropdownMenuItem
                              onClick={() => handleArchive(product)}
                            >
                              Archiver
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            className="text-red-600"
                            onClick={() => setDeleteId(product.id)}
                          >
                            Supprimer
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
        <p className="border-t border-charcoal/8 px-3 py-2 text-xs text-charcoal/40">
          {fmt(filtered.length, locale)} produit
          {filtered.length !== 1 ? "s" : ""}
        </p>
      </div>

      {/* stock summary */}
      <Dialog
        open={Boolean(stockProduct)}
        onOpenChange={(open) => {
          if (!open) {
            setStockProduct(null);
          }
        }}
      >
        <DialogContent className="max-h-[86vh] max-w-3xl overflow-y-auto">
          {stockProduct ? (
            <>
              <DialogHeader>
                <DialogTitle>Résumé du stock</DialogTitle>
                <p className="text-[13px] text-charcoal/56">
                  {stockProduct.nameFr} · {stockProduct.slug}
                </p>
              </DialogHeader>

              {(() => {
                const summary = getProductStockSummary(stockProduct);
                const breakdown = getProductStockBreakdown(stockProduct);
                const summaryStateLabel =
                  summary.state === "out_of_stock"
                    ? "Rupture"
                    : summary.state === "low_stock"
                      ? "Stock bas"
                      : "En stock";
                const summaryVariant: BadgeProps["variant"] =
                  summary.state === "out_of_stock"
                    ? "cancelled"
                    : summary.state === "low_stock"
                      ? "unpaid"
                      : "paid";

                return (
                  <div className="mt-5 space-y-5">
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <div className="border border-charcoal/10 bg-almond/35 px-3 py-3">
                        <p className="text-[10px] uppercase tracking-[0.14em] text-charcoal/44">
                          Total
                        </p>
                        <p className="mt-1 text-[18px] font-medium text-charcoal">
                          {fmt(summary.totalStock, locale)}
                        </p>
                      </div>
                      <div className="border border-charcoal/10 bg-almond/35 px-3 py-3">
                        <p className="text-[10px] uppercase tracking-[0.14em] text-charcoal/44">
                          Variantes actives
                        </p>
                        <p className="mt-1 text-[18px] font-medium text-charcoal">
                          {fmt(summary.activeVariants, locale)}
                        </p>
                      </div>
                      <div className="border border-charcoal/10 bg-almond/35 px-3 py-3">
                        <p className="text-[10px] uppercase tracking-[0.14em] text-charcoal/44">
                          Stock bas
                        </p>
                        <p className="mt-1 text-[18px] font-medium text-charcoal">
                          {fmt(summary.lowStockVariants, locale)}
                        </p>
                      </div>
                      <div className="border border-charcoal/10 bg-almond/35 px-3 py-3">
                        <p className="text-[10px] uppercase tracking-[0.14em] text-charcoal/44">
                          Rupture
                        </p>
                        <p className="mt-1 text-[18px] font-medium text-charcoal">
                          {fmt(summary.outOfStockVariants, locale)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Badge variant={summaryVariant}>{summaryStateLabel}</Badge>
                      <span className="text-[12px] text-charcoal/52">
                        Détail par couleur et taille
                      </span>
                    </div>

                    <div className="space-y-3">
                      {breakdown.map((group) => (
                        <div
                          key={group.colorNameFr}
                          className="border border-charcoal/10 bg-white px-4 py-3"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-charcoal/72">
                              {group.colorNameFr}
                            </p>
                            <p className="text-[11px] uppercase tracking-[0.14em] text-charcoal/42">
                              {fmt(
                                group.variants.reduce(
                                  (sum, variant) => sum + variant.stockQty,
                                  0,
                                ),
                                locale,
                              )}{" "}
                              pièces
                            </p>
                          </div>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {group.variants.map((variant) => (
                              <span
                                key={`${group.colorNameFr}-${variant.size}`}
                                className={cn(
                                  "border border-charcoal/10 bg-almond px-2 py-1 text-[10px] uppercase tracking-[0.1em] text-charcoal/74",
                                  !variant.isActive && "opacity-45",
                                )}
                              >
                                {variant.size}: {fmt(variant.stockQty, locale)}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                      {breakdown.length === 0 ? (
                        <div className="border border-dashed border-charcoal/12 px-4 py-5 text-sm text-charcoal/46">
                          Aucune variante disponible pour ce produit.
                        </div>
                      ) : null}
                    </div>

                    <DialogFooter className="mt-6">
                      <DialogClose asChild>
                        <Button variant="secondary" size="sm">
                          Fermer
                        </Button>
                      </DialogClose>
                    </DialogFooter>
                  </div>
                );
              })()}
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* product form */}
      <ProductFormDialog
        mode={formMode}
        product={editProduct}
        colors={snapshot.colors}
        sizes={snapshot.sizes}
        onClose={() => {
          setFormMode(null);
          setEditProduct(null);
          clearEditQueryParam();
        }}
      />

      {/* delete confirm */}
      <Dialog
        open={Boolean(deleteId)}
        onOpenChange={(v) => {
          if (!v) setDeleteId(null);
        }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Supprimer le produit ?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-charcoal/60">
            Cette action est irréversible.
          </p>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="secondary" size="sm">
                Annuler
              </Button>
            </DialogClose>
            <Button
              variant="destructive"
              size="sm"
              disabled={isPending}
              onClick={handleDelete}
            >
              Supprimer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
