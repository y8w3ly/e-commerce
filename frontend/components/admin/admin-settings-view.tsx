"use client";

import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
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
  getAdminSettingsSnapshot,
  subscribeAdminSettings,
  updateStoreInfo,
  updateSocialMedia,
  type StoreInfoSettings,
  type SocialMediaSettings,
} from "@/lib/admin-settings";
import {
  createGlobalColor,
  createGlobalSize,
  deleteGlobalSize,
  deleteGlobalColor,
  getAdminProductsSnapshot,
  subscribeAdminProducts,
  toggleGlobalColor,
  toggleGlobalSize,
  updateGlobalColor,
  updateGlobalSize,
  type GlobalColorInput,
  type GlobalSizeInput,
} from "@/lib/admin-products";
import { useLocaleStore } from "@/lib/stores/locale-store";
import {
  createAinTemouchentPlace,
  createCustomWilaya,
  getAdminShippingSnapshot,
  subscribeAdminShipping,
  createDeliveryService,
  createStopdeskLocation,
  deleteAinTemouchentPlace,
  deleteCustomWilaya,
  deleteDeliveryService,
  deleteStopdeskLocation,
  toggleDeliveryService,
  updateAinTemouchentPlace,
  updateCustomWilaya,
  updateDeliveryService,
  updateStopdeskLocation,
  upsertHomeDeliveryRate,
  type AdminAinTemouchentPlace,
  type AdminAinTemouchentPlaceInput,
  type AdminDeliveryService,
  type AdminDeliveryServiceInput,
  type AdminStopdeskLocation,
  type AdminStopdeskLocationInput,
  type AdminWilaya,
  type AdminWilayaInput,
} from "@/lib/admin-shipping";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ApiError } from "@/lib/api-client";
import { cn, getDirection } from "@/lib/utils";

// ─── STORE INFO TAB ───────────────────────────────────────────────────────────

const DELIVERY_TYPE_OPTIONS = [
  { value: "home_delivery", label: "A domicile" },
  { value: "stop_desk", label: "Stopdesk" },
  { value: "ain_temouchent", label: "Ain Temouchent" },
] as const;

