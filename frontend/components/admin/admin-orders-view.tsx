"use client";

import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import {
  MoreHorizontal,
  Minus,
  Plus,
  Search,
  X,
  Eye,
  Trash2,
  StickyNote,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { StatCard } from "@/components/ui/stat-card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { Sheet, SheetContent, SheetClose } from "@/components/ui/sheet";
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
  calculateOrderStats,
  deleteOrder,
  emptyOrderFilters,
  filterOrders,
  getAdminOrdersSnapshot,
  getAdminOrderById,
  getOrderAccountingSummary,
  registerInStoreSale,
  removeOrderItem,
  refreshAdminOrdersSnapshot,
  subscribeAdminOrders,
  updateOrderNote,
  updateOrderStatus,
  updatePaymentStatus,
  type AdminOrder,
  type FulfillmentStatus,
  type InStoreSaleInput,
  type InStoreSaleProductOption,
  type OrderFilters,
  type PaymentStatus,
} from "@/lib/admin-orders";
import { useLocaleStore } from "@/lib/stores/locale-store";
import { cn, formatCurrency, getDirection } from "@/lib/utils";
import type { Locale } from "@/lib/types";

// ─── helpers ──────────────────────────────────────────────────────────────────

function fmt(n: number, locale: Locale) {
  return new Intl.NumberFormat(locale === "ar" ? "ar-DZ" : "fr-DZ").format(n);
}

function fmtDate(val: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-DZ" : "fr-DZ", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(val));
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value?: string | null;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-charcoal/8 py-1.5 last:border-b-0">
      <span className="text-charcoal/46">{label}</span>
      <span className="max-w-[16rem] text-right font-medium text-charcoal">
        {value?.trim() ? value : "—"}
      </span>
    </div>
  );
}

const FULFILLMENT_STATUSES: FulfillmentStatus[] = [
  "pending",
  "confirmed",
  "preparing",
  "shipped",
  "delivered",
  "completed",
  "returned",
  "cancelled",
];

const FULFILLMENT_LABEL: Record<FulfillmentStatus, string> = {
  pending: "En attente",
  confirmed: "Confirmé",
  preparing: "En préparation",
  shipped: "Expédié",
  delivered: "Livré",
  completed: "Terminé",
  returned: "Retourné",
  cancelled: "Annulé",
};

const FULFILLMENT_VARIANT: Record<FulfillmentStatus, BadgeProps["variant"]> = {
  pending: "pending",
  confirmed: "confirmed",
  preparing: "preparing",
  shipped: "shipped",
  delivered: "delivered",
  completed: "completed",
  returned: "returned",
  cancelled: "cancelled",
};

const PAYMENT_VARIANT: Record<PaymentStatus, BadgeProps["variant"]> = {
  paid: "paid",
  unpaid: "unpaid",
};

const PAYMENT_LABEL: Record<PaymentStatus, string> = {
  paid: "Payé",
  unpaid: "Non payé",
};

// ─── filter bar ───────────────────────────────────────────────────────────────

