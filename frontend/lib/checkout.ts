import { applyCouponDiscount } from "@/lib/calculations";
import { api_get } from "@/lib/api-client";
import { getProductVariantImageSrc } from "@/lib/product-images";
import { localize } from "@/lib/i18n";
import type {
  CartLine,
  CheckoutCartItem,
  CheckoutConfig,
  CheckoutSummary,
  LocalizedLabel,
  Locale,
  ServiceType,
} from "@/lib/types";

function createLabel(fr: string, ar: string): LocalizedLabel {
  return {
    fr: fr || ar,
    ar: ar || fr,
  };
}

// Mutable config populated by loadCheckoutConfig()
export let checkoutConfig: CheckoutConfig = {
  deliveryServices: [],
  ainTemouchentCommunes: [],
  stopdeskLocations: [],
  homeDeliveryRates: [],
};

const configListeners = new Set<() => void>();
let configLoaded = false;
let configLoading = false;

export function subscribeCheckoutConfig(listener: () => void) {
  configListeners.add(listener);
  if (!configLoaded && !configLoading) {
    loadCheckoutConfig();
  }
  return () => configListeners.delete(listener);
}

export async function loadCheckoutConfig(): Promise<CheckoutConfig> {
  if (configLoaded) return checkoutConfig;
  if (configLoading) {
    return new Promise((resolve) => {
      const handler = () => {
        configListeners.delete(handler);
        resolve(checkoutConfig);
      };
      configListeners.add(handler);
    });
  }

  configLoading = true;
  try {
    const data = await api_get<{
      delivery_services: Array<{
        id: string;
        name_fr: string;
        name_ar: string;
        supported_types: string[];
        active: boolean;
      }>;
      ain_temouchent_communes: Array<{
        commune_code: string;
        commune_name_fr: string;
        commune_name_ar: string;
        delivery_service_id: string;
        price: number;
        active: boolean;
      }>;
      stopdesk_locations: Array<{
        wilaya_code: string;
        wilaya_name_fr: string;
        wilaya_name_ar: string;
        delivery_service_id: string;
        stopdesk_id: string;
        stopdesk_name_fr: string;
        stopdesk_name_ar: string;
        price: number;
        active: boolean;
      }>;
      home_delivery_rates: Array<{
        wilaya_code: string;
        wilaya_name_fr: string;
        wilaya_name_ar: string;
        delivery_service_id: string | number;
        price: number;
        active: boolean;
      }>;
    }>("/storefront/checkout-config/");

    checkoutConfig = {
      deliveryServices: data.delivery_services.map((s) => ({
        id: String(s.id),
        name: createLabel(s.name_fr, s.name_ar),
        supportedTypes: s.supported_types as ServiceType[],
        active: s.active,
      })),
      ainTemouchentCommunes: data.ain_temouchent_communes.map((c) => ({
        communeCode: c.commune_code,
        communeName: createLabel(c.commune_name_fr, c.commune_name_ar),
        deliveryServiceId: String(c.delivery_service_id),
        price: c.price,
        active: c.active,
      })),
      stopdeskLocations: data.stopdesk_locations.map((l) => ({
        wilayaCode: l.wilaya_code,
        wilayaName: createLabel(l.wilaya_name_fr, l.wilaya_name_ar),
        deliveryServiceId: String(l.delivery_service_id),
        stopdeskId: l.stopdesk_id,
        stopdeskName: createLabel(l.stopdesk_name_fr, l.stopdesk_name_ar),
        price: l.price,
        active: l.active,
      })),
      homeDeliveryRates: data.home_delivery_rates.map((r) => ({
        wilayaCode: r.wilaya_code,
        wilayaName: createLabel(r.wilaya_name_fr, r.wilaya_name_ar),
        deliveryServiceId: String(r.delivery_service_id),
        price: r.price,
        active: r.active,
      })),
    };

    configLoaded = true;
    configLoading = false;
    configListeners.forEach((l) => l());
    return checkoutConfig;
  } catch {
    configLoading = false;
    return checkoutConfig;
  }
}

function uniqueByCode<T extends { wilayaCode: string }>(items: T[]) {
  return Array.from(
    new Map(items.map((item) => [item.wilayaCode, item])).values(),
  );
}

export function getDeliveryServices(
  config: CheckoutConfig,
  serviceType?: ServiceType,
) {
  if (!serviceType) {
    return config.deliveryServices.filter((service) => service.active);
  }
  return config.deliveryServices.filter(
    (service) =>
      service.active && service.supportedTypes.includes(serviceType),
  );
}

export function getDeliveryServiceById(
  config: CheckoutConfig,
  deliveryServiceId?: string,
) {
  if (!deliveryServiceId) return undefined;
  return config.deliveryServices.find(
    (service) => service.id === deliveryServiceId,
  );
}

export function getAinTemouchentCommunes(
  config: CheckoutConfig,
  deliveryServiceId?: string,
) {
  return config.ainTemouchentCommunes.filter(
    (commune) =>
      commune.active &&
      (!deliveryServiceId || commune.deliveryServiceId === deliveryServiceId),
  );
}