function formatAdminError(error: unknown, fallback = "Erreur") {
  if (error instanceof ApiError) {
    const body = error.body;
    if (typeof body === "string" && body.trim()) {
      return body;
    }
    if (body && typeof body === "object") {
      const firstValue = Object.values(body as Record<string, unknown>)[0];
      if (Array.isArray(firstValue) && typeof firstValue[0] === "string") {
        return firstValue[0];
      }
      if (typeof firstValue === "string" && firstValue.trim()) {
        return firstValue;
      }
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

function formatDeliveryType(type: string) {
  return (
    DELIVERY_TYPE_OPTIONS.find((option) => option.value === type)?.label ?? type
  );
}

function StoreInfoTab() {
  const snap = useSyncExternalStore(
    subscribeAdminSettings,
    getAdminSettingsSnapshot,
  );
  const [draft, setDraft] = useState<StoreInfoSettings>({ ...snap.storeInfo });
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setDraft({ ...snap.storeInfo });
  }, [snap.version, snap.storeInfo]);

  function handleSave() {
    startTransition(async () => {
      try {
        setError("");
        await updateStoreInfo(draft);
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      } catch (e) {
        setError(
          formatAdminError(e, "Impossible d'enregistrer les informations."),
        );
      }
    });
  }

  const configuredItems = [
    draft.addressFr.trim() || draft.addressAr.trim(),
    draft.phone?.trim(),
    draft.email?.trim(),
    draft.mapEmbedUrl?.trim(),
  ].filter(Boolean).length;

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_280px]">
      <div className="space-y-3">
        <div className="space-y-3 border border-charcoal/10 bg-[#FBF7F2] p-3 sm:p-4">
          <div className="space-y-1">
            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-charcoal/50">
              Boutique
            </p>
            <p className="text-[12px] leading-5 text-charcoal/60">
              Coordonnees, contact et lien carte visibles dans la vitrine.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Adresse (Français)</Label>
              <Input
                value={draft.addressFr}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, addressFr: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Adresse (Arabe)</Label>
              <Input
                value={draft.addressAr}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, addressAr: e.target.value }))
                }
                dir="rtl"
              />
            </div>
          </div>
        </div>

        <div className="grid gap-3 border border-charcoal/10 bg-white p-3 sm:grid-cols-2 sm:p-4">
          <div className="space-y-1.5">
            <Label>Téléphone</Label>
            <Input
              value={draft.phone ?? ""}
              onChange={(e) =>
                setDraft((p) => ({ ...p, phone: e.target.value }))
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label>Email</Label>
            <Input
              type="email"
              value={draft.email ?? ""}
              placeholder="contact@zakimode.dz"
              onChange={(e) =>
                setDraft((p) => ({ ...p, email: e.target.value }))
              }
            />
          </div>
        </div>

        <div className="space-y-1.5 border border-charcoal/10 bg-white p-3 sm:p-4">
          <Label>Google Maps embed ou URL</Label>
          <Input
            value={draft.mapEmbedUrl ?? ""}
            placeholder="https://maps.google.com/maps?..."
            onChange={(e) =>
              setDraft((p) => ({
                ...p,
                mapEmbedUrl: e.target.value || undefined,
              }))
            }
          />
          <p className="text-[11px] leading-4 text-charcoal/52">
            Vous pouvez coller une URL directe ou le code iframe Google Maps.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border border-charcoal/10 bg-white p-3 sm:p-4">
          <div>
            <p className="text-sm font-medium text-charcoal">
              Mise a jour des informations boutique
            </p>
            <p className="text-[11px] leading-4 text-charcoal/56">
              Les changements sont enregistres dans le backend.
            </p>
          </div>
          <Button size="sm" disabled={isPending} onClick={handleSave}>
            {saved ? "Sauvegardé ✓" : "Enregistrer"}
          </Button>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>

      <div className="border border-charcoal/10 bg-[#F7F0E7] p-3 sm:p-4">
        <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-charcoal/50">
          Apercu
        </p>
        <div className="mt-3 space-y-3">
          <div className="border border-charcoal/10 bg-white/80 p-3">
            <p className="text-xl font-medium tracking-tight text-charcoal">
              {configuredItems}/4
            </p>
            <p className="mt-1 text-[11px] leading-4 text-charcoal/56">
              blocs boutique renseignes
            </p>
          </div>
          <div className="divide-y divide-charcoal/10 border border-charcoal/10 bg-white/70 text-[12px] text-charcoal/66">
            <p className="px-3 py-2">{draft.addressFr.trim() || "Adresse FR non renseignée"}</p>
            <p className="px-3 py-2">{draft.phone?.trim() || "Telephone non renseigné"}</p>
            <p className="px-3 py-2">{draft.email?.trim() || "Email non renseigné"}</p>
            <p className="px-3 py-2">{draft.mapEmbedUrl?.trim() || "Carte non renseignée"}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── SOCIAL MEDIA TAB ─────────────────────────────────────────────────────────

function SocialMediaTab() {
  const snap = useSyncExternalStore(
    subscribeAdminSettings,
    getAdminSettingsSnapshot,
  );
  const [draft, setDraft] = useState<SocialMediaSettings>({
    ...snap.socialMedia,
  });
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setDraft({ ...snap.socialMedia });
  }, [snap.version, snap.socialMedia]);

  function handleSave() {
    startTransition(async () => {
      try {
        setError("");
        await updateSocialMedia(draft);
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      } catch (err) {
        setError(
          formatAdminError(
            err,
            "Impossible d'enregistrer les reseaux sociaux.",
          ),
        );
      }
    });
  }

  return (
    <div className="max-w-lg space-y-6">
      {(
        [
          { platform: 'Instagram', handleKey: 'instagramHandle', urlKey: 'instagramUrl', placeholder: 'https://instagram.com/…' },
          { platform: 'Facebook',  handleKey: 'facebookHandle',  urlKey: 'facebookUrl',  placeholder: 'https://facebook.com/…'  },
          { platform: 'TikTok',    handleKey: 'tiktokHandle',    urlKey: 'tiktokUrl',    placeholder: 'https://tiktok.com/@…'   },
        ] as const
      ).map(({ platform, handleKey, urlKey, placeholder }) => (
        <div key={platform} className="space-y-2">
          <p className="text-sm font-medium text-charcoal">{platform}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Texte affiché</Label>
              <Input
                value={draft[handleKey]}
                placeholder="@zakimode"
                onChange={(e) => setDraft((p) => ({ ...p, [handleKey]: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Lien</Label>
              <Input
                value={draft[urlKey]}
                placeholder={placeholder}
                onChange={(e) => setDraft((p) => ({ ...p, [urlKey]: e.target.value }))}
              />
            </div>
          </div>
        </div>
      ))}
      {error && <p className="text-sm text-red-600">{error}</p>}
      <Button size="sm" disabled={isPending} onClick={handleSave}>
        {saved ? "Sauvegardé ✓" : "Enregistrer"}
      </Button>
    </div>
  );
}

// ─── COLORS TAB ───────────────────────────────────────────────────────────────

const EMPTY_COLOR: GlobalColorInput = {
  nameFr: "",
  nameAr: "",
  hex: "#000000",
  isActive: true,
};

const EMPTY_SIZE: GlobalSizeInput = {
  label: "",
  labelFr: "",
  labelAr: "",
  group: "alpha",
  isActive: true,
};

function ColorDialog({
  initial,
  onClose,
}: {
  initial: GlobalColorInput & { id?: string };
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<GlobalColorInput>({
    nameFr: initial.nameFr,
    nameAr: initial.nameAr ?? '',
    hex: initial.hex,
    isActive: initial.isActive,
  });
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function handleSave() {
    if (!draft.nameFr.trim()) {
      setError("Nom requis.");
      return;
    }
    if (!draft.hex.match(/^#[0-9a-fA-F]{6}$/)) {
      setError("Code couleur invalide (ex: #AB1234).");
      return;
    }
    startTransition(async () => {
      try {
        initial.id
          ? await updateGlobalColor(initial.id, draft)
          : await createGlobalColor(draft);
        onClose();
      } catch (e) {
        setError(
          formatAdminError(e, "Impossible d'enregistrer la couleur."),
        );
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
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>
            {initial.id ? "Modifier la couleur" : "Nouvelle couleur"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div className="space-y-1.5">
            <Label>Nom (FR)</Label>
            <Input
              value={draft.nameFr}
              onChange={(e) =>
                setDraft((p) => ({ ...p, nameFr: e.target.value }))
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label>Nom (AR)</Label>
            <Input
              value={draft.nameAr ?? ''}
              onChange={(e) =>
                setDraft((p) => ({ ...p, nameAr: e.target.value }))
              }
              dir="rtl"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Code hex</Label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={draft.hex}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, hex: e.target.value }))
                }
                className="h-9 w-12 cursor-pointer border border-charcoal/20 bg-white p-1"
              />
              <Input
                value={draft.hex}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, hex: e.target.value }))
                }
                placeholder="#000000"
                className="font-mono"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Switch
              id="color-active"
              checked={draft.isActive}
              onCheckedChange={(v) => setDraft((p) => ({ ...p, isActive: v }))}
            />
            <Label htmlFor="color-active">Active</Label>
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
            {initial.id ? "Mettre à jour" : "Créer"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ColorsTab() {
  const snap = useSyncExternalStore(
    subscribeAdminProducts,
    getAdminProductsSnapshot,
  );
  const [dialog, setDialog] = useState<
    (GlobalColorInput & { id?: string }) | null
  >(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-charcoal/60">
          {snap.colors.length} couleur{snap.colors.length !== 1 ? "s" : ""}
        </p>
        <Button size="sm" onClick={() => setDialog(EMPTY_COLOR)}>
          <Plus className="h-4 w-4 me-1" /> Nouvelle couleur
        </Button>
      </div>

      <div className="border border-charcoal/10 bg-white/80">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Couleur</TableHead>
              <TableHead>Nom FR</TableHead>
              <TableHead>Hex</TableHead>
              <TableHead>Active</TableHead>
              <TableHead className="w-20" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {snap.colors.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="py-8 text-center text-charcoal/40"
                >
                  Aucune couleur
                </TableCell>
              </TableRow>
            ) : (
              snap.colors.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>
                    <span
                      className="inline-block h-6 w-6 rounded-full border border-charcoal/15 shadow-sm"
                      style={{ backgroundColor: c.hex }}
                    />
                  </TableCell>
                  <TableCell className="font-medium">{c.nameFr}</TableCell>
                  <TableCell>
                    <code className="text-xs font-mono">{c.hex}</code>
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={c.isActive}
                      disabled={isPending}
                      onCheckedChange={() =>
                        startTransition(async () => {
                          await toggleGlobalColor(c.id);
                        })
                      }
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={isPending}
                        onClick={() =>
                          setDialog({
                            id: c.id,
                            nameFr: c.nameFr,
                            nameAr: c.nameAr,
                            hex: c.hex,
                            isActive: c.isActive,
                          })
                        }
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={isPending}
                        onClick={() => setDeleteId(c.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-500" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {dialog && (
        <ColorDialog initial={dialog} onClose={() => setDialog(null)} />
      )}

      <Dialog
        open={Boolean(deleteId)}
        onOpenChange={(v) => {
          if (!v) setDeleteId(null);
        }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Supprimer la couleur ?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-charcoal/60">
            Elle sera retirée de tous les produits.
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
                    await deleteGlobalColor(deleteId);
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

function SizeDialog({
  initial,
  onClose,
}: {
  initial: GlobalSizeInput & { id?: string };
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<GlobalSizeInput>({
    label: initial.label,
    labelFr: initial.labelFr,
    labelAr: initial.labelAr,
    group: initial.group,
    isActive: initial.isActive,
  });
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function inferSizeGroup(code: string): GlobalSizeInput["group"] {
    return /^[0-9]+$/.test(code.trim()) ? "numeric" : "alpha";
  }

  function handleSave() {
    if (!draft.label.trim()) {
      setError("Code taille requis.");
      return;
    }

    startTransition(async () => {
      try {
        setError("");
        const payload: GlobalSizeInput = {
          ...draft,
          label: draft.label.trim().toUpperCase(),
          labelFr: draft.label.trim().toUpperCase(),
          labelAr: "",
          group: inferSizeGroup(draft.label),
        };
        initial.id
          ? await updateGlobalSize(initial.id, payload)
          : await createGlobalSize(payload);
        onClose();
      } catch (e) {
        setError(formatAdminError(e, "Impossible d'enregistrer la taille."));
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
      <DialogContent className="max-w-sm rounded-none border-charcoal/12 p-5 shadow-none">
        <DialogHeader>
          <DialogTitle>
            {initial.id ? "Modifier la taille" : "Nouvelle taille"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-1">
          <div className="space-y-1.5">
            <Label>Code</Label>
            <Input
              value={draft.label}
              onChange={(e) =>
                setDraft((p) => ({ ...p, label: e.target.value.toUpperCase() }))
              }
              placeholder="XS ou 36"
            />
            <p className="text-[11px] leading-4 text-charcoal/50">
              Les codes en lettres sont classés automatiquement en tailles alpha, les codes numériques en tailles numériques.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Switch
              id="size-active"
              checked={draft.isActive}
              onCheckedChange={(v) => setDraft((p) => ({ ...p, isActive: v }))}
            />
            <Label htmlFor="size-active">Active</Label>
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
            {initial.id ? "Mettre à jour" : "Créer"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SizesTab() {
  const snap = useSyncExternalStore(
    subscribeAdminProducts,
    getAdminProductsSnapshot,
  );
  const [dialog, setDialog] = useState<(GlobalSizeInput & { id?: string }) | null>(
    null,
  );
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const [isPending, startTransition] = useTransition();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-charcoal/60">
          {snap.sizes.length} taille{snap.sizes.length !== 1 ? "s" : ""}
        </p>
        <Button size="sm" onClick={() => setDialog(EMPTY_SIZE)}>
          <Plus className="h-4 w-4 me-1" /> Nouvelle taille
        </Button>
      </div>
      <p className="text-[11px] leading-4 text-charcoal/50">
        Les tailles se gèrent par code uniquement. Les codes en chiffres passent en numerique, les codes en lettres restent en alpha.
      </p>

      <div className="border border-charcoal/10 bg-white/80">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Active</TableHead>
              <TableHead className="w-20" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {snap.sizes.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={3}
                  className="py-8 text-center text-charcoal/40"
                >
                  Aucune taille
                </TableCell>
              </TableRow>
            ) : (
              snap.sizes.map((size) => (
                <TableRow key={size.id}>
                  <TableCell className="font-medium">{size.label}</TableCell>
                  <TableCell>
                    <Switch
                      checked={size.isActive}
                      disabled={isPending}
                      onCheckedChange={() =>
                        startTransition(async () => {
                          try {
                            setActionError("");
                            await toggleGlobalSize(size.id);
                          } catch (error) {
                            setActionError(
                              formatAdminError(
                                error,
                                "Impossible de mettre a jour cette taille.",
                              ),
                            );
                          }
                        })
                      }
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={isPending}
                        onClick={() =>
                          setDialog({
                            id: size.id,
                            label: size.label,
                            labelFr: size.labelFr,
                            labelAr: size.labelAr,
                            group: size.group,
                            isActive: size.isActive,
                          })
                        }
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={isPending}
                        onClick={() => setDeleteId(size.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-500" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {actionError ? <p className="text-sm text-red-600">{actionError}</p> : null}

      {dialog ? <SizeDialog initial={dialog} onClose={() => setDialog(null)} /> : null}

      <Dialog
        open={Boolean(deleteId)}
        onOpenChange={(v) => {
          if (!v) setDeleteId(null);
        }}
      >
        <DialogContent className="max-w-sm rounded-none border-charcoal/12 p-5 shadow-none">
          <DialogHeader>
            <DialogTitle>Supprimer la taille ?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-charcoal/60">
            Elle sera retirée des variantes produit qui l&apos;utilisent.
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
                    try {
                      setActionError("");
                      await deleteGlobalSize(deleteId);
                      setDeleteId(null);
                    } catch (error) {
                      setActionError(
                        formatAdminError(
                          error,
                          "Impossible de supprimer cette taille.",
                        ),
                      );
                    }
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

// ─── DELIVERY TAB ─────────────────────────────────────────────────────────────

const EMPTY_SERVICE: AdminDeliveryServiceInput = {
  name: { fr: "", ar: "" },
  supportedTypes: ["home_delivery"],
  active: true,
};

const EMPTY_CUSTOM_WILAYA: AdminWilayaInput = {
  code: "",
  name: { fr: "", ar: "" },
  active: true,
};

function createEmptyPlaceInput(
  deliveryServiceId = "",
): AdminAinTemouchentPlaceInput {
  return {
    deliveryServiceId,
    communeName: { fr: "", ar: "" },
    price: 0,
    active: true,
  };
}

function createEmptyStopdeskInput(
  deliveryServiceId = "",
): AdminStopdeskLocationInput {
  return {
    deliveryServiceId,
    wilayaCode: "",
    stopdeskName: { fr: "", ar: "" },
    price: 0,
    active: true,
  };
}

function DeliveryServiceDialog({
  mode,
  initial,
  onClose,
}: {
  mode: "create" | "edit";
  initial: AdminDeliveryServiceInput & { id?: string };
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<AdminDeliveryServiceInput>({
    name: { ...initial.name },
    supportedTypes: [...initial.supportedTypes],
    active: initial.active,
  });
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function toggleType(type: AdminDeliveryServiceInput["supportedTypes"][number]) {
    setDraft((current) => {
      const hasType = current.supportedTypes.includes(type);
      return {
        ...current,
        supportedTypes: hasType
          ? current.supportedTypes.filter((item) => item !== type)
          : [...current.supportedTypes, type],
      };
    });
  }

  function handleSave() {
    if (!draft.name.fr.trim()) {
      setError("Nom FR requis.");
      return;
    }
    if (draft.supportedTypes.length === 0) {
      setError("Choisissez au moins un type.");
      return;
    }
    startTransition(async () => {
      try {
        setError("");
        if (mode === "edit" && initial.id) {
          await updateDeliveryService(initial.id, draft);
        } else {
          await createDeliveryService(draft);
        }
        onClose();
      } catch (err) {
        setError(
          formatAdminError(err, "Impossible d'enregistrer le service."),
        );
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
      <DialogContent className="max-w-md p-5">
        <DialogHeader>
          <DialogTitle>
            {mode === "create"
              ? "Nouveau service de livraison"
              : "Modifier le service"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-1">
          <div className="space-y-1.5">
            <Label>Nom (FR)</Label>
            <Input
              value={draft.name.fr}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  name: { ...p.name, fr: e.target.value },
                }))
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label>Nom (AR, optionnel)</Label>
            <Input
              value={draft.name.ar}
              dir="rtl"
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  name: { ...p.name, ar: e.target.value },
                }))
              }
            />
          </div>
          <div className="space-y-2">
            <Label>Types pris en charge</Label>
            <div className="flex flex-wrap gap-2">
              {DELIVERY_TYPE_OPTIONS.map((type) => {
                const selected = draft.supportedTypes.includes(type.value);
                return (
                  <button
                    key={type.value}
                    type="button"
                    className={cn(
                      "inline-flex items-center border px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.12em] transition-colors",
                      selected
                        ? "border-charcoal bg-charcoal text-cream"
                        : "border-charcoal/12 bg-white text-charcoal/72 hover:bg-[#F4ECE2]",
                    )}
                    onClick={() => toggleType(type.value)}
                  >
                    {type.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Switch
              id="service-active"
              checked={draft.active}
              onCheckedChange={(v) => setDraft((p) => ({ ...p, active: v }))}
            />
            <Label htmlFor="service-active">Actif</Label>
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

function WilayaDialog({
  initial,
  onClose,
}: {
  initial: AdminWilayaInput & { id?: string };
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<AdminWilayaInput>({
    code: initial.code,
    name: { ...initial.name },
    active: initial.active,
  });
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function handleSave() {
    if (!draft.code.trim()) {
      setError("Code requis.");
      return;
    }
    if (!draft.name.fr.trim()) {
      setError("Nom FR requis.");
      return;
    }

    startTransition(async () => {
      try {
        setError("");
        if (initial.id) {
          await updateCustomWilaya(initial.id, draft);
        } else {
          await createCustomWilaya(draft);
        }
        onClose();
      } catch (err) {
        setError(formatAdminError(err, "Impossible d'enregistrer cette wilaya."));
      }
    });
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-md rounded-none border-charcoal/12 p-5 shadow-none">
        <DialogHeader>
          <DialogTitle>
            {initial.id ? "Modifier la wilaya" : "Nouvelle wilaya"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-1">
          <div className="grid gap-3 sm:grid-cols-[110px_minmax(0,1fr)]">
            <div className="space-y-1.5">
              <Label>Code</Label>
              <Input
                value={draft.code}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    code: event.target.value.toUpperCase(),
                  }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Nom (FR)</Label>
              <Input
                value={draft.name.fr}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    name: { ...current.name, fr: event.target.value },
                  }))
                }
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Nom (AR)</Label>
            <Input
              dir="rtl"
              value={draft.name.ar}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  name: { ...current.name, ar: event.target.value },
                }))
              }
            />
          </div>
          <div className="flex items-center gap-2">
            <Switch
              id="wilaya-active"
              checked={draft.active}
              onCheckedChange={(checked) =>
                setDraft((current) => ({ ...current, active: checked }))
              }
            />
            <Label htmlFor="wilaya-active">Active</Label>
          </div>
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary" size="sm">
              Annuler
            </Button>
          </DialogClose>
          <Button size="sm" disabled={isPending} onClick={handleSave}>
            {initial.id ? "Mettre a jour" : "Creer"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AinTemouchentPlaceDialog({
  initial,
  serviceName,
  onClose,
}: {
  initial: AdminAinTemouchentPlaceInput & { id?: string };
  serviceName: string;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<AdminAinTemouchentPlaceInput>({
    deliveryServiceId: initial.deliveryServiceId,
    communeName: { ...initial.communeName },
    price: initial.price,
    active: initial.active,
  });
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function handleSave() {
    if (!draft.communeName.fr.trim()) {
      setError("Nom FR requis.");
      return;
    }

    startTransition(async () => {
      try {
        setError("");
        if (initial.id) {
          await updateAinTemouchentPlace(initial.id, draft);
        } else {
          await createAinTemouchentPlace(draft);
        }
        onClose();
      } catch (err) {
        setError(formatAdminError(err, "Impossible d'enregistrer ce lieu."));
      }
    });
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-md rounded-none border-charcoal/12 p-5 shadow-none">
        <DialogHeader>
          <DialogTitle>
            {initial.id ? "Modifier le lieu" : "Nouveau lieu"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-1">
          <div className="border border-charcoal/10 bg-[#FBF7F2] px-3 py-2 text-[11px] uppercase tracking-[0.14em] text-charcoal/58">
            {serviceName}
          </div>
          <div className="space-y-1.5">
            <Label>Nom (FR)</Label>
            <Input
              value={draft.communeName.fr}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  communeName: {
                    ...current.communeName,
                    fr: event.target.value,
                  },
                }))
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label>Nom (AR)</Label>
            <Input
              dir="rtl"
              value={draft.communeName.ar}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  communeName: {
                    ...current.communeName,
                    ar: event.target.value,
                  },
                }))
              }
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_120px]">
            <div className="space-y-1.5">
              <Label>Prix (DZD)</Label>
              <Input
                type="number"
                min={0}
                value={draft.price}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    price: Number(event.target.value || 0),
                  }))
                }
              />
            </div>
            <div className="flex items-end">
              <div className="flex items-center gap-2 pb-2">
                <Switch
                  id="place-active"
                  checked={draft.active}
                  onCheckedChange={(checked) =>
                    setDraft((current) => ({ ...current, active: checked }))
                  }
                />
                <Label htmlFor="place-active">Active</Label>
              </div>
            </div>
          </div>
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary" size="sm">
              Annuler
            </Button>
          </DialogClose>
          <Button size="sm" disabled={isPending} onClick={handleSave}>
            {initial.id ? "Mettre a jour" : "Creer"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function StopdeskLocationDialog({
  initial,
  serviceName,
  wilayas,
  onClose,
}: {
  initial: AdminStopdeskLocationInput & { id?: string };
  serviceName: string;
  wilayas: AdminWilaya[];
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<AdminStopdeskLocationInput>({
    deliveryServiceId: initial.deliveryServiceId,
    wilayaCode: initial.wilayaCode,
    stopdeskName: { ...initial.stopdeskName },
    price: initial.price,
    active: initial.active,
  });
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function handleSave() {
    if (!draft.wilayaCode) {
      setError("Wilaya requise.");
      return;
    }
    if (!draft.stopdeskName.fr.trim()) {
      setError("Nom FR requis.");
      return;
    }

    startTransition(async () => {
      try {
        setError("");
        if (initial.id) {
          await updateStopdeskLocation(initial.id, draft);
        } else {
          await createStopdeskLocation(draft);
        }
        onClose();
      } catch (err) {
        setError(formatAdminError(err, "Impossible d'enregistrer ce stopdesk."));
      }
    });
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-md rounded-none border-charcoal/12 p-5 shadow-none">
        <DialogHeader>
          <DialogTitle>
            {initial.id ? "Modifier le stopdesk" : "Nouveau stopdesk"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-1">
          <div className="border border-charcoal/10 bg-[#FBF7F2] px-3 py-2 text-[11px] uppercase tracking-[0.14em] text-charcoal/58">
            {serviceName}
          </div>
          <div className="space-y-1.5">
            <Label>Wilaya</Label>
            <Select
              value={draft.wilayaCode || undefined}
              onValueChange={(value) =>
                setDraft((current) => ({ ...current, wilayaCode: value }))
              }
            >
              <SelectTrigger className="w-full rounded-none border-charcoal/14">
                <SelectValue placeholder="Choisir une wilaya" />
              </SelectTrigger>
              <SelectContent>
                {wilayas.map((wilaya) => (
                  <SelectItem key={wilaya.id} value={wilaya.code}>
                    {wilaya.code} - {wilaya.name.fr}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Nom (FR)</Label>
            <Input
              value={draft.stopdeskName.fr}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  stopdeskName: {
                    ...current.stopdeskName,
                    fr: event.target.value,
                  },
                }))
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label>Nom (AR)</Label>
            <Input
              dir="rtl"
              value={draft.stopdeskName.ar}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  stopdeskName: {
                    ...current.stopdeskName,
                    ar: event.target.value,
                  },
                }))
              }
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_120px]">
            <div className="space-y-1.5">
              <Label>Prix (DZD)</Label>
              <Input
                type="number"
                min={0}
                value={draft.price}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    price: Number(event.target.value || 0),
                  }))
                }
              />
            </div>
            <div className="flex items-end">
              <div className="flex items-center gap-2 pb-2">
                <Switch
                  id="stopdesk-active"
                  checked={draft.active}
                  onCheckedChange={(checked) =>
                    setDraft((current) => ({ ...current, active: checked }))
                  }
                />
                <Label htmlFor="stopdesk-active">Active</Label>
              </div>
            </div>
          </div>
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary" size="sm">
              Annuler
            </Button>
          </DialogClose>
          <Button size="sm" disabled={isPending} onClick={handleSave}>
            {initial.id ? "Mettre a jour" : "Creer"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DeliveryTab() {
  const snap = useSyncExternalStore(
    subscribeAdminShipping,
    getAdminShippingSnapshot,
  );
  const [isPending, startTransition] = useTransition();
  const [formMode, setFormMode] = useState<"create" | "edit" | null>(null);
  const [editService, setEditService] = useState<AdminDeliveryService | null>(
    null,
  );
  const [wilayaDialog, setWilayaDialog] = useState<
    (AdminWilayaInput & { id?: string }) | null
  >(null);
  const [placeDialog, setPlaceDialog] = useState<
    (AdminAinTemouchentPlaceInput & { id?: string }) | null
  >(null);
  const [stopdeskDialog, setStopdeskDialog] = useState<
    (AdminStopdeskLocationInput & { id?: string }) | null
  >(null);
  const [selectedServiceId, setSelectedServiceId] = useState<string>("");
  const [deliveryError, setDeliveryError] = useState("");
  const [wilayaQuery, setWilayaQuery] = useState("");
  const [savingRateKey, setSavingRateKey] = useState<string | null>(null);
  const [rateDrafts, setRateDrafts] = useState<
    Record<string, { price: string; active: boolean }>
  >({});

  const selectedService =
    snap.services.find((service) => service.id === selectedServiceId) ?? null;
  const filteredWilayas = snap.wilayas.filter((wilaya) => {
    if (!wilayaQuery.trim()) return true;
    const query = wilayaQuery.trim().toLowerCase();
    return (
      wilaya.code.includes(query) ||
      wilaya.name.fr.toLowerCase().includes(query) ||
      wilaya.name.ar.includes(query)
    );
  });
  const serviceCommunes = snap.ainTemouchentCommunes.filter(
    (commune) => commune.deliveryServiceId === selectedServiceId,
  );
  const serviceStopdesks = snap.stopdeskLocations.filter(
    (location) => location.deliveryServiceId === selectedServiceId,
  );
  const activeHomeRateCount = snap.homeDeliveryRates.filter(
    (rate) => rate.deliveryServiceId === selectedServiceId && rate.active,
  ).length;
  const activeCommuneCount = serviceCommunes.filter(
    (commune) => commune.active,
  ).length;
  const activeStopdeskCount = serviceStopdesks.filter(
    (location) => location.active,
  ).length;

  useEffect(() => {
    if (
      selectedServiceId &&
      snap.services.some((service) => service.id === selectedServiceId)
    ) {
      return;
    }
    const nextService =
      snap.services.find((service) => service.active) ?? snap.services[0];
    setSelectedServiceId(nextService?.id ?? "");
  }, [selectedServiceId, snap.services, snap.version]);

  useEffect(() => {
    if (!selectedServiceId) {
      setRateDrafts({});
      return;
    }

    const nextDrafts: Record<string, { price: string; active: boolean }> = {};
    for (const wilaya of snap.wilayas) {
      const rate = snap.homeDeliveryRates.find(
        (entry) =>
          entry.deliveryServiceId === selectedServiceId &&
          entry.wilayaCode === wilaya.code,
      );
      nextDrafts[wilaya.code] = {
        price: String(rate?.price ?? 0),
        active: rate?.active ?? false,
      };
    }
    setRateDrafts(nextDrafts);
  }, [selectedServiceId, snap.homeDeliveryRates, snap.version, snap.wilayas]);

  function updateRateDraft(
    wilayaCode: string,
    next: Partial<{ price: string; active: boolean }>,
  ) {
    setRateDrafts((current) => ({
      ...current,
      [wilayaCode]: {
        price: next.price ?? current[wilayaCode]?.price ?? "0",
        active: next.active ?? current[wilayaCode]?.active ?? false,
      },
    }));
  }

  function handleSaveRate(wilaya: AdminWilaya) {
    if (!selectedService) return;
    const draft = rateDrafts[wilaya.code];
    const price = Number(draft?.price ?? 0);
    startTransition(async () => {
      try {
        setDeliveryError("");
        setSavingRateKey(wilaya.code);
        await upsertHomeDeliveryRate({
          wilayaCode: wilaya.code,
          deliveryServiceId: selectedService.id,
          price: Number.isFinite(price) ? price : 0,
          active: draft?.active ?? false,
        });
      } catch (error) {
        setDeliveryError(
          formatAdminError(error, "Impossible d'enregistrer ce tarif."),
        );
      } finally {
        setSavingRateKey(null);
      }
    });
  }

  return (
    <div className="space-y-4">
      {!snap.loaded ? (
        <Card>
          <CardContent className="p-4 text-sm text-charcoal/56">
            Chargement de la configuration livraison...
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 xl:grid-cols-[280px_minmax(0,1fr)]">
          <Card className="overflow-hidden rounded-none border-charcoal/10 shadow-none">
            <CardHeader className="border-b border-charcoal/10 bg-[#FBF7F2] p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardTitle className="text-base">Services</CardTitle>
                  <CardDescription>
                    Nom, types et activation.
                  </CardDescription>
                </div>
                <Button
                  size="sm"
                  onClick={() => {
                    setEditService(null);
                    setFormMode("create");
                  }}
                >
                  <Plus className="h-4 w-4 me-1" /> Ajouter
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 p-3">
              {snap.services.length === 0 ? (
                <div className="border border-dashed border-charcoal/14 bg-[#F8F3EC] p-4 text-sm text-charcoal/56">
                  Aucun service de livraison pour le moment.
                </div>
              ) : (
                snap.services.map((service) => (
                  <div
                    key={service.id}
                    className={cn(
                      "border p-3 transition-colors",
                      selectedServiceId === service.id
                        ? "border-charcoal/18 bg-[#F7F0E7]"
                        : "border-charcoal/10 bg-white",
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        className="flex-1 text-left"
                        onClick={() => setSelectedServiceId(service.id)}
                      >
                        <p className="text-sm font-medium text-charcoal">
                          {service.name.fr}
                        </p>
                        {service.name.ar && service.name.ar !== service.name.fr ? (
                          <p className="mt-1 text-xs text-charcoal/52" dir="rtl">
                            {service.name.ar}
                          </p>
                        ) : null}
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {service.supportedTypes.map((type) => (
                            <Badge key={type} variant="secondary">
                              {formatDeliveryType(type)}
                            </Badge>
                          ))}
                        </div>
                      </button>
                      <div className="flex items-center gap-1">
                        <Switch
                          checked={service.active}
                          disabled={isPending}
                          onCheckedChange={() =>
                            startTransition(async () => {
                              try {
                                setDeliveryError("");
                                await toggleDeliveryService(service.id);
                              } catch (error) {
                                setDeliveryError(
                                  formatAdminError(
                                    error,
                                    "Impossible de mettre a jour ce service.",
                                  ),
                                );
                              }
                            })
                          }
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setEditService(service);
                            setFormMode("edit");
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={isPending}
                          onClick={() =>
                            startTransition(async () => {
                              try {
                                setDeliveryError("");
                                await deleteDeliveryService(service.id);
                              } catch (error) {
                                setDeliveryError(
                                  formatAdminError(
                                    error,
                                    "Impossible de supprimer ce service.",
                                  ),
                                );
                              }
                            })
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5 text-red-500" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card className="overflow-hidden rounded-none border-charcoal/10 shadow-none">
              <CardHeader className="border-b border-charcoal/10 bg-white p-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                  <div>
                    <CardTitle className="text-base">Configuration</CardTitle>
                    <CardDescription>
                      Service d&apos;abord, puis ses wilayas, lieux et tarifs.
                    </CardDescription>
                  </div>
                  <Select
                    value={selectedServiceId || undefined}
                    onValueChange={setSelectedServiceId}
                  >
                    <SelectTrigger className="w-full rounded-none border-charcoal/14 sm:w-56">
                      <SelectValue placeholder="Choisir un service" />
                    </SelectTrigger>
                    <SelectContent>
                      {snap.services.map((service) => (
                        <SelectItem key={service.id} value={service.id}>
                          {service.name.fr}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 p-4">
                {selectedService ? (
                  <>
                    <div className="flex flex-wrap items-center gap-2 border border-charcoal/10 bg-[#FBF7F2] px-3 py-2">
                      <Badge variant={selectedService.active ? "active" : "inactive"}>
                        {selectedService.active ? "Actif" : "Inactif"}
                      </Badge>
                      {selectedService.supportedTypes.map((type) => (
                        <Badge key={type} variant="secondary">
                          {formatDeliveryType(type)}
                        </Badge>
                      ))}
                    </div>
                    <div className="grid gap-px border border-charcoal/10 bg-charcoal/10 sm:grid-cols-3">
                      <div className="bg-white px-3 py-2">
                        <p className="text-[10px] uppercase tracking-[0.16em] text-charcoal/46">
                          Domicile
                        </p>
                        <p className="mt-1 text-sm font-medium text-charcoal">
                          {activeHomeRateCount} wilaya
                          {activeHomeRateCount !== 1 ? "s" : ""}
                        </p>
                      </div>
                      <div className="bg-white px-3 py-2">
                        <p className="text-[10px] uppercase tracking-[0.16em] text-charcoal/46">
                          Ain Temouchent
                        </p>
                        <p className="mt-1 text-sm font-medium text-charcoal">
                          {activeCommuneCount} lieu
                          {activeCommuneCount !== 1 ? "x" : ""}
                        </p>
                      </div>
                      <div className="bg-white px-3 py-2">
                        <p className="text-[10px] uppercase tracking-[0.16em] text-charcoal/46">
                          Stopdesk
                        </p>
                        <p className="mt-1 text-sm font-medium text-charcoal">
                          {activeStopdeskCount} point
                          {activeStopdeskCount !== 1 ? "s" : ""}
                        </p>
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-charcoal/56">
                    Ajoutez ou choisissez un service pour le configurer.
                  </p>
                )}

                {snap.error ? <p className="text-sm text-red-600">{snap.error}</p> : null}
                {deliveryError ? (
                  <p className="text-sm text-red-600">{deliveryError}</p>
                ) : null}
              </CardContent>
            </Card>

            {selectedService?.supportedTypes.includes("home_delivery") ? (
              <Card className="overflow-hidden rounded-none border-charcoal/10 shadow-none">
                <CardHeader className="border-b border-charcoal/10 bg-white p-4">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                      <CardTitle className="text-base">Tarifs par wilaya</CardTitle>
                      <CardDescription>
                        Toutes les wilayas de la base sont disponibles. Ajoutez-en une
                        nouvelle ici si besoin.
                      </CardDescription>
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <Input
                        value={wilayaQuery}
                        onChange={(event) => setWilayaQuery(event.target.value)}
                        placeholder="Rechercher une wilaya"
                        className="rounded-none sm:w-56"
                      />
                      <Button size="sm" onClick={() => setWilayaDialog(EMPTY_CUSTOM_WILAYA)}>
                        <Plus className="h-4 w-4 me-1" /> Ajouter une wilaya
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="max-h-[520px] overflow-y-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Wilaya</TableHead>
                          <TableHead>Prix (DZD)</TableHead>
                          <TableHead>Actif</TableHead>
                          <TableHead className="w-24" />
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredWilayas.map((wilaya) => {
                          const draft = rateDrafts[wilaya.code] ?? {
                            price: "0",
                            active: false,
                          };
                          const isSaving = savingRateKey === wilaya.code;
                          return (
                            <TableRow key={wilaya.id}>
                              <TableCell className="text-sm">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="font-medium text-charcoal">
                                    {wilaya.code} - {wilaya.name.fr}
                                  </p>
                                  <Badge variant="secondary">
                                    {wilaya.isOfficial ? "Officielle" : "Ajoutée"}
                                  </Badge>
                                </div>
                                <p className="mt-1 text-xs text-charcoal/48" dir="rtl">
                                  {wilaya.name.ar}
                                </p>
                              </TableCell>
                              <TableCell>
                                <Input
                                  type="number"
                                  min={0}
                                  value={draft.price}
                                  className="h-9 w-28 rounded-none"
                                  onChange={(event) =>
                                    updateRateDraft(wilaya.code, {
                                      price: event.target.value,
                                    })
                                  }
                                />
                              </TableCell>
                              <TableCell>
                                <Switch
                                  checked={draft.active}
                                  onCheckedChange={(checked) =>
                                    updateRateDraft(wilaya.code, {
                                      active: checked,
                                    })
                                  }
                                />
                              </TableCell>
                              <TableCell>
                                <Button
                                  size="sm"
                                  className="h-8 rounded-none"
                                  disabled={isPending || isSaving}
                                  onClick={() => handleSaveRate(wilaya)}
                                >
                                  {isSaving ? "..." : "OK"}
                                </Button>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                        {filteredWilayas.length === 0 ? (
                          <TableRow>
                            <TableCell
                              colSpan={4}
                              className="py-8 text-center text-charcoal/40"
                            >
                              Aucune wilaya ne correspond a la recherche.
                            </TableCell>
                          </TableRow>
                        ) : null}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            ) : selectedService ? (
              <div className="border border-dashed border-charcoal/14 bg-[#F8F3EC] p-4 text-sm text-charcoal/56">
                Ce service ne propose pas la livraison a domicile.
              </div>
            ) : null}

            {selectedService?.supportedTypes.includes("ain_temouchent") ? (
              <Card className="overflow-hidden rounded-none border-charcoal/10 shadow-none">
                <CardHeader className="border-b border-charcoal/10 bg-white p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <CardTitle className="text-base">Lieux Ain Temouchent</CardTitle>
                      <CardDescription>
                        Wilaya forcee a Ain Temouchent, puis selection du lieu et de son tarif.
                      </CardDescription>
                    </div>
                    <Button
                      size="sm"
                      onClick={() =>
                        selectedService &&
                        setPlaceDialog(createEmptyPlaceInput(selectedService.id))
                      }
                    >
                      <Plus className="h-4 w-4 me-1" /> Ajouter
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Lieu</TableHead>
                        <TableHead>Prix (DZD)</TableHead>
                        <TableHead>Actif</TableHead>
                        <TableHead className="w-24" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {serviceCommunes.map((commune) => (
                        <TableRow key={commune.id}>
                          <TableCell className="text-sm">
                            <p className="font-medium text-charcoal">
                              {commune.communeName.fr}
                            </p>
                            <p className="mt-1 text-xs text-charcoal/48" dir="rtl">
                              {commune.communeName.ar}
                            </p>
                            <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-charcoal/38">
                              {commune.communeCode}
                            </p>
                          </TableCell>
                          <TableCell>{commune.price}</TableCell>
                          <TableCell>
                            <Badge variant={commune.active ? "active" : "inactive"}>
                              {commune.active ? "Actif" : "Inactif"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() =>
                                  setPlaceDialog({
                                    id: commune.id,
                                    deliveryServiceId: commune.deliveryServiceId,
                                    communeName: { ...commune.communeName },
                                    price: commune.price,
                                    active: commune.active,
                                  })
                                }
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                disabled={isPending}
                                onClick={() =>
                                  startTransition(async () => {
                                    try {
                                      setDeliveryError("");
                                      await deleteAinTemouchentPlace(commune.id);
                                    } catch (error) {
                                      setDeliveryError(
                                        formatAdminError(
                                          error,
                                          "Impossible de supprimer ce lieu.",
                                        ),
                                      );
                                    }
                                  })
                                }
                              >
                                <Trash2 className="h-3.5 w-3.5 text-red-500" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                      {serviceCommunes.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={4}
                            className="py-8 text-center text-charcoal/40"
                          >
                            Aucun lieu configure.
                          </TableCell>
                        </TableRow>
                      ) : null}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            ) : null}

            {selectedService?.supportedTypes.includes("stop_desk") ? (
              <Card className="overflow-hidden rounded-none border-charcoal/10 shadow-none">
                <CardHeader className="border-b border-charcoal/10 bg-white p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <CardTitle className="text-base">Stopdesks</CardTitle>
                      <CardDescription>
                        Plusieurs points peuvent exister dans la meme wilaya, chacun avec son propre tarif.
                      </CardDescription>
                    </div>
                    <Button
                      size="sm"
                      onClick={() =>
                        selectedService &&
                        setStopdeskDialog(createEmptyStopdeskInput(selectedService.id))
                      }
                    >
                      <Plus className="h-4 w-4 me-1" /> Ajouter
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Zone</TableHead>
                        <TableHead>Point</TableHead>
                        <TableHead>Prix</TableHead>
                        <TableHead>Actif</TableHead>
                        <TableHead className="w-24" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {serviceStopdesks.map((location) => (
                        <TableRow key={location.id}>
                          <TableCell className="text-sm">
                            <p className="font-medium text-charcoal">
                              {location.wilayaCode} - {location.wilayaName.fr}
                            </p>
                            <p className="mt-1 text-xs text-charcoal/48" dir="rtl">
                              {location.wilayaName.ar}
                            </p>
                          </TableCell>
                          <TableCell className="text-sm">
                            <p className="font-medium text-charcoal">
                              {location.stopdeskName.fr}
                            </p>
                            <p className="mt-1 text-xs text-charcoal/48" dir="rtl">
                              {location.stopdeskName.ar}
                            </p>
                            <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-charcoal/38">
                              {location.stopdeskId}
                            </p>
                          </TableCell>
                          <TableCell>{location.price}</TableCell>
                          <TableCell>
                            <Badge variant={location.active ? "active" : "inactive"}>
                              {location.active ? "Actif" : "Inactif"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() =>
                                  setStopdeskDialog({
                                    id: location.id,
                                    deliveryServiceId: location.deliveryServiceId,
                                    wilayaCode: location.wilayaCode,
                                    stopdeskName: { ...location.stopdeskName },
                                    price: location.price,
                                    active: location.active,
                                  })
                                }
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                disabled={isPending}
                                onClick={() =>
                                  startTransition(async () => {
                                    try {
                                      setDeliveryError("");
                                      await deleteStopdeskLocation(location.id);
                                    } catch (error) {
                                      setDeliveryError(
                                        formatAdminError(
                                          error,
                                          "Impossible de supprimer ce stopdesk.",
                                        ),
                                      );
                                    }
                                  })
                                }
                              >
                                <Trash2 className="h-3.5 w-3.5 text-red-500" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                      {serviceStopdesks.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={5}
                            className="py-8 text-center text-charcoal/40"
                          >
                            Aucun stopdesk configure.
                          </TableCell>
                        </TableRow>
                      ) : null}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            ) : null}
          </div>
        </div>
      )}

      {formMode && (
        <DeliveryServiceDialog
          mode={formMode}
          initial={
            editService
              ? {
                  id: editService.id,
                  name: { ...editService.name },
                  supportedTypes: [...editService.supportedTypes],
                  active: editService.active,
                }
              : EMPTY_SERVICE
          }
          onClose={() => setFormMode(null)}
        />
      )}

      {wilayaDialog ? (
        <WilayaDialog
          initial={wilayaDialog}
          onClose={() => setWilayaDialog(null)}
        />
      ) : null}

      {placeDialog && selectedService ? (
        <AinTemouchentPlaceDialog
          initial={placeDialog}
          serviceName={selectedService.name.fr}
          onClose={() => setPlaceDialog(null)}
        />
      ) : null}

      {stopdeskDialog && selectedService ? (
        <StopdeskLocationDialog
          initial={stopdeskDialog}
          serviceName={selectedService.name.fr}
          wilayas={snap.wilayas}
          onClose={() => setStopdeskDialog(null)}
        />
      ) : null}
    </div>
  );
}

// ─── MAIN VIEW ────────────────────────────────────────────────────────────────

export function AdminSettingsView() {
  const locale = useLocaleStore((s) => s.locale);

  return (
    <div className="space-y-5" dir={getDirection(locale)}>
      <div>
        <h1 className="text-2xl font-medium tracking-tight text-charcoal">
          Paramètres
        </h1>
        <p className="mt-0.5 text-sm text-charcoal/56">
          Informations de la boutique, réseaux sociaux et couleurs produits
        </p>
      </div>

      <Tabs defaultValue="store">
        <TabsList>
          <TabsTrigger value="store">Boutique</TabsTrigger>
          <TabsTrigger value="social">Réseaux sociaux</TabsTrigger>
          <TabsTrigger value="colors">Couleurs</TabsTrigger>
          <TabsTrigger value="sizes">Tailles</TabsTrigger>
          <TabsTrigger value="delivery">Livraison</TabsTrigger>
        </TabsList>
        <TabsContent value="store">
          <Card>
            <CardContent className="p-5">
              <StoreInfoTab />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="social">
          <Card>
            <CardContent className="p-5">
              <SocialMediaTab />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="colors">
          <ColorsTab />
        </TabsContent>
        <TabsContent value="sizes">
          <SizesTab />
        </TabsContent>
        <TabsContent value="delivery">
          <DeliveryTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