function FilterBar({
  filters,
  onChange,
  onReset,
  locale,
}: {
  filters: OrderFilters;
  onChange: <K extends keyof OrderFilters>(
    key: K,
    value: OrderFilters[K],
  ) => void;
  onReset: () => void;
  locale: Locale;
}) {
  const hasActive =
    JSON.stringify(filters) !== JSON.stringify(emptyOrderFilters);

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-charcoal/40" />
          <Input
            placeholder="N° commande…"
            value={filters.orderNumber}
            onChange={(e) => onChange("orderNumber", e.target.value)}
            className="pl-8"
          />
        </div>
        <Input
          placeholder="Nom client…"
          value={filters.customerName}
          onChange={(e) => onChange("customerName", e.target.value)}
        />
        <Input
          placeholder="Téléphone…"
          value={filters.phone}
          onChange={(e) => onChange("phone", e.target.value)}
        />
        <Select
          value={filters.fulfillmentStatus}
          onValueChange={(v) =>
            onChange(
              "fulfillmentStatus",
              v as OrderFilters["fulfillmentStatus"],
            )
          }
        >
          <SelectTrigger>
            <SelectValue placeholder="Statut livraison" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les statuts</SelectItem>
            {FULFILLMENT_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {FULFILLMENT_LABEL[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-wrap gap-2">
        <Select
          value={filters.paymentStatus}
          onValueChange={(v) =>
            onChange("paymentStatus", v as OrderFilters["paymentStatus"])
          }
        >
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Paiement" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tout</SelectItem>
            <SelectItem value="paid">Payé</SelectItem>
            <SelectItem value="unpaid">Non payé</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={filters.source}
          onValueChange={(v) => onChange("source", v as OrderFilters["source"])}
        >
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Source" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes</SelectItem>
            <SelectItem value="online">En ligne</SelectItem>
            <SelectItem value="in_store">En boutique</SelectItem>
          </SelectContent>
        </Select>
        <Input
          type="date"
          value={filters.dateFrom}
          onChange={(e) => onChange("dateFrom", e.target.value)}
          className="w-40"
        />
        <Input
          type="date"
          value={filters.dateTo}
          onChange={(e) => onChange("dateTo", e.target.value)}
          className="w-40"
        />
        {hasActive && (
          <Button variant="ghost" size="sm" onClick={onReset}>
            <X className="h-3.5 w-3.5 me-1" /> Réinitialiser
          </Button>
        )}
      </div>
    </div>
  );
}

// ─── order detail sheet ───────────────────────────────────────────────────────

function OrderDetailSheet({
  order,
  open,
  onClose,
  onStatusChange,
  onPaymentChange,
  onNoteChange,
  onOrderChange,
  inventory,
  locale,
  isLoadingDetails,
}: {
  order: AdminOrder | null;
  open: boolean;
  onClose: () => void;
  onStatusChange: (orderId: string, status: FulfillmentStatus) => void;
  onPaymentChange: (orderId: string, status: PaymentStatus) => void;
  onNoteChange: (orderId: string, note: string) => void;
  onOrderChange: (order: AdminOrder) => void;
  inventory: InStoreSaleProductOption[];
  locale: Locale;
  isLoadingDetails: boolean;
}) {
  const [note, setNote] = useState(order?.notes ?? "");
  const [isPending, startTransition] = useTransition();
  const [actionError, setActionError] = useState("");
  const summary = order ? getOrderAccountingSummary(order) : null;

  useEffect(() => {
    setNote(order?.notes ?? "");
    setActionError("");
  }, [order?.id, order?.notes]);

  if (!order) return null;

  function saveNote() {
    startTransition(async () => {
      try {
        await updateOrderNote(order!.id, note.trim());
        onNoteChange(order!.id, note.trim());
      } catch (err) {
        setActionError(
          err instanceof Error ? err.message : "Erreur lors de la mise à jour.",
        );
      }
    });
  }

  function handleRemoveItem(itemId: string) {
    startTransition(async () => {
      try {
        const updated = await removeOrderItem(order!.id, itemId);
        if (updated) onOrderChange(updated);
      } catch (err) {
        setActionError(
          err instanceof Error ? err.message : "Erreur lors de la suppression.",
        );
      }
    });
  }

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent
        mobileOnly={false}
        className="w-full max-w-[34rem] overflow-y-auto p-0"
      >
        {/* header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-charcoal/10 bg-white px-5 py-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.16em] text-charcoal/42">
              {order.source === "online" ? "En ligne" : "Boutique"}
            </p>
            <h2 className="text-base font-medium text-charcoal">
              {order.orderNumber}
            </h2>
            <p className="text-xs text-charcoal/50">
              {fmtDate(order.createdAt, locale)}
            </p>
            {isLoadingDetails ? (
              <p className="mt-1 text-[10px] uppercase tracking-[0.14em] text-charcoal/38">
                Chargement des details
              </p>
            ) : null}
          </div>
          <SheetClose className="rounded-sm text-charcoal/50 transition-colors hover:text-charcoal focus-visible:outline-none">
            <X className="h-5 w-5" />
          </SheetClose>
        </div>

        <div className="space-y-5 p-5">
          {/* statuses */}
          <section className="space-y-2">
            <Label>Statut livraison</Label>
            <div className="flex flex-wrap gap-1.5">
              {FULFILLMENT_STATUSES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    disabled={isPending}
                    onClick={() =>
                    startTransition(async () => {
                      try {
                        await updateOrderStatus(order.id, s);
                        onStatusChange(order.id, s);
                      } catch (err) {
                        setActionError(
                          err instanceof Error
                            ? err.message
                            : "Erreur lors du changement de statut.",
                        );
                      }
                    })
                  }
                  className={cn(
                    "border px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.12em] transition-colors",
                    order.fulfillmentStatus === s
                      ? "bg-charcoal text-cream border-charcoal"
                      : "border-charcoal/15 bg-white text-charcoal/70 hover:bg-charcoal/5",
                  )}
                >
                  {FULFILLMENT_LABEL[s]}
                </button>
              ))}
            </div>
            <Label className="mt-2 block">Statut paiement</Label>
            <div className="flex gap-1.5">
              {(["unpaid", "paid"] as PaymentStatus[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    disabled={isPending}
                    onClick={() =>
                    startTransition(async () => {
                      try {
                        await updatePaymentStatus(order.id, s);
                        onPaymentChange(order.id, s);
                      } catch (err) {
                        setActionError(
                          err instanceof Error
                            ? err.message
                            : "Erreur lors du changement de paiement.",
                        );
                      }
                    })
                  }
                  className={cn(
                    "border px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.12em] transition-colors",
                    order.paymentStatus === s
                      ? "bg-charcoal text-cream border-charcoal"
                      : "border-charcoal/15 bg-white text-charcoal/70 hover:bg-charcoal/5",
                  )}
                >
                  {PAYMENT_LABEL[s]}
                </button>
              ))}
            </div>
          </section>

          {actionError ? (
            <p className="text-xs text-red-600">{actionError}</p>
          ) : null}

          {/* customer */}
          <section className="border border-charcoal/10 bg-white/60 p-3 space-y-1 text-sm">
            <p className="text-[10px] uppercase tracking-[0.14em] text-charcoal/42 mb-2">
              Client
            </p>
            <DetailRow label="Nom" value={order.customer.fullName} />
            <DetailRow label="Téléphone" value={order.customer.phone} />
            <DetailRow label="Wilaya" value={order.customer.wilaya?.fr} />
            <DetailRow label="Commune" value={order.customer.commune?.fr} />
            <DetailRow label="Adresse" value={order.customer.address} />
            <DetailRow label="Stop Desk" value={order.customer.stopdesk?.fr} />
          </section>

          {/* items */}
          <section>
            <p className="mb-2 text-[10px] uppercase tracking-[0.14em] text-charcoal/42">
              Articles ({order.itemsCount})
            </p>
            <div className="space-y-2">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 border border-charcoal/8 bg-white/60 p-2"
                >
                  {item.image ? (
                    <div className="h-12 w-12 shrink-0 overflow-hidden bg-sand">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.image}
                        alt={item.productNameFr}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="h-12 w-12 shrink-0 bg-sand" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {item.productNameFr}
                    </p>
                    <p className="text-xs text-charcoal/50">
                      {item.color} · {item.size} · ×{item.quantity}
                    </p>
                  </div>
                  <div className="text-right text-sm">
                    <p className="font-medium">
                      {formatCurrency(item.lineTotal, locale)}
                    </p>
                    {item.finalUnitSoldPrice !== item.unitSellPrice && (
                      <p className="text-xs text-charcoal/40 line-through">
                        {formatCurrency(item.unitSellPrice, locale)}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={isPending || order.items.length <= 1}
                    onClick={() => handleRemoveItem(item.id)}
                    className="shrink-0 rounded p-1 text-charcoal/30 transition-colors hover:bg-red-50 hover:text-red-500 disabled:pointer-events-none disabled:opacity-20"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

          </section>

          {/* financial summary */}
          <section className="border border-charcoal/10 bg-white/60 p-3 space-y-1.5 text-sm">
            <p className="text-[10px] uppercase tracking-[0.14em] text-charcoal/42 mb-2">
              Récapitulatif
            </p>
            <div className="flex justify-between">
              <span className="text-charcoal/60">Sous-total</span>
              <span>{formatCurrency(order.subtotal, locale)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-rose">
                <span>Remise</span>
                <span>−{formatCurrency(order.discount, locale)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-charcoal/60">Livraison</span>
              <span>{formatCurrency(order.shippingFee, locale)}</span>
            </div>
            <div className="flex justify-between border-t border-charcoal/10 pt-1.5 font-medium">
              <span>Total</span>
              <span>{formatCurrency(order.total, locale)}</span>
            </div>
            {summary && (
              <div className="mt-2 border-t border-charcoal/10 pt-2 text-xs text-charcoal/50 space-y-0.5">
                <div className="flex justify-between">
                  <span>Coût marchandises</span>
                  <span>{formatCurrency(summary.costOfGoodsSold, locale)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Marge brute</span>
                  <span>{formatCurrency(summary.grossProfit, locale)}</span>
                </div>
              </div>
            )}
          </section>

          {/* note */}
          <section className="space-y-2">
            <Label htmlFor="order-note">Note interne</Label>
            <Textarea
              id="order-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ajouter une note…"
            />
            <Button
              size="sm"
              variant="secondary"
              disabled={isPending}
              onClick={saveNote}
            >
              <StickyNote className="h-3.5 w-3.5 me-1" /> Enregistrer la note
            </Button>
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}

// ─── in-store sale dialog ─────────────────────────────────────────────────────

function InStoreSaleDialog({
  open,
  onClose,
  inventory,
  locale,
}: {
  open: boolean;
  onClose: (refresh?: boolean) => void;
  inventory: InStoreSaleProductOption[];
  locale: Locale;
}) {
  const [productId, setProductId] = useState("");
  const [variantId, setVariantId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [customPrice, setCustomPrice] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const selectedProduct = inventory.find((p) => p.productId === productId);
  const selectedVariant = selectedProduct?.variants.find(
    (v) => v.variantId === variantId,
  );

  useEffect(() => {
    if (!selectedVariant) return;
    setQuantity((current) => {
      const maxQuantity = Math.max(1, selectedVariant.availableQty);
      return Math.min(Math.max(1, current), maxQuantity);
    });
  }, [selectedVariant?.variantId, selectedVariant?.availableQty]);

  const quantityExceedsStock =
    selectedVariant !== undefined && quantity > selectedVariant.availableQty;
  const canSubmit =
    !isPending &&
    Boolean(productId) &&
    Boolean(variantId) &&
    Boolean(selectedVariant) &&
    !quantityExceedsStock;

  const effectiveSalePriceRaw =
    customPrice.trim() !== ""
      ? Number(customPrice)
      : selectedVariant?.unitSellPrice ?? 0;
  const effectiveSalePrice = Number.isFinite(effectiveSalePriceRaw)
    ? effectiveSalePriceRaw
    : selectedVariant?.unitSellPrice ?? 0;
  const unitMargin = selectedVariant
    ? effectiveSalePrice - selectedVariant.unitBuyPrice
    : 0;
  const marginPercent =
    selectedVariant && effectiveSalePrice > 0
      ? Math.round((unitMargin / effectiveSalePrice) * 100)
      : 0;
  const totalMargin = unitMargin * quantity;

  function reset() {
    setProductId("");
    setVariantId("");
    setQuantity(1);
    setCustomPrice("");
    setNote("");
    setError("");
  }

  function handleSubmit() {
    if (!productId || !variantId) {
      setError("Sélectionnez un produit et une variante.");
      return;
    }
    if (!selectedVariant) {
      setError("La variante sélectionnée est introuvable.");
      return;
    }
    if (selectedVariant.availableQty < 1) {
      setError("Cette variante est en rupture de stock.");
      return;
    }
    if (quantity < 1) {
      setError("Quantité invalide.");
      return;
    }
    if (quantity > selectedVariant.availableQty) {
      setError(
        `Quantité maximale: ${selectedVariant.availableQty}.`,
      );
      return;
    }
    const input: InStoreSaleInput = {
      productId,
      variantId,
      quantity,
      customSoldPrice: customPrice ? Number(customPrice) : undefined,
      paymentMethod: "cash_in_store",
      note: note.trim() || undefined,
    };
    startTransition(async () => {
      try {
        await registerInStoreSale(input);
        reset();
        onClose(true);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Erreur lors de l'enregistrement.",
        );
      }
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) {
          reset();
          onClose();
        }
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Vente en boutique</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>Produit</Label>
            <Select
              value={productId}
              onValueChange={(v) => {
                setProductId(v);
                setVariantId("");
                setQuantity(1);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Choisir un produit" />
              </SelectTrigger>
              <SelectContent>
                {inventory.map((p) => (
                  <SelectItem key={p.productId} value={p.productId}>
                    {p.nameFr}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedProduct && (
            <div className="space-y-1.5">
              <Label>Variante</Label>
              <Select
                value={variantId}
                onValueChange={(v) => {
                  setVariantId(v);
                  setQuantity(1);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choisir une variante" />
                </SelectTrigger>
                <SelectContent>
                  {selectedProduct.variants.map((v) => (
                    <SelectItem
                      key={v.variantId}
                      value={v.variantId}
                      disabled={v.availableQty < 1}
                    >
                      {v.color} · {v.size} —{" "}
                      {formatCurrency(v.unitSellPrice, locale)} (stock:{" "}
                      {v.availableQty})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="sale-qty">Quantité</Label>
              <Input
                id="sale-qty"
                type="number"
                min={1}
                max={selectedVariant?.availableQty ?? 999}
                value={quantity}
                onChange={(e) => {
                  const raw = Number(e.target.value);
                  const next = Number.isFinite(raw) ? Math.max(1, raw) : 1;
                  const maxQuantity = selectedVariant?.availableQty
                    ? Math.max(1, selectedVariant.availableQty)
                    : next;
                  setQuantity(Math.min(next, maxQuantity));
                }}
              />
              {selectedVariant && (
                <p className="text-xs text-charcoal/45">
                  Stock disponible: {selectedVariant.availableQty}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sale-price">Prix personnalisé (DZD)</Label>
              <Input
                id="sale-price"
                type="number"
                min={0}
                placeholder={String(selectedVariant?.unitSellPrice ?? "")}
                value={customPrice}
                onChange={(e) => setCustomPrice(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sale-note">Note</Label>
            <Input
              id="sale-note"
              placeholder="Note optionnelle…"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          {selectedVariant && (
            <div className="border border-charcoal/10 bg-white/60 p-3 text-sm">
              <p className="text-charcoal/50 mb-1">Aperçu</p>
              <p>
                Prix unitaire :{" "}
                <strong>
                  {formatCurrency(effectiveSalePrice, locale)}
                </strong>
              </p>
              <p>
                Total estimé :{" "}
                <strong>
                  {formatCurrency(effectiveSalePrice * quantity, locale)}
                </strong>
              </p>
              <p>
                Marge unitaire :{" "}
                <strong>{formatCurrency(unitMargin, locale)}</strong>{" "}
                <span className="text-charcoal/45">({marginPercent}%)</span>
              </p>
              {quantity > 1 && (
                <p className="text-charcoal/50">
                  Marge totale : {formatCurrency(totalMargin, locale)}
                </p>
              )}
            </div>
          )}

          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary" size="sm" onClick={reset}>
              Annuler
            </Button>
          </DialogClose>
          <Button
            size="sm"
            disabled={!canSubmit}
            onClick={handleSubmit}
          >
            Enregistrer la vente
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── delete confirm ───────────────────────────────────────────────────────────

function DeleteOrderDialog({
  orderId,
  onClose,
  onDeleted,
}: {
  orderId: string | null;
  onClose: () => void;
  onDeleted: (id: string) => void;
}) {
  const [isPending, startTransition] = useTransition();

  return (
    <Dialog
      open={Boolean(orderId)}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Supprimer la commande ?</DialogTitle>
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
            onClick={() =>
              startTransition(async () => {
                if (!orderId) return;
                await deleteOrder(orderId);
                onDeleted(orderId);
              })
            }
          >
            Supprimer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── main view ────────────────────────────────────────────────────────────────

export function AdminOrdersView() {
  const locale = useLocaleStore((s) => s.locale);
  const snapshot = useSyncExternalStore(
    subscribeAdminOrders,
    getAdminOrdersSnapshot,
  );

  const [filters, setFilters] = useState<OrderFilters>(emptyOrderFilters);
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [showSaleDialog, setShowSaleDialog] = useState(false);
  const [isSelectedOrderLoading, setIsSelectedOrderLoading] = useState(false);
  const selectedOrderId = selectedOrder?.id ?? null;

  const filtered = filterOrders(snapshot.orders, filters);
  const stats = calculateOrderStats(snapshot.orders);

  useEffect(() => {
    const handleFocus = () => {
      void refreshAdminOrdersSnapshot();
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void refreshAdminOrdersSnapshot();
      }
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    if (!selectedOrderId) {
      setIsSelectedOrderLoading(false);
      return;
    }

    let cancelled = false;
    setIsSelectedOrderLoading(true);

    void (async () => {
      const fullOrder = await getAdminOrderById(selectedOrderId);
      if (cancelled) {
        return;
      }
      if (fullOrder) {
        setSelectedOrder(fullOrder);
      }
      setIsSelectedOrderLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedOrderId]);

  function setFilter<K extends keyof OrderFilters>(
    key: K,
    value: OrderFilters[K],
  ) {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  function handleStatusChange(orderId: string, status: FulfillmentStatus) {
    if (selectedOrder?.id === orderId) {
      setSelectedOrder((prev) =>
        prev ? { ...prev, fulfillmentStatus: status } : prev,
      );
    }
  }

  function handlePaymentChange(orderId: string, status: PaymentStatus) {
    if (selectedOrder?.id === orderId) {
      setSelectedOrder((prev) =>
        prev ? { ...prev, paymentStatus: status } : prev,
      );
    }
  }

  function handleNoteChange(orderId: string, note: string) {
    if (selectedOrder?.id === orderId) {
      setSelectedOrder((prev) => (prev ? { ...prev, notes: note } : prev));
    }
  }

  function handleOrderChange(order: AdminOrder) {
    setSelectedOrder(order);
  }

  return (
    <div className="space-y-5" dir={getDirection(locale)}>
      {/* header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-medium tracking-tight text-charcoal">
            Commandes
          </h1>
          <p className="mt-0.5 text-sm text-charcoal/56">
            Gestion des commandes web et boutique
          </p>
        </div>
        <Button size="sm" onClick={() => setShowSaleDialog(true)}>
          <Plus className="h-4 w-4 me-1" /> Vente boutique
        </Button>
      </div>

      {/* stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard label="Total" value={fmt(stats.totalOrders, locale)} />
        <StatCard label="En attente" value={fmt(stats.pendingOrders, locale)} />
        <StatCard label="Livrées" value={fmt(stats.deliveredOrders, locale)} />
        <StatCard label="Annulées" value={fmt(stats.cancelledOrders, locale)} />
        <StatCard
          label="Ventes auj."
          value={fmt(stats.todaySalesCount, locale)}
        />
        <StatCard
          label="CA auj."
          value={formatCurrency(stats.todayRevenue, locale)}
        />
      </div>

      {/* filters */}
      <FilterBar
        filters={filters}
        onChange={setFilter}
        onReset={() => setFilters(emptyOrderFilters)}
        locale={locale}
      />

      {/* table */}
      <div className="overflow-x-auto border border-charcoal/10 bg-white/80">
        <Table className="min-w-[600px]">
          <TableHeader>
            <TableRow>
              <TableHead>Commande</TableHead>
              <TableHead>Client</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Livraison</TableHead>
              <TableHead>Paiement</TableHead>
              <TableHead>Total</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="py-10 text-center text-charcoal/40"
                >
                  Aucune commande trouvée
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((order) => (
                <TableRow
                  key={order.id}
                  className="cursor-pointer"
                  onClick={() => setSelectedOrder(order)}
                >
                  <TableCell>
                    <p className="font-medium text-charcoal">
                      {order.orderNumber}
                    </p>
                    <Badge
                      variant={order.source === "online" ? "online" : "instore"}
                      className="mt-0.5"
                    >
                      {order.source === "online" ? "Web" : "Boutique"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <p className="font-medium">{order.customer.fullName}</p>
                    <p className="text-xs text-charcoal/50">
                      {order.customer.phone}
                    </p>
                  </TableCell>
                  <TableCell className="text-charcoal/60 text-xs">
                    {fmtDate(order.createdAt, locale)}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={FULFILLMENT_VARIANT[order.fulfillmentStatus]}
                    >
                      {FULFILLMENT_LABEL[order.fulfillmentStatus]}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={PAYMENT_VARIANT[order.paymentStatus]}>
                      {PAYMENT_LABEL[order.paymentStatus]}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-medium">
                    {formatCurrency(order.total, locale)}
                  </TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => setSelectedOrder(order)}
                        >
                          <Eye className="h-4 w-4" /> Voir détails
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-red-600"
                          onClick={() => setDeleteId(order.id)}
                        >
                          <Trash2 className="h-4 w-4" /> Supprimer
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <p className="border-t border-charcoal/8 px-3 py-2 text-xs text-charcoal/40">
          {fmt(filtered.length, locale)} résultat
          {filtered.length !== 1 ? "s" : ""}
        </p>
      </div>

      {/* order detail */}
      <OrderDetailSheet
        order={selectedOrder}
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        onStatusChange={handleStatusChange}
        onPaymentChange={handlePaymentChange}
        onNoteChange={handleNoteChange}
        onOrderChange={handleOrderChange}
        inventory={snapshot.inventory}
        locale={locale}
        isLoadingDetails={isSelectedOrderLoading}
      />

      {/* in-store sale */}
      <InStoreSaleDialog
        open={showSaleDialog}
        onClose={(refresh) => {
          setShowSaleDialog(false);
        }}
        inventory={snapshot.inventory}
        locale={locale}
      />

      {/* delete confirm */}
      <DeleteOrderDialog
        orderId={deleteId}
        onClose={() => setDeleteId(null)}
        onDeleted={(id) => {
          setDeleteId(null);
          if (selectedOrder?.id === id) setSelectedOrder(null);
        }}
      />
    </div>
  );
}
