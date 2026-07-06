"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { z } from "zod";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { buttonStyles, Button } from "@/components/ui/button";
import { applyCoupon, submitOrder } from "@/lib/api";
import {
  calculateCheckoutSummary,
  getAinTemouchentCommunes,
  getDeliveryServiceById,
  getDeliveryServices,
  getHomeDeliveryWilayas,
  getStopdeskLocations,
  getStopdeskWilayas,
  mapCheckoutCartItems,
  resolveCheckoutLocationLabel,
  resolveStopdeskName,
} from "@/lib/checkout";
import { localize, t } from "@/lib/i18n";
import { useCartStore } from "@/lib/stores/cart-store";
import { useLocaleStore } from "@/lib/stores/locale-store";
import { useResolvedCartLines } from "@/lib/use-resolved-cart-lines";
import type {
  CheckoutCartItem,
  CheckoutConfig,
  CheckoutSummary,
  Locale,
  ServiceType,
  CartLine,
} from "@/lib/types";
import { cn, formatCurrency, getDirection } from "@/lib/utils";

const deliveryTypes = ["ain_temouchent", "stop_desk", "home_delivery"] as const;

function FieldError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }

  return <p className="text-[12px] leading-5 text-[#8E4A43]">{message}</p>;
}

function SummaryPanel({
  locale,
  items,
  summary,
  locationLabel,
  isCouponApplied,
  couponCode,
  couponInput,
  couponError,
  isCouponPending,
  onCouponInputChange,
  onApplyCoupon,
  onRemoveCoupon,
}: {
  locale: Locale;
  items: CheckoutCartItem[];
  summary: CheckoutSummary;
  locationLabel: string;
  isCouponApplied: boolean;
  couponCode?: string;
  couponInput: string;
  couponError?: string | null;
  isCouponPending: boolean;
  onCouponInputChange: (value: string) => void;
  onApplyCoupon: () => void;
  onRemoveCoupon: () => void;
}) {
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="border border-charcoal/10 bg-white/74 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-4 border-b border-charcoal/10 pb-4">
        <div>
          <h2 className="text-[13px] font-medium tracking-[0.01em] text-charcoal">
            {t(locale, "checkout.summaryTitle")}
          </h2>
          <p className="mt-1 text-[11px] uppercase tracking-[0.18em] text-charcoal/48">
            {totalQuantity} {t(locale, "checkout.itemsCount")}
          </p>
        </div>
        <p className="text-sm font-medium text-charcoal">
          {formatCurrency(summary.total, locale)}
        </p>
      </div>

      <div className="space-y-3 pt-4">
        {items.map((item) => (
          <div
            key={item.id}
            className="grid grid-cols-[4.4rem_1fr_auto] gap-3 border-b border-charcoal/8 pb-3 last:border-b-0 last:pb-0"
          >
            <div className="relative aspect-[0.82] overflow-hidden bg-almond/60">
              <Image
                src={item.image}
                alt={item.nameFr}
                fill
                sizes="72px"
                className="object-contain p-1.5"
              />
            </div>
            <div className="min-w-0 space-y-1">
              <p className="truncate text-[13px] font-medium leading-5 text-charcoal">
                {item.nameFr}
              </p>
              <p className="text-[12px] leading-5 text-charcoal/58">
                {item.color} · {item.size} · ×{item.quantity}
              </p>
            </div>
            <p className="text-[12px] font-medium text-charcoal">
              {formatCurrency(item.unitPrice * item.quantity, locale)}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-4 border-t border-charcoal/10 pt-4">
        <label className="block space-y-2">
          <span className="text-[11px] uppercase tracking-[0.18em] text-charcoal/52">
            {t(locale, "checkout.coupon")}
          </span>
          <div className="flex gap-2">
            <input
              value={couponInput}
              onChange={(event) => onCouponInputChange(event.target.value)}
              className="h-10 min-w-0 flex-1 border border-charcoal/14 bg-white px-3 text-sm text-charcoal outline-none transition-colors placeholder:text-charcoal/34 focus:border-charcoal"
            />
            {couponCode ? (
              <button
                type="button"
                onClick={onRemoveCoupon}
                className="inline-flex shrink-0 items-center justify-center border border-charcoal/14 bg-white px-3 text-[12px] text-charcoal transition-colors hover:border-charcoal/24"
              >
                {t(locale, "checkout.removeCoupon")}
              </button>
            ) : (
              <button
                type="button"
                onClick={onApplyCoupon}
                disabled={isCouponPending}
                className="inline-flex shrink-0 items-center justify-center border border-charcoal bg-charcoal px-3 text-[12px] text-cream transition-colors hover:bg-[#231f1c] disabled:opacity-60"
              >
                {t(locale, "checkout.applyCoupon")}
              </button>
            )}
          </div>
        </label>
        {isCouponApplied ? (
          <div className="mt-2 border border-charcoal/10 bg-[#FBF8F4] px-3 py-2">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[10px] uppercase tracking-[0.18em] text-charcoal/46">
                {t(locale, "checkout.appliedCoupon")}
              </span>
              <span className="text-sm font-medium text-charcoal">
                - {formatCurrency(summary.discount, locale)}
              </span>
            </div>
            {couponCode ? (
              <p className="mt-1 text-[11px] text-charcoal/46">{couponCode}</p>
            ) : null}
          </div>
        ) : null}
        {couponError ? (
          <p className="mt-2 text-[12px] text-[#8E4A43]">{couponError}</p>
        ) : null}
      </div>

      <div className="mt-4 space-y-2 border-t border-charcoal/10 pt-4 text-[13px] text-charcoal/68">
        <div className="flex items-center justify-between gap-4">
          <span>{t(locale, "common.subtotal")}</span>
          <span>{formatCurrency(summary.subtotal, locale)}</span>
        </div>
        <div className="flex items-start justify-between gap-4">
          <div>
            <span>{t(locale, "common.shipping")}</span>
            {locationLabel ? (
              <p className="mt-1 text-[11px] text-charcoal/46">
                {locationLabel}
              </p>
            ) : null}
          </div>
          <span>{formatCurrency(summary.deliveryFee, locale)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span>{t(locale, "common.discount")}</span>
          <span>- {formatCurrency(summary.discount, locale)}</span>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-charcoal/10 pt-4 text-sm font-medium text-charcoal">
        <span>{t(locale, "common.total")}</span>
        <span>{formatCurrency(summary.total, locale)}</span>
      </div>
    </div>
  );
}

export function CheckoutForm({
  checkoutConfig,
  directLineItems,
  onOrderSubmitted,
}: {
  checkoutConfig: CheckoutConfig;
  directLineItems?: CartLine[];
  onOrderSubmitted?: () => void;
}) {
  const locale = useLocaleStore((state) => state.locale);
  const router = useRouter();
  const items = useCartStore((state) => state.items);
  const couponCode = useCartStore((state) => state.couponCode);
  const clearCart = useCartStore((state) => state.clearCart);
  const setCouponCode = useCartStore((state) => state.setCouponCode);
  const { lines, isHydrating } = useResolvedCartLines(items);

  const resolvedLines = directLineItems ?? lines;
  const resolvedIsHydrating = directLineItems ? false : isHydrating;

  const summaryItems = useMemo(() => mapCheckoutCartItems(resolvedLines), [resolvedLines]);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [couponInput, setCouponInput] = useState(couponCode ?? "");
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponValidatedCode, setCouponValidatedCode] = useState<string | null>(null);
  const [couponValidatedSubtotal, setCouponValidatedSubtotal] = useState<number | null>(null);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [isCouponPending, startCouponTransition] = useTransition();

  const schema = useMemo(
    () =>
      z
        .object({
          customerName: z
            .string()
            .trim()
            .min(1, t(locale, "validation.required")),
          phone: z
            .string()
            .trim()
            .regex(/^(05|06|07)\d{8}$/, t(locale, "validation.phone")),
          serviceType: z.enum(deliveryTypes).optional(),
          deliveryServiceId: z.string().optional(),
          communeCode: z.string().optional(),
          wilayaCode: z.string().optional(),
          stopDeskId: z.string().optional(),
          addressLine: z.string().optional(),
        })
        .superRefine((value, ctx) => {
          if (!value.deliveryServiceId) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: t(locale, "validation.deliveryService"),
              path: ["deliveryServiceId"],
            });
            return;
          }

          const service = getDeliveryServiceById(
            checkoutConfig,
            value.deliveryServiceId,
          );
          if (!service) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: t(locale, "validation.deliveryService"),
              path: ["deliveryServiceId"],
            });
            return;
          }

          const resolvedServiceType =
            service.supportedTypes.length === 1
              ? service.supportedTypes[0]
              : value.serviceType;

          if (!resolvedServiceType) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: t(locale, "validation.deliveryType"),
              path: ["serviceType"],
            });
            return;
          }

          if (!service.supportedTypes.includes(resolvedServiceType)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: t(locale, "validation.deliveryType"),
              path: ["serviceType"],
            });
            return;
          }

          if (
            resolvedServiceType === "ain_temouchent" &&
            !value.communeCode
          ) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: t(locale, "validation.commune"),
              path: ["communeCode"],
            });
          }

          if (
            (resolvedServiceType === "stop_desk" ||
              resolvedServiceType === "home_delivery") &&
            !value.wilayaCode
          ) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: t(locale, "validation.wilaya"),
              path: ["wilayaCode"],
            });
          }

          if (resolvedServiceType === "stop_desk") {
            const stopdeskCount = getStopdeskLocations(
              checkoutConfig,
              value.deliveryServiceId,
              value.wilayaCode,
            ).length;

            if (stopdeskCount > 1 && !value.stopDeskId) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: t(locale, "validation.stopdesk"),
                path: ["stopDeskId"],
              });
            }
          }

          if (
            resolvedServiceType === "home_delivery" &&
            !value.addressLine?.trim()
          ) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: t(locale, "validation.address"),
              path: ["addressLine"],
            });
          }
        }),
    [checkoutConfig, locale],
  );

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    mode: "onChange",
    defaultValues: {
      customerName: "",
      phone: "",
      serviceType: undefined,
      deliveryServiceId: "",
      communeCode: "",
      wilayaCode: "",
      stopDeskId: "",
      addressLine: "",
    },
  });

  const serviceType = useWatch({
    control: form.control,
    name: "serviceType",
  }) as ServiceType | undefined;
  const deliveryServiceId =
    useWatch({ control: form.control, name: "deliveryServiceId" }) ?? "";
  const communeCode =
    useWatch({ control: form.control, name: "communeCode" }) ?? "";
  const wilayaCode =
    useWatch({ control: form.control, name: "wilayaCode" }) ?? "";
  const stopDeskId =
    useWatch({ control: form.control, name: "stopDeskId" }) ?? "";
  const selectedService = useMemo(
    () => getDeliveryServiceById(checkoutConfig, deliveryServiceId),
    [checkoutConfig, deliveryServiceId],
  );
  const selectedSupportedTypes = useMemo(
    () => selectedService?.supportedTypes ?? [],
    [selectedService],
  );
  const shouldChooseType = selectedSupportedTypes.length > 1;
  const resolvedServiceType =
    selectedSupportedTypes.length === 1
      ? selectedSupportedTypes[0]
      : serviceType;

  const availableServices = useMemo(
    () => getDeliveryServices(checkoutConfig),
    [checkoutConfig],
  );
  const availableCommunes = useMemo(
    () => getAinTemouchentCommunes(checkoutConfig, deliveryServiceId),
    [checkoutConfig, deliveryServiceId],
  );
  const availableStopdeskWilayas = useMemo(
    () => getStopdeskWilayas(checkoutConfig, deliveryServiceId),
    [checkoutConfig, deliveryServiceId],
  );
  const availableHomeWilayas = useMemo(
    () => getHomeDeliveryWilayas(checkoutConfig, deliveryServiceId),
    [checkoutConfig, deliveryServiceId],
  );
  const availableStopdesks = useMemo(
    () => getStopdeskLocations(checkoutConfig, deliveryServiceId, wilayaCode),
    [checkoutConfig, deliveryServiceId, wilayaCode],
  );
  const inferredStopDeskId = useMemo(
    () =>
      availableStopdesks.length === 1
        ? (availableStopdesks[0]?.stopdeskId ?? "")
        : "",
    [availableStopdesks],
  );
  const resolvedStopDeskId = stopDeskId || inferredStopDeskId;

  const selection = useMemo(
    () => ({
      serviceType: resolvedServiceType,
      deliveryServiceId,
      communeCode,
      wilayaCode,
      stopDeskId:
        resolvedServiceType === "stop_desk" ? resolvedStopDeskId : "",
    }),
    [
      resolvedServiceType,
      deliveryServiceId,
      communeCode,
      wilayaCode,
      resolvedStopDeskId,
    ],
  );

  const summary = useMemo(
    () =>
      calculateCheckoutSummary(
        checkoutConfig,
        resolvedLines,
        selection,
        couponCode,
        couponDiscount,
      ),
    [checkoutConfig, resolvedLines, selection, couponCode, couponDiscount],
  );

  useEffect(() => {
    if (!couponCode) {
      setCouponDiscount(0);
      setCouponValidatedCode(null);
      setCouponValidatedSubtotal(null);
      return;
    }

    if (
      couponValidatedCode === couponCode &&
      couponValidatedSubtotal === summary.subtotal
    ) {
      return;
    }

    let cancelled = false;
    const validatedCouponCode = couponCode;

    async function refreshCouponDiscount() {
      const result = await applyCoupon(validatedCouponCode, summary.subtotal);
      if (!cancelled) {
        setCouponDiscount(result.discount);
        setCouponValidatedCode(validatedCouponCode);
        setCouponValidatedSubtotal(summary.subtotal);
      }
    }

    void refreshCouponDiscount();

    return () => {
      cancelled = true;
    };
  }, [couponCode, couponValidatedCode, couponValidatedSubtotal, summary.subtotal]);
  const locationLabel = useMemo(
    () => resolveCheckoutLocationLabel(checkoutConfig, locale, selection),
    [checkoutConfig, locale, selection],
  );
  const isCouponApplied = Boolean(couponCode && summary.discount > 0);
  const resolvedServiceTypeLabel =
    resolvedServiceType === "ain_temouchent"
      ? t(locale, "checkout.ainTemouchent")
      : resolvedServiceType === "stop_desk"
        ? t(locale, "checkout.stopDesk")
        : resolvedServiceType === "home_delivery"
          ? t(locale, "checkout.homeDelivery")
          : "";
  const ainTemouchentWilayaLabel = localize(locale, {
    fr: "Ain Temouchent",
    ar: "عين تموشنت",
  });

  useEffect(() => {
    setCouponInput(couponCode ?? "");
  }, [couponCode]);

  useEffect(() => {
    if (!selectedService) {
      if (serviceType) {
        form.setValue("serviceType", undefined, {
          shouldValidate: true,
          shouldDirty: true,
        });
      }
      return;
    }

    if (selectedSupportedTypes.length === 1) {
      const nextType = selectedSupportedTypes[0];
      if (serviceType !== nextType) {
        form.setValue("serviceType", nextType, {
          shouldValidate: true,
          shouldDirty: true,
        });
      }
      if (nextType === "ain_temouchent" && wilayaCode !== "46") {
        form.setValue("wilayaCode", "46", {
          shouldValidate: true,
          shouldDirty: true,
        });
      }
      return;
    }

    if (serviceType && !selectedSupportedTypes.includes(serviceType)) {
      form.setValue("serviceType", undefined, {
        shouldValidate: true,
        shouldDirty: true,
      });
    }
  }, [
    form,
    selectedService,
    selectedSupportedTypes,
    serviceType,
    wilayaCode,
  ]);

  useEffect(() => {
    if (resolvedServiceType !== "stop_desk") {
      return;
    }

    if (
      availableStopdesks.length === 1 &&
      stopDeskId !== availableStopdesks[0]?.stopdeskId
    ) {
      form.setValue("stopDeskId", availableStopdesks[0]!.stopdeskId, {
        shouldValidate: true,
        shouldDirty: true,
      });
      return;
    }

    if (
      stopDeskId &&
      !availableStopdesks.some((location) => location.stopdeskId === stopDeskId)
    ) {
      form.setValue("stopDeskId", "", {
        shouldValidate: true,
        shouldDirty: true,
      });
    }
  }, [availableStopdesks, form, resolvedServiceType, stopDeskId]);

  async function handleApplyCoupon() {
    const nextCode = couponInput.trim();

    if (!nextCode) {
      setCouponError(t(locale, "checkout.invalidCoupon"));
      return;
    }

    setCouponError(null);

    startCouponTransition(async () => {
      const result = await applyCoupon(nextCode, summary.subtotal);

      if (result.discount <= 0) {
        setCouponCode(undefined);
        setCouponDiscount(0);
        setCouponValidatedCode(null);
        setCouponValidatedSubtotal(null);
        setCouponError(t(locale, "checkout.invalidCoupon"));
        return;
      }

      setCouponCode(nextCode);
      setCouponInput(nextCode);
      setCouponDiscount(result.discount);
      setCouponValidatedCode(nextCode);
      setCouponValidatedSubtotal(summary.subtotal);
      setCouponError(null);
    });
  }

  function handleRemoveCoupon() {
    setCouponCode(undefined);
    setCouponDiscount(0);
    setCouponValidatedCode(null);
    setCouponValidatedSubtotal(null);
    setCouponInput("");
    setCouponError(null);
  }

  async function onSubmit(values: z.infer<typeof schema>) {
    if (!values.deliveryServiceId || resolvedLines.length === 0 || resolvedIsHydrating) {
      return;
    }

    const nextService = getDeliveryServiceById(
      checkoutConfig,
      values.deliveryServiceId,
    );
    const nextServiceType =
      nextService?.supportedTypes.length === 1
        ? nextService.supportedTypes[0]
        : values.serviceType;

    if (!nextServiceType) {
      return;
    }

    try {
      setSubmissionError(null);
      const nextStopDeskId =
        nextServiceType === "stop_desk"
          ? values.stopDeskId || inferredStopDeskId || undefined
          : undefined;

      const result = await submitOrder({
        customerName: values.customerName,
        phone: values.phone,
        serviceType: nextServiceType,
        deliveryServiceId: values.deliveryServiceId,
        communeCode:
          nextServiceType === "ain_temouchent"
            ? values.communeCode
            : undefined,
        wilayaCode:
          nextServiceType === "ain_temouchent"
            ? "46"
            : (values.wilayaCode ?? ""),
        stopDeskId: nextStopDeskId,
        stopDeskOffice:
          nextServiceType === "stop_desk"
            ? resolveStopdeskName(checkoutConfig, locale, nextStopDeskId)
            : undefined,
        addressLine:
          nextServiceType === "home_delivery"
            ? values.addressLine?.trim()
            : undefined,
        items: resolvedLines.map((line) => ({
          productId: line.productId,
          variantId: line.variantId,
          quantity: line.quantity,
        })),
        couponCode,
      });

      if (onOrderSubmitted) {
        onOrderSubmitted();
      } else {
        clearCart();
      }
      router.push(`/order/success?ref=${result.reference}`);
    } catch {
      setSubmissionError(t(locale, "checkout.submitError"));
    }
  }

  if (!directLineItems && items.length > 0 && resolvedIsHydrating && resolvedLines.length < items.length) {
    return (
      <div
        className="mx-auto max-w-xl border border-charcoal/10 bg-white/76 p-6 text-center"
        dir={getDirection(locale)}
      >
        <h1 className="text-[1.55rem] font-medium tracking-[-0.03em] text-charcoal">
          {t(locale, "checkout.title")}
        </h1>
        <p className="mt-4 text-sm font-medium text-charcoal">
          {locale === "ar" ? "جاري تحميل السلة..." : "Chargement du panier..."}
        </p>
        <p className="mt-2 text-[13px] leading-6 text-charcoal/62">
          {locale === "ar"
            ? "نسترجع المنتجات المحفوظة حتى تتمكن من المتابعة."
            : "Nous recuperons les produits sauvegardes pour continuer."}
        </p>
      </div>
    );
  }

  if (summaryItems.length === 0) {
    return (
      <div
        className="mx-auto max-w-xl border border-charcoal/10 bg-white/76 p-6 text-center"
        dir={getDirection(locale)}
      >
        <h1 className="text-[1.55rem] font-medium tracking-[-0.03em] text-charcoal">
          {t(locale, "checkout.title")}
        </h1>
        <p className="mt-4 text-sm font-medium text-charcoal">
          {t(locale, "checkout.empty")}
        </p>
        <p className="mt-2 text-[13px] leading-6 text-charcoal/62">
          {t(locale, "checkout.emptyBody")}
        </p>
        <Link
          href="/shop"
          className={buttonStyles({ className: "!mt-6 !rounded-none" })}
        >
          {t(locale, "checkout.backToShop")}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4 lg:space-y-0" dir={getDirection(locale)}>
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setSummaryOpen((current) => !current)}
          className="flex w-full items-center justify-between border border-charcoal/10 bg-white/74 px-4 py-3 text-left"
        >
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-charcoal/46">
              {t(locale, "checkout.summaryToggle")}
            </p>
            <p className="mt-1 text-sm font-medium text-charcoal">
              {t(locale, "checkout.summaryTitle")}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-charcoal">
              {formatCurrency(summary.total, locale)}
            </span>
            <span className="text-lg text-charcoal/55">
              {summaryOpen ? "−" : "+"}
            </span>
          </div>
        </button>
        {summaryOpen ? (
          <div className="mt-3">
            <SummaryPanel
              locale={locale}
              items={summaryItems}
              summary={summary}
              locationLabel={locationLabel}
              isCouponApplied={isCouponApplied}
              couponCode={couponCode}
              couponInput={couponInput}
              couponError={couponError}
              isCouponPending={isCouponPending}
              onCouponInputChange={setCouponInput}
              onApplyCoupon={handleApplyCoupon}
              onRemoveCoupon={handleRemoveCoupon}
            />
          </div>
        ) : null}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(19rem,0.7fr)] lg:items-start lg:gap-8">
        <div className="space-y-5">
          <div className="space-y-2 border-b border-charcoal/10 pb-4">
            <h1 className="text-[1.65rem] font-medium tracking-[-0.03em] text-charcoal">
              {t(locale, "checkout.title")}
            </h1>
            <p className="text-[12px] leading-5 text-charcoal/58">
              {t(locale, "checkout.cashOnDelivery")}
            </p>
          </div>

          <form className="space-y-5" onSubmit={form.handleSubmit(onSubmit)}>
            <section className="space-y-4 border-b border-charcoal/10 pb-5">
              <div className="grid gap-4 md:grid-cols-2">
                <label className="block space-y-2">
                  <span className="text-[11px] uppercase tracking-[0.18em] text-charcoal/52">
                    {t(locale, "checkout.fullName")}
                  </span>
                  <input
                    className="h-11 w-full border border-charcoal/14 bg-white px-3 text-sm text-charcoal outline-none transition-colors focus:border-charcoal"
                    {...form.register("customerName")}
                  />
                  <FieldError
                    message={form.formState.errors.customerName?.message}
                  />
                </label>

                <label className="block space-y-2">
                  <span className="text-[11px] uppercase tracking-[0.18em] text-charcoal/52">
                    {t(locale, "checkout.phone")}
                  </span>
                  <input
                    autoComplete="tel"
                    className="h-11 w-full border border-charcoal/14 bg-white px-3 text-sm text-charcoal outline-none transition-colors focus:border-charcoal"
                    inputMode="numeric"
                    maxLength={10}
                    {...form.register("phone")}
                  />
                  <FieldError message={form.formState.errors.phone?.message} />
                </label>
              </div>
            </section>

            <section className="space-y-4 border-b border-charcoal/10 pb-5">
              <label className="block space-y-2">
                <span className="text-[11px] uppercase tracking-[0.18em] text-charcoal/52">
                  {t(locale, "checkout.deliveryService")}
                </span>
                <select
                  value={deliveryServiceId}
                  onChange={(event) => {
                    const nextServiceId = event.target.value;
                    const nextService = getDeliveryServiceById(
                      checkoutConfig,
                      nextServiceId,
                    );
                    const nextType =
                      nextService?.supportedTypes.length === 1
                        ? nextService.supportedTypes[0]
                        : undefined;

                    form.setValue("deliveryServiceId", nextServiceId, {
                      shouldValidate: true,
                      shouldDirty: true,
                    });
                    form.setValue("serviceType", nextType, {
                      shouldValidate: true,
                      shouldDirty: true,
                    });
                    form.setValue("communeCode", "", {
                      shouldValidate: true,
                      shouldDirty: true,
                    });
                    form.setValue(
                      "wilayaCode",
                      nextType === "ain_temouchent" ? "46" : "",
                      {
                        shouldValidate: true,
                        shouldDirty: true,
                      },
                    );
                    form.setValue("stopDeskId", "", {
                      shouldValidate: true,
                      shouldDirty: true,
                    });
                    form.setValue("addressLine", "", {
                      shouldValidate: true,
                      shouldDirty: true,
                    });
                  }}
                  className="h-11 w-full border border-charcoal/14 bg-white px-3 text-sm text-charcoal outline-none transition-colors focus:border-charcoal"
                >
                  <option value="">-</option>
                  {availableServices.map((service) => (
                    <option key={service.id} value={service.id}>
                      {localize(locale, service.name)}
                    </option>
                  ))}
                </select>
                <FieldError
                  message={form.formState.errors.deliveryServiceId?.message}
                />
              </label>

              {selectedService && !shouldChooseType ? (
                <div className="border border-charcoal/10 bg-[#FBF7F2] px-3 py-2">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal/46">
                    {t(locale, "checkout.serviceType")}
                  </p>
                  <p className="mt-1 text-sm font-medium text-charcoal">
                    {resolvedServiceTypeLabel}
                  </p>
                </div>
              ) : null}

              {selectedService && shouldChooseType ? (
                <label className="block space-y-2">
                  <span className="text-[11px] uppercase tracking-[0.18em] text-charcoal/52">
                    {t(locale, "checkout.serviceType")}
                  </span>
                  <select
                    value={serviceType ?? ""}
                    onChange={(event) => {
                      const nextType = event.target.value as ServiceType | "";

                      form.setValue("serviceType", nextType || undefined, {
                        shouldValidate: true,
                        shouldDirty: true,
                      });
                      form.setValue("communeCode", "", {
                        shouldValidate: true,
                        shouldDirty: true,
                      });
                      form.setValue(
                        "wilayaCode",
                        nextType === "ain_temouchent" ? "46" : "",
                        {
                          shouldValidate: true,
                          shouldDirty: true,
                        },
                      );
                      form.setValue("stopDeskId", "", {
                        shouldValidate: true,
                        shouldDirty: true,
                      });
                      form.setValue("addressLine", "", {
                        shouldValidate: true,
                        shouldDirty: true,
                      });
                    }}
                    className="h-11 w-full border border-charcoal/14 bg-white px-3 text-sm text-charcoal outline-none transition-colors focus:border-charcoal"
                  >
                    <option value="">-</option>
                    {selectedSupportedTypes.map((type) => (
                      <option key={type} value={type}>
                        {type === "ain_temouchent"
                          ? t(locale, "checkout.ainTemouchent")
                          : type === "stop_desk"
                            ? t(locale, "checkout.stopDesk")
                            : t(locale, "checkout.homeDelivery")}
                      </option>
                    ))}
                  </select>
                  <FieldError
                    message={form.formState.errors.serviceType?.message}
                  />
                </label>
              ) : null}

              {resolvedServiceType === "ain_temouchent" ? (
                <>
                  <label className="block space-y-2">
                    <span className="text-[11px] uppercase tracking-[0.18em] text-charcoal/52">
                      {t(locale, "checkout.wilaya")}
                    </span>
                    <input
                      readOnly
                      value={ainTemouchentWilayaLabel}
                      className="h-11 w-full border border-charcoal/14 bg-[#f5f1ea] px-3 text-sm text-charcoal outline-none"
                    />
                  </label>

                  <label className="block space-y-2">
                    <span className="text-[11px] uppercase tracking-[0.18em] text-charcoal/52">
                      {t(locale, "checkout.commune")}
                    </span>
                    <select
                      value={communeCode}
                      onChange={(event) =>
                        form.setValue("communeCode", event.target.value, {
                          shouldValidate: true,
                          shouldDirty: true,
                        })
                      }
                      disabled={!deliveryServiceId}
                      className="h-11 w-full border border-charcoal/14 bg-white px-3 text-sm text-charcoal outline-none transition-colors focus:border-charcoal disabled:bg-[#f5f1ea] disabled:text-charcoal/35"
                    >
                      <option value="">-</option>
                      {availableCommunes.map((commune) => (
                        <option
                          key={commune.communeCode}
                          value={commune.communeCode}
                        >
                          {localize(locale, commune.communeName)}
                        </option>
                      ))}
                    </select>
                    <FieldError
                      message={form.formState.errors.communeCode?.message}
                    />
                  </label>
                </>
              ) : null}

              {resolvedServiceType === "stop_desk" ? (
                <>
                  <label className="block space-y-2">
                    <span className="text-[11px] uppercase tracking-[0.18em] text-charcoal/52">
                      {t(locale, "checkout.wilaya")}
                    </span>
                    <select
                      value={wilayaCode}
                      onChange={(event) => {
                        form.setValue("wilayaCode", event.target.value, {
                          shouldValidate: true,
                          shouldDirty: true,
                        });
                        form.setValue("stopDeskId", "", {
                          shouldValidate: true,
                          shouldDirty: true,
                        });
                      }}
                      disabled={!deliveryServiceId}
                      className="h-11 w-full border border-charcoal/14 bg-white px-3 text-sm text-charcoal outline-none transition-colors focus:border-charcoal disabled:bg-[#f5f1ea] disabled:text-charcoal/35"
                    >
                      <option value="">-</option>
                      {availableStopdeskWilayas.map((wilaya) => (
                        <option
                          key={wilaya.wilayaCode}
                          value={wilaya.wilayaCode}
                        >
                          {localize(locale, wilaya.wilayaName)}
                        </option>
                      ))}
                    </select>
                    <FieldError
                      message={form.formState.errors.wilayaCode?.message}
                    />
                  </label>

                  {availableStopdesks.length > 1 ? (
                    <label className="block space-y-2">
                      <span className="text-[11px] uppercase tracking-[0.18em] text-charcoal/52">
                        {t(locale, "checkout.stopDeskPoint")}
                      </span>
                      <select
                        value={stopDeskId}
                        onChange={(event) =>
                          form.setValue("stopDeskId", event.target.value, {
                            shouldValidate: true,
                            shouldDirty: true,
                          })
                        }
                        disabled={!wilayaCode}
                        className="h-11 w-full border border-charcoal/14 bg-white px-3 text-sm text-charcoal outline-none transition-colors focus:border-charcoal disabled:bg-[#f5f1ea] disabled:text-charcoal/35"
                      >
                        <option value="">-</option>
                        {availableStopdesks.map((location) => (
                          <option
                            key={location.stopdeskId}
                            value={location.stopdeskId}
                          >
                            {localize(locale, location.stopdeskName)}
                          </option>
                        ))}
                      </select>
                      <FieldError
                        message={form.formState.errors.stopDeskId?.message}
                      />
                    </label>
                  ) : null}
                </>
              ) : null}

              {resolvedServiceType === "home_delivery" ? (
                <>
                  <label className="block space-y-2">
                    <span className="text-[11px] uppercase tracking-[0.18em] text-charcoal/52">
                      {t(locale, "checkout.wilaya")}
                    </span>
                    <select
                      value={wilayaCode}
                      onChange={(event) =>
                        form.setValue("wilayaCode", event.target.value, {
                          shouldValidate: true,
                          shouldDirty: true,
                        })
                      }
                      disabled={!deliveryServiceId}
                      className="h-11 w-full border border-charcoal/14 bg-white px-3 text-sm text-charcoal outline-none transition-colors focus:border-charcoal disabled:bg-[#f5f1ea] disabled:text-charcoal/35"
                    >
                      <option value="">-</option>
                      {availableHomeWilayas.map((wilaya) => (
                        <option
                          key={wilaya.wilayaCode}
                          value={wilaya.wilayaCode}
                        >
                          {localize(locale, wilaya.wilayaName)}
                        </option>
                      ))}
                    </select>
                    <FieldError
                      message={form.formState.errors.wilayaCode?.message}
                    />
                  </label>

                  <label className="block space-y-2">
                    <span className="text-[11px] uppercase tracking-[0.18em] text-charcoal/52">
                      {t(locale, "checkout.address")}
                    </span>
                    <textarea
                      rows={4}
                      className="min-h-28 w-full border border-charcoal/14 bg-white px-3 py-3 text-sm text-charcoal outline-none transition-colors focus:border-charcoal"
                      {...form.register("addressLine")}
                    />
                    <FieldError
                      message={form.formState.errors.addressLine?.message}
                    />
                  </label>
                </>
              ) : null}
            </section>

            {submissionError ? (
              <p className="text-[12px] leading-5 text-[#8E4A43]">
                {submissionError}
              </p>
            ) : null}

            <Button
              fullWidth
              type="submit"
              className="!rounded-none"
              disabled={
                !form.formState.isValid ||
                form.formState.isSubmitting ||
                resolvedLines.length === 0 ||
                resolvedIsHydrating ||
                (!directLineItems && resolvedLines.length !== items.length)
              }
            >
              {t(locale, "checkout.submit")}
            </Button>
          </form>
        </div>

        <aside className="hidden lg:block lg:sticky lg:top-24">
          <SummaryPanel
            locale={locale}
            items={summaryItems}
            summary={summary}
            locationLabel={locationLabel}
            isCouponApplied={isCouponApplied}
            couponCode={couponCode}
            couponInput={couponInput}
            couponError={couponError}
            isCouponPending={isCouponPending}
            onCouponInputChange={setCouponInput}
            onApplyCoupon={handleApplyCoupon}
            onRemoveCoupon={handleRemoveCoupon}
          />
        </aside>
      </div>
    </div>
  );
}