export function getStopdeskWilayas(
  config: CheckoutConfig,
  deliveryServiceId?: string,
) {
  return uniqueByCode(
    config.stopdeskLocations.filter(
      (location) =>
        location.active &&
        (!deliveryServiceId ||
          location.deliveryServiceId === deliveryServiceId),
    ),
  );
}

export function getHomeDeliveryWilayas(
  config: CheckoutConfig,
  deliveryServiceId?: string,
) {
  return uniqueByCode(
    config.homeDeliveryRates.filter(
      (rate) =>
        rate.active &&
        (!deliveryServiceId || rate.deliveryServiceId === deliveryServiceId),
    ),
  );
}

export function getStopdeskLocations(
  config: CheckoutConfig,
  deliveryServiceId?: string,
  wilayaCode?: string,
) {
  return config.stopdeskLocations.filter(
    (location) =>
      location.active &&
      (!deliveryServiceId ||
        location.deliveryServiceId === deliveryServiceId) &&
      (!wilayaCode || location.wilayaCode === wilayaCode),
  );
}

export function resolveCheckoutDeliveryFee(
  config: CheckoutConfig,
  selection: {
    serviceType?: ServiceType;
    deliveryServiceId?: string;
    communeCode?: string;
    wilayaCode?: string;
    stopDeskId?: string;
  },
) {
  if (!selection.serviceType || !selection.deliveryServiceId) return 0;

  if (selection.serviceType === "ain_temouchent") {
    return (
      config.ainTemouchentCommunes.find(
        (commune) =>
          commune.active &&
          commune.deliveryServiceId === selection.deliveryServiceId &&
          commune.communeCode === selection.communeCode,
      )?.price ?? 0
    );
  }

  if (selection.serviceType === "home_delivery") {
    return (
      config.homeDeliveryRates.find(
        (rate) =>
          rate.active &&
          rate.deliveryServiceId === selection.deliveryServiceId &&
          rate.wilayaCode === selection.wilayaCode,
      )?.price ?? 0
    );
  }

  const locations = getStopdeskLocations(
    config,
    selection.deliveryServiceId,
    selection.wilayaCode,
  );
  if (locations.length === 1 && !selection.stopDeskId) {
    return locations[0]?.price ?? 0;
  }
  return (
    locations.find((location) => location.stopdeskId === selection.stopDeskId)
      ?.price ?? 0
  );
}

export function resolveCheckoutLocationLabel(
  config: CheckoutConfig,
  locale: Locale,
  selection: {
    serviceType?: ServiceType;
    deliveryServiceId?: string;
    communeCode?: string;
    wilayaCode?: string;
    stopDeskId?: string;
  },
) {
  if (!selection.serviceType || !selection.deliveryServiceId) return "";

  if (selection.serviceType === "ain_temouchent") {
    return localize(
      locale,
      config.ainTemouchentCommunes.find(
        (commune) =>
          commune.active &&
          commune.deliveryServiceId === selection.deliveryServiceId &&
          commune.communeCode === selection.communeCode,
      )?.communeName ?? createLabel("", ""),
    );
  }

  if (selection.serviceType === "home_delivery") {
    const rate = config.homeDeliveryRates.find(
      (entry) =>
        entry.active &&
        entry.deliveryServiceId === selection.deliveryServiceId &&
        entry.wilayaCode === selection.wilayaCode,
    );
    return rate ? localize(locale, rate.wilayaName) : "";
  }

  const locations = getStopdeskLocations(
    config,
    selection.deliveryServiceId,
    selection.wilayaCode,
  );
  const location =
    locations.find((entry) => entry.stopdeskId === selection.stopDeskId) ??
    (locations.length === 1 ? locations[0] : undefined);

  if (!location) return "";
  return `${localize(locale, location.wilayaName)} \xb7 ${localize(locale, location.stopdeskName)}`;
}

export function calculateCheckoutSummary(
  config: CheckoutConfig,
  lines: CartLine[],
  selection: {
    serviceType?: ServiceType;
    deliveryServiceId?: string;
    communeCode?: string;
    wilayaCode?: string;
    stopDeskId?: string;
  },
  couponCode?: string,
  couponDiscount?: number,
): CheckoutSummary {
  const subtotal = lines.reduce(
    (sum, line) => sum + line.variant.price * line.quantity,
    0,
  );
  const deliveryFee = resolveCheckoutDeliveryFee(config, selection);
  const discount = couponDiscount ?? applyCouponDiscount(subtotal, couponCode);
  return {
    subtotal,
    deliveryFee,
    discount,
    total: subtotal + deliveryFee - discount,
  };
}

export function mapCheckoutCartItems(lines: CartLine[]): CheckoutCartItem[] {
  return lines.map((line) => ({
    id: line.variantId,
    productId: line.productId,
    nameFr: line.product.name_fr,
    image: getProductVariantImageSrc(line.product, line.variant.color_fr),
    color: line.variant.color_fr,
    size: line.variant.size,
    quantity: line.quantity,
    unitPrice: line.variant.price,
  }));
}

export function resolveStopdeskName(
  config: CheckoutConfig,
  locale: Locale,
  stopDeskId?: string,
) {
  const location = config.stopdeskLocations.find(
    (entry) => entry.active && entry.stopdeskId === stopDeskId,
  );
  return location ? localize(locale, location.stopdeskName) : "";
}
