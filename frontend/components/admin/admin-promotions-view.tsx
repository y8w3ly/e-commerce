"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import {
  Plus,
  Trash2,
  MoreHorizontal,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  addHomepageFeaturedProduct,
  calculateDiscountedPrice,
  createCoupon,
  createProductPromotion,
  deleteCoupon,
  deleteProductPromotion,
  getAdminPromotionsSnapshot,
  getPromotionsStatsFromState,
  isCouponUsable,
  reorderHomepageFeaturedProducts,
  removeHomepageFeaturedProduct,
  refreshAdminPromotionsSnapshot,
  subscribeAdminPromotions,
  toggleCoupon,
  toggleProductPromotion,
  updateCoupon,
  updateHomepageFeaturedProduct,
  updateProductPromotion,
  updateTopBarSettings,
  type Coupon,
  type CouponInput,
  type CouponType,
  type FeaturedHomepageProductItem,
  type ProductPromotion,
  type ProductPromotionInput,
  type TopBarSettings,
} from "@/lib/admin-promotions";
import { ApiError } from "@/lib/api-client";
import { useLocaleStore } from "@/lib/stores/locale-store";
import { cn, formatCurrency, getDirection } from "@/lib/utils";
import type { Locale } from "@/lib/types";

// ─── helpers ──────────────────────────────────────────────────────────────────

function fmt(n: number, locale: Locale) {
  return new Intl.NumberFormat(locale === "ar" ? "ar-DZ" : "fr-DZ").format(n);
}

function fmtDate(v: string | undefined, locale: Locale) {
  if (!v) return "—";
  const d = new Date(v);
  if (isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-DZ" : "fr-DZ", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

function todayIsoDate(offsetDays = 0) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

function pickErrorMessage(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) {
    return value.trim();
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const nested = pickErrorMessage(item);
      if (nested) return nested;
    }
    return null;
  }
  if (typeof value === "object" && value !== null) {
    for (const nestedValue of Object.values(value)) {
      const nested = pickErrorMessage(nestedValue);
      if (nested) return nested;
    }
  }
  return null;
}

function getPromotionsActionErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const body = error.body;
    if (typeof body === "object" && body !== null) {
      const detail =
        "detail" in body && typeof body.detail === "string" ? body.detail : "";
      const limit =
        "limit" in body && typeof body.limit === "number"
          ? body.limit
          : HOMEPAGE_FEATURED_LIMIT;
      if (detail === "coupon-code-exists") {
        return "Ce code promo existe deja.";
      }
      if (detail === "featured-duplicate-product") {
        return "Ce produit est deja a la une.";
      }
      if (detail === "archived-product") {
        return "Les produits archives ne peuvent pas etre mis a la une.";
      }
      if (detail === "featured-limit-reached") {
        return `Limite de ${limit} produits a la une atteinte.`;
      }
      if (detail === "not found") {
        return "Element introuvable.";
      }
    }

    const nested = pickErrorMessage(body);
    if (nested) return nested;
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return "Une erreur est survenue.";
}

// ─── PROMOTIONS TAB ───────────────────────────────────────────────────────────

const EMPTY_PROMOTION: ProductPromotionInput = {
  name: "",
  percentage: 10,
  productIds: [],
  isActive: true,
  startsAt: undefined,
  endsAt: undefined,
};
const HOMEPAGE_FEATURED_LIMIT = 4;

function PromotionDialog({
  mode,
  initial,
  onClose,
}: {
  mode: "create" | "edit";
  initial: ProductPromotionInput & { id?: string };
  onClose: () => void;
}) {
  const snap = useSyncExternalStore(
    subscribeAdminPromotions,
    getAdminPromotionsSnapshot,
  );
  const [draft, setDraft] = useState<ProductPromotionInput>({
    name: initial.name,
    percentage: initial.percentage,
    productIds: [...initial.productIds],
    isActive: initial.isActive,
    startsAt: initial.startsAt,
    endsAt: initial.endsAt,
  });
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  const catalogProducts = snap.catalogProducts.filter(
    (p) => p.status !== "archived",
  );

  function toggleProduct(id: string) {
    setDraft((prev) => ({
      ...prev,
      productIds: prev.productIds.includes(id)
        ? prev.productIds.filter((p) => p !== id)
        : [...prev.productIds, id],
    }));
  }

  function handleSave() {
    if (!draft.name.trim()) {
      setError("Nom requis.");
      return;
    }
    if (draft.percentage <= 0 || draft.percentage >= 100) {
      setError("Pourcentage entre 1 et 99.");
      return;
    }
    if (draft.productIds.length === 0) {
      setError("Sélectionnez au moins un produit.");
      return;
    }
    startTransition(async () => {
      try {
        if (mode === "edit" && initial.id) {
          await updateProductPromotion(initial.id, draft);
        } else {
          await createProductPromotion(draft);
        }
        onClose();
      } catch (err) {
        setError(getPromotionsActionErrorMessage(err));
      }
    });
  }

  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "Nouvelle promotion" : "Modifier la promotion"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>Nom</Label>
            <Input
              value={draft.name}
              onChange={(e) =>
                setDraft((p) => ({ ...p, name: e.target.value }))
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label>Réduction (%)</Label>
            <Input
              type="number"
              min={1}
              max={99}
              value={draft.percentage}
              onChange={(e) =>
                setDraft((p) => ({ ...p, percentage: Number(e.target.value) }))
              }
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Date début</Label>
              <Input
                type="date"
                value={draft.startsAt ?? ""}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    startsAt: e.target.value || undefined,
                  }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Date fin</Label>
              <Input
                type="date"
                value={draft.endsAt ?? ""}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    endsAt: e.target.value || undefined,
                  }))
                }
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Switch
              id="promo-active"
              checked={draft.isActive}
              onCheckedChange={(v) => setDraft((p) => ({ ...p, isActive: v }))}
            />
            <Label htmlFor="promo-active">Active</Label>
          </div>
          <div className="space-y-2">
            <Label>
              Produits ({draft.productIds.length} sélectionné
              {draft.productIds.length !== 1 ? "s" : ""})
            </Label>
            <div className="max-h-48 overflow-y-auto border border-charcoal/10 divide-y divide-charcoal/8">
              {catalogProducts.map((p) => {
                const selected = draft.productIds.includes(p.id);
                const discounted = calculateDiscountedPrice(
                  p.sellPrice,
                  draft.percentage,
                );
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleProduct(p.id)}
                    className={cn(
                      "flex w-full items-center gap-2 px-3 py-2 text-left transition-colors hover:bg-charcoal/5",
                      selected && "bg-charcoal/5",
                    )}
                  >
                    <div
                      className={cn(
                        "h-4 w-4 shrink-0 border transition-colors",
                        selected
                          ? "border-charcoal bg-charcoal"
                          : "border-charcoal/30 bg-white",
                      )}
                    />
                    <span className="flex-1 text-sm">{p.nameFr}</span>
                    <span className="text-xs text-charcoal/50">
                      {formatCurrency(p.sellPrice, "fr")} →{" "}
                      {formatCurrency(discounted, "fr")}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary" size="sm">
              Annuler
            </Button>
          </DialogClose>
          <Button size="sm" disabled={isPending} onClick={handleSave}>
            {mode === "create" ? "Créer" : "Mettre à jour"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PromotionsTab({ locale }: { locale: Locale }) {
  const snap = useSyncExternalStore(
    subscribeAdminPromotions,
    getAdminPromotionsSnapshot,
  );
  const [formMode, setFormMode] = useState<"create" | "edit" | null>(null);
  const [editPromo, setEditPromo] = useState<ProductPromotion | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-charcoal/60">
          {snap.promotions.length} promotion
          {snap.promotions.length !== 1 ? "s" : ""}
        </p>
        <Button
          size="sm"
          onClick={() => {
            setEditPromo(null);
            setFormMode("create");
          }}
        >
          <Plus className="h-4 w-4 me-1" /> Nouvelle promotion
        </Button>
      </div>

      <div className="border border-charcoal/10 bg-white/80">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nom</TableHead>
              <TableHead>Réduction</TableHead>
              <TableHead>Produits</TableHead>
              <TableHead>Période</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {snap.promotions.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="py-8 text-center text-charcoal/40"
                >
                  Aucune promotion
                </TableCell>
              </TableRow>
            ) : (
              snap.promotions.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">{p.name}</TableCell>
                  <TableCell>
                    <Badge variant="sale">−{p.percentage}%</Badge>
                  </TableCell>
                  <TableCell className="text-charcoal/60">
                    {p.productIds.length} produit
                    {p.productIds.length !== 1 ? "s" : ""}
                  </TableCell>
                  <TableCell className="text-xs text-charcoal/60">
                    {p.startsAt ? fmtDate(p.startsAt, locale) : "—"} →{" "}
                    {p.endsAt ? fmtDate(p.endsAt, locale) : "—"}
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={p.isActive}
                      disabled={isPending}
                      onCheckedChange={() =>
                        startTransition(async () => {
                          await toggleProductPromotion(p.id);
                        })
                      }
                    />
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => {
                            setEditPromo(p);
                            setFormMode("edit");
                          }}
                        >
                          Modifier
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-red-600"
                          onClick={() => setDeleteId(p.id)}
                        >
                          Supprimer
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {formMode && (
        <PromotionDialog
          mode={formMode}
          initial={editPromo ? { ...editPromo } : EMPTY_PROMOTION}
          onClose={() => {
            setFormMode(null);
            setEditPromo(null);
          }}
        />
      )}

      <Dialog
        open={Boolean(deleteId)}
        onOpenChange={(v) => {
          if (!v) setDeleteId(null);
        }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Supprimer la promotion ?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-charcoal/60">
            Les produits ne seront plus réduits.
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
              onClick={() =>
                startTransition(async () => {
                  if (deleteId) {
                    await deleteProductPromotion(deleteId);
                    setDeleteId(null);
                  }
                })
              }
            >
              Supprimer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── COUPONS TAB ──────────────────────────────────────────────────────────────

const EMPTY_COUPON: CouponInput = {
  code: "",
  type: "percentage",
  value: 10,
  usageLimit: 0,
  isActive: true,
  validFrom: todayIsoDate(),
  validTo: todayIsoDate(30),
  singleUse: false,
  minimumOrderValue: undefined,
};

function CouponDialog({
  mode,
  initial,
  onClose,
}: {
  mode: "create" | "edit";
  initial: CouponInput & { id?: string };
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<CouponInput>({ ...initial });
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function handleSave() {
    if (!draft.code.trim()) {
      setError("Code requis.");
      return;
    }
    if (draft.value <= 0) {
      setError("Valeur invalide.");
      return;
    }
    if (draft.type === "percentage" && draft.value > 100) {
      setError("Pourcentage entre 1 et 100.");
      return;
    }
    if (draft.usageLimit < 0) {
      setError("La limite d'utilisation doit etre positive.");
      return;
    }
    if (!draft.validFrom || !draft.validTo) {
      setError("Les dates de validite sont requises.");
      return;
    }
    if (draft.validTo < draft.validFrom) {
      setError("La date de fin doit etre apres la date de debut.");
      return;
    }
    const normalizedDraft = draft.singleUse
      ? { ...draft, usageLimit: 1 }
      : draft;
    startTransition(async () => {
      try {
        if (mode === "edit" && initial.id) {
          await updateCoupon(initial.id, normalizedDraft);
        } else {
          await createCoupon(normalizedDraft);
        }
        onClose();
      } catch (err) {
        setError(getPromotionsActionErrorMessage(err));
      }
    });
  }

  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "Nouveau coupon" : "Modifier le coupon"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>Code</Label>
            <Input
              value={draft.code}
              onChange={(e) =>
                setDraft((p) => ({ ...p, code: e.target.value.toUpperCase() }))
              }
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select
                value={draft.type}
                onValueChange={(v) =>
                  setDraft((p) => ({ ...p, type: v as CouponType }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="percentage">Pourcentage</SelectItem>
                  <SelectItem value="fixed">Montant fixe</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Valeur ({draft.type === "percentage" ? "%" : "DZD"})</Label>
              <Input
                type="number"
                min={1}
                max={draft.type === "percentage" ? 100 : undefined}
                value={draft.value}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, value: Number(e.target.value) }))
                }
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Limite d&apos;utilisation (0 = illimité)</Label>
              <Input
                type="number"
                min={0}
                value={draft.usageLimit}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    usageLimit: Number(e.target.value),
                  }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Commande min. (DZD)</Label>
              <Input
                type="number"
                min={0}
                value={draft.minimumOrderValue ?? ""}
                placeholder="Aucun"
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    minimumOrderValue: e.target.value ? Number(e.target.value) : undefined,
                  }))
                }
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Valide du</Label>
              <Input
                type="date"
                value={draft.validFrom ?? ""}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    validFrom: e.target.value || "",
                  }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Valide jusqu&apos;au</Label>
              <Input
                type="date"
                value={draft.validTo ?? ""}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    validTo: e.target.value || "",
                  }))
                }
              />
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Switch
                id="coupon-active"
                checked={draft.isActive}
                onCheckedChange={(v) => setDraft((p) => ({ ...p, isActive: v }))}
              />
              <Label htmlFor="coupon-active">Actif</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="coupon-single-use"
                checked={draft.singleUse}
                onCheckedChange={(v) =>
                  setDraft((p) => ({
                    ...p,
                    singleUse: v,
                    usageLimit: v ? 1 : p.usageLimit,
                  }))
                }
              />
              <Label htmlFor="coupon-single-use">Usage unique</Label>
            </div>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary" size="sm">
              Annuler
            </Button>
          </DialogClose>
          <Button size="sm" disabled={isPending} onClick={handleSave}>
            {mode === "create" ? "Créer" : "Mettre à jour"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CouponsTab({ locale }: { locale: Locale }) {
  const snap = useSyncExternalStore(
    subscribeAdminPromotions,
    getAdminPromotionsSnapshot,
  );
  const [formMode, setFormMode] = useState<"create" | "edit" | null>(null);
  const [editCoupon, setEditCoupon] = useState<Coupon | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-charcoal/60">
          {snap.coupons.length} coupon{snap.coupons.length !== 1 ? "s" : ""}
        </p>
        <Button
          size="sm"
          onClick={() => {
            setEditCoupon(null);
            setFormMode("create");
          }}
        >
          <Plus className="h-4 w-4 me-1" /> Nouveau coupon
        </Button>
      </div>

      <div className="border border-charcoal/10 bg-white/80">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Valeur</TableHead>
              <TableHead>Utilisations</TableHead>
              <TableHead>Expiration</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {snap.coupons.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="py-8 text-center text-charcoal/40"
                >
                  Aucun coupon
                </TableCell>
              </TableRow>
            ) : (
              snap.coupons.map((c) => {
                const usable = isCouponUsable(c);
                return (
                  <TableRow key={c.id}>
                    <TableCell>
                      <code className="text-[13px] font-mono font-medium">
                        {c.code}
                      </code>
                    </TableCell>
                    <TableCell>
                      <Badge variant="sale">
                        {c.type === "percentage"
                          ? `−${c.value}%`
                          : `−${formatCurrency(c.value, locale)}`}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-charcoal/60">
                      <div className="flex flex-col gap-1">
                        <span>
                          {c.usageLimit > 0
                            ? `${fmt(c.usedCount, locale)} / ${fmt(c.usageLimit, locale)}`
                            : "Illimité"}
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {c.singleUse ? (
                            <Badge variant="secondary">Usage unique</Badge>
                          ) : null}
                          {c.usageLimit === 0 ? (
                            <Badge variant="secondary">Illimité</Badge>
                          ) : null}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-charcoal/60">
                      {fmtDate(c.validTo, locale)}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <Switch
                          checked={c.isActive}
                          disabled={isPending}
                          onCheckedChange={() =>
                            startTransition(async () => {
                              await toggleCoupon(c.id);
                            })
                          }
                        />
                        {!usable && c.isActive && (
                          <Badge variant="cancelled">Épuisé</Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => {
                              setEditCoupon(c);
                              setFormMode("edit");
                            }}
                          >
                            Modifier
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-red-600"
                            onClick={() => setDeleteId(c.id)}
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
      </div>

      {formMode && (
        <CouponDialog
          mode={formMode}
          initial={editCoupon ? { ...editCoupon } : EMPTY_COUPON}
          onClose={() => {
            setFormMode(null);
            setEditCoupon(null);
          }}
        />
      )}

      <Dialog
        open={Boolean(deleteId)}
        onOpenChange={(v) => {
          if (!v) setDeleteId(null);
        }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Supprimer le coupon ?</DialogTitle>
          </DialogHeader>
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
              onClick={() =>
                startTransition(async () => {
                  if (deleteId) {
                    await deleteCoupon(deleteId);
                    setDeleteId(null);
                  }
                })
              }
            >
              Supprimer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── FEATURED PRODUCTS TAB ────────────────────────────────────────────────────

function FeaturedProductsTab({ locale }: { locale: Locale }) {
  const snap = useSyncExternalStore(
    subscribeAdminPromotions,
    getAdminPromotionsSnapshot,
  );
  const [isPending, startTransition] = useTransition();
  const [addProductId, setAddProductId] = useState("");
  const [error, setError] = useState("");

  const featured = snap.featured;

  const catalogOptions = snap.catalogProducts
    .filter((p) => p.status !== "archived")
    .filter((p) => !featured.some((f) => f.productId === p.id));

  function move(item: FeaturedHomepageProductItem, dir: "up" | "down") {
    const sorted = [...featured].sort((a, b) => a.order - b.order);
    const idx = sorted.findIndex((f) => f.id === item.id);
    const swapIdx = dir === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= sorted.length) return;
    const updated = sorted.map((f, i) => {
      if (i === idx) return { id: f.id, order: sorted[swapIdx].order };
      if (i === swapIdx) return { id: f.id, order: sorted[idx].order };
      return { id: f.id, order: f.order };
    });
    startTransition(async () => {
      try {
        setError("");
        await reorderHomepageFeaturedProducts(updated);
      } catch (err) {
        setError(getPromotionsActionErrorMessage(err));
      }
    });
  }

  function handleAdd() {
    if (!addProductId) return;
    startTransition(async () => {
      try {
        setError("");
        const result = await addHomepageFeaturedProduct(addProductId, {
          isActive: true,
        });
        if ("code" in result && result.code === "featured-limit-reached") {
          setError(`Limite de ${result.limit} produits a la une atteinte.`);
          return;
        }
        setAddProductId("");
      } catch (err) {
        setError(getPromotionsActionErrorMessage(err));
      }
    });
  }

  const sorted = [...featured].sort((a, b) => a.order - b.order);
  const isAtLimit = sorted.length >= HOMEPAGE_FEATURED_LIMIT;

  return (
    <div className="space-y-4">
      <div className="flex items-end gap-2">
        <div className="flex-1 space-y-1.5">
          <div className="flex items-center justify-between gap-3">
            <Label>Ajouter un produit à la une</Label>
            <span className="text-[10px] uppercase tracking-[0.14em] text-charcoal/42">
              {sorted.length}/{HOMEPAGE_FEATURED_LIMIT}
            </span>
          </div>
          <Select value={addProductId} onValueChange={setAddProductId}>
            <SelectTrigger>
              <SelectValue placeholder="Choisir un produit…" />
            </SelectTrigger>
            <SelectContent>
              {catalogOptions.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.nameFr}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          size="sm"
          disabled={!addProductId || isPending || isAtLimit}
          onClick={handleAdd}
        >
          <Plus className="h-4 w-4 me-1" /> Ajouter
        </Button>
      </div>

      <p className="text-xs text-charcoal/46">
        Chaque produit garde automatiquement son image principale. La limite est
        fixée à {HOMEPAGE_FEATURED_LIMIT} produits.
      </p>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="border border-charcoal/10 bg-white/80">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ordre</TableHead>
              <TableHead>Produit</TableHead>
              <TableHead>Prix</TableHead>
              <TableHead>Actif</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {sorted.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="py-8 text-center text-charcoal/40"
                >
                  Aucun produit à la une
                </TableCell>
              </TableRow>
            ) : (
              sorted.map((item, idx) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <div className="flex flex-col gap-0.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0"
                        disabled={idx === 0 || isPending}
                        onClick={() => move(item, "up")}
                      >
                        <ChevronUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0"
                        disabled={idx === sorted.length - 1 || isPending}
                        onClick={() => move(item, "down")}
                      >
                        <ChevronDown className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/admin/products?edit=${item.productId}`}
                      className="group flex items-center gap-2"
                    >
                      {item.image ? (
                        <div className="relative h-8 w-8 shrink-0 bg-sand">
                          <Image
                            src={item.image}
                            alt={item.productNameFr}
                            fill
                            className="object-cover"
                            sizes="32px"
                          />
                        </div>
                      ) : (
                          <div className="h-8 w-8 shrink-0 bg-sand" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {item.productNameFr}
                        </p>
                        <p className="text-[11px] text-charcoal/42 transition-colors group-hover:text-charcoal/68">
                          {item.category}
                        </p>
                      </div>
                    </Link>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm font-medium text-charcoal">
                      {formatCurrency(item.sellPrice, locale)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={item.isActive}
                      disabled={isPending}
                      onCheckedChange={(v) =>
                        startTransition(async () => {
                          try {
                            setError("");
                            await updateHomepageFeaturedProduct(item.id, {
                              isActive: v,
                            });
                          } catch (err) {
                            setError(getPromotionsActionErrorMessage(err));
                          }
                        })
                      }
                    />
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={isPending}
                      onClick={() =>
                        startTransition(async () => {
                          try {
                            setError("");
                            await removeHomepageFeaturedProduct(item.id);
                          } catch (err) {
                            setError(getPromotionsActionErrorMessage(err));
                          }
                        })
                      }
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {featured.length === 0 && (
        <p className="text-sm text-charcoal/45">
          Aucun produit à la une. Ajoutez-en ici ou marquez un produit comme
          vedette dans Produits pour le retrouver automatiquement dans ce
          tableau.
        </p>
      )}
    </div>
  );
}

// ─── TOP BAR TAB ──────────────────────────────────────────────────────────────

function TopBarTab() {
  const snap = useSyncExternalStore(
    subscribeAdminPromotions,
    getAdminPromotionsSnapshot,
  );
  const [draft, setDraft] = useState<TopBarSettings>({ ...snap.topBar });
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setDraft({ ...snap.topBar });
  }, [snap.topBar]);

  function handleSave() {
    startTransition(async () => {
      try {
        setError("");
        await updateTopBarSettings(draft);
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      } catch (err) {
        setSaved(false);
        setError(getPromotionsActionErrorMessage(err));
      }
    });
  }

  return (
    <div className="max-w-lg space-y-4">
      <div className="flex items-center gap-3">
        <Switch
          id="topbar-visible"
          checked={draft.isVisible}
          onCheckedChange={(v) => setDraft((p) => ({ ...p, isVisible: v }))}
        />
        <Label htmlFor="topbar-visible">
          Barre promotionnelle visible sur le site
        </Label>
      </div>

      <div className="space-y-1.5">
        <Label>Texte (Français)</Label>
        <Input
          value={draft.textFr}
          onChange={(e) => setDraft((p) => ({ ...p, textFr: e.target.value }))}
        />
      </div>
      <div className="space-y-1.5">
        <Label>Texte (Arabe)</Label>
        <Input
          value={draft.textAr}
          onChange={(e) => setDraft((p) => ({ ...p, textAr: e.target.value }))}
          dir="rtl"
        />
      </div>
      <div className="space-y-1.5">
        <Label>Lien (optionnel)</Label>
        <Input
          value={draft.linkUrl ?? ""}
          placeholder="https://…"
          onChange={(e) =>
            setDraft((p) => ({ ...p, linkUrl: e.target.value || undefined }))
          }
        />
      </div>

      {draft.linkUrl && (
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>Texte du lien (FR)</Label>
            <Input
              value={draft.linkTextFr ?? ""}
              placeholder="Voir l'offre"
              onChange={(e) =>
                setDraft((p) => ({ ...p, linkTextFr: e.target.value || undefined }))
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label>Texte du lien (AR)</Label>
            <Input
              value={draft.linkTextAr ?? ""}
              placeholder="عرض العرض"
              dir="rtl"
              onChange={(e) =>
                setDraft((p) => ({ ...p, linkTextAr: e.target.value || undefined }))
              }
            />
          </div>
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <Button size="sm" disabled={isPending} onClick={handleSave}>
        {saved ? "Sauvegardé ✓" : "Enregistrer"}
      </Button>
    </div>
  );
}

// ─── MAIN VIEW ────────────────────────────────────────────────────────────────

export function AdminPromotionsView() {
  const locale = useLocaleStore((s) => s.locale);
  const snap = useSyncExternalStore(
    subscribeAdminPromotions,
    getAdminPromotionsSnapshot,
  );
  const [activeTab, setActiveTab] = useState<
    "promotions" | "coupons" | "featured" | "topbar"
  >("promotions");
  const stats = getPromotionsStatsFromState(
    snap.promotions,
    snap.coupons,
    snap.topBar,
    snap.featured,
  );

  useEffect(() => {
    void refreshAdminPromotionsSnapshot();

    const handleFocus = () => {
      void refreshAdminPromotionsSnapshot();
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void refreshAdminPromotionsSnapshot();
      }
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  return (
    <div className="space-y-5" dir={getDirection(locale)}>
      <div>
        <h1 className="text-2xl font-medium tracking-tight text-charcoal">
          Promotions
        </h1>
        <p className="mt-0.5 text-sm text-charcoal/56">
          Promotions, coupons, produits à la une et barre promo
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button
          type="button"
          className="w-full text-left"
          onClick={() => setActiveTab("promotions")}
        >
          <StatCard
            label="Promotions actives"
            value={stats.activePromotions}
            className={cn(
              "transition-colors",
              activeTab === "promotions" && "border-charcoal/25",
            )}
          />
        </button>
        <button
          type="button"
          className="w-full text-left"
          onClick={() => setActiveTab("coupons")}
        >
          <StatCard
            label="Coupons actifs"
            value={stats.activeCoupons}
            className={cn(
              "transition-colors",
              activeTab === "coupons" && "border-charcoal/25",
            )}
          />
        </button>
        <button
          type="button"
          className="w-full text-left"
          onClick={() => setActiveTab("featured")}
        >
          <StatCard
            label="Produits à la une"
            value={stats.featuredProducts}
            className={cn(
              "transition-colors",
              activeTab === "featured" && "border-charcoal/25",
            )}
          />
        </button>
        <button
          type="button"
          className="w-full text-left"
          onClick={() => setActiveTab("topbar")}
        >
          <StatCard
            label="Barre promo"
            value={stats.topBarActive ? "Active" : "Inactive"}
            className={cn(
              "transition-colors",
              activeTab === "topbar" && "border-charcoal/25",
            )}
          />
        </button>
      </div>

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as typeof activeTab)}>
        <TabsList>
          <TabsTrigger value="promotions">Promotions</TabsTrigger>
          <TabsTrigger value="coupons">Coupons</TabsTrigger>
          <TabsTrigger value="featured">À la une</TabsTrigger>
          <TabsTrigger value="topbar">Barre promo</TabsTrigger>
        </TabsList>

        <TabsContent value="promotions">
          <PromotionsTab locale={locale} />
        </TabsContent>
        <TabsContent value="coupons">
          <CouponsTab locale={locale} />
        </TabsContent>
        <TabsContent value="featured">
          <FeaturedProductsTab locale={locale} />
        </TabsContent>
        <TabsContent value="topbar">
          <TopBarTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
