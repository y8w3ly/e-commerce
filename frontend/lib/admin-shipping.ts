import {
  ApiError,
  api_delete,
  api_get,
  api_patch,
  api_post,
} from "@/lib/api-client";
import type { CheckoutConfig, LocalizedLabel } from "@/lib/types";

export type AdminDeliveryService = {
  id: string;
  name: LocalizedLabel;
  supportedTypes: CheckoutConfig["deliveryServices"][number]["supportedTypes"];
  active: boolean;
};

export type AdminDeliveryServiceInput = Omit<AdminDeliveryService, "id">;

export type AdminWilaya = {
  id: string;
  code: string;
  name: LocalizedLabel;
  active: boolean;
  isOfficial: boolean;
};

export type AdminWilayaInput = Omit<AdminWilaya, "id" | "isOfficial">;

export type AdminAinTemouchentPlace = {
  id: string;
  communeCode: string;
  communeName: LocalizedLabel;
  deliveryServiceId: string;
  price: number;
  active: boolean;
};

export type AdminAinTemouchentPlaceInput = Omit<
  AdminAinTemouchentPlace,
  "id" | "communeCode"
>;

export type AdminStopdeskLocation = {
  id: string;
  wilayaCode: string;
  wilayaName: LocalizedLabel;
  deliveryServiceId: string;
  stopdeskId: string;
  stopdeskName: LocalizedLabel;
  price: number;
  active: boolean;
};

export type AdminStopdeskLocationInput = Omit<
  AdminStopdeskLocation,
  "id" | "stopdeskId" | "wilayaName"
>;

export type AdminHomeDeliveryRate = {
  id: string;
  wilayaCode: string;
  wilayaName: LocalizedLabel;
  deliveryServiceId: string;
  price: number;
  active: boolean;
};

export type AdminShippingSnapshot = {
  version: number;
  loaded: boolean;
  error: string | null;
  services: AdminDeliveryService[];
  wilayas: AdminWilaya[];
  ainTemouchentCommunes: AdminAinTemouchentPlace[];
  stopdeskLocations: AdminStopdeskLocation[];
  homeDeliveryRates: AdminHomeDeliveryRate[];
};

type ShippingPayload = {
  wilayas: Array<{
    id: number | string;
    code: string;
    name_fr: string;
    name_ar: string;
    active: boolean;
    is_official: boolean;
  }>;
  delivery_services: Array<{
    id: number | string;
    slug: string;
    name_fr: string;
    name_ar: string;
    supported_types: string[];
    active: boolean;
  }>;
  ain_temouchent_communes: Array<{
    id: number | string;
    commune_code: string;
    commune_name_fr: string;
    commune_name_ar: string;
    delivery_service_id: number | string;
    price: number;
    active: boolean;
  }>;
  stopdesk_locations: Array<{
    id: number | string;
    wilaya_code: string;
    wilaya_name_fr: string;
    wilaya_name_ar: string;
    delivery_service_id: number | string;
    stopdesk_id: string;
    stopdesk_name_fr: string;
    stopdesk_name_ar: string;
    price: number;
    active: boolean;
  }>;
  home_delivery_rates: Array<{
    id: number | string;
    wilaya_code: string;
    wilaya_name_fr: string;
    wilaya_name_ar: string;
    delivery_service_id: number | string;
    price: number;
    active: boolean;
  }>;
};

let snapshotCache: AdminShippingSnapshot = {
  version: 0,
  loaded: false,
  error: null,
  services: [],
  wilayas: [],
  ainTemouchentCommunes: [],
  stopdeskLocations: [],
  homeDeliveryRates: [],
};

const listeners = new Set<() => void>();
let initialized = false;
let loading = false;

function emit() {
  listeners.forEach((listener) => listener());
}

function createLabel(fr: string, ar: string): LocalizedLabel {
  return {
    fr: fr || ar,
    ar: ar || fr,
  };
}

function getErrorMessage(error: unknown, fallback = "Erreur de livraison.") {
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

function applyPayload(data: ShippingPayload) {
  snapshotCache = {
    version: snapshotCache.version + 1,
    loaded: true,
    error: null,
    wilayas: data.wilayas.map((wilaya) => ({
      id: String(wilaya.id),
      code: wilaya.code,
      name: createLabel(wilaya.name_fr, wilaya.name_ar),
      active: wilaya.active,
      isOfficial: wilaya.is_official,
    })),
    services: data.delivery_services.map((service) => ({
      id: String(service.id),
      name: createLabel(service.name_fr, service.name_ar),
      supportedTypes:
        service.supported_types as AdminDeliveryService["supportedTypes"],
      active: service.active,
    })),
    ainTemouchentCommunes: data.ain_temouchent_communes.map((commune) => ({
      id: String(commune.id),
      communeCode: commune.commune_code,
      communeName: createLabel(commune.commune_name_fr, commune.commune_name_ar),
      deliveryServiceId: String(commune.delivery_service_id),
      price: commune.price,
      active: commune.active,
    })),
    stopdeskLocations: data.stopdesk_locations.map((location) => ({
      id: String(location.id),
      wilayaCode: location.wilaya_code,
      wilayaName: createLabel(location.wilaya_name_fr, location.wilaya_name_ar),
      deliveryServiceId: String(location.delivery_service_id),
      stopdeskId: location.stopdesk_id,
      stopdeskName: createLabel(
        location.stopdesk_name_fr,
        location.stopdesk_name_ar,
      ),
      price: location.price,
      active: location.active,
    })),
    homeDeliveryRates: data.home_delivery_rates.map((rate) => ({
      id: String(rate.id),
      wilayaCode: rate.wilaya_code,
      wilayaName: createLabel(rate.wilaya_name_fr, rate.wilaya_name_ar),
      deliveryServiceId: String(rate.delivery_service_id),
      price: rate.price,
      active: rate.active,
    })),
  };
}

async function fetchShippingState() {
  const data = await api_get<ShippingPayload>("/admin/shipping/");
  applyPayload(data);
  emit();
}

async function initialize() {
  if (initialized || loading) return;
  initialized = true;
  loading = true;
  try {
    await fetchShippingState();
  } catch (error) {
    snapshotCache = {
      ...snapshotCache,
      version: snapshotCache.version + 1,
      loaded: true,
      error: getErrorMessage(error, "Impossible de charger la livraison."),
    };
    emit();
  } finally {
    loading = false;
  }
}

export async function refreshAdminShipping() {
  loading = true;
  try {
    await fetchShippingState();
  } catch (error) {
    snapshotCache = {
      ...snapshotCache,
      version: snapshotCache.version + 1,
      error: getErrorMessage(error, "Impossible de synchroniser la livraison."),
    };
    emit();
    throw error;
  } finally {
    loading = false;
  }
}

export function subscribeAdminShipping(listener: () => void) {
  listeners.add(listener);
  if (!initialized) {
    initialize();
  }
  return () => listeners.delete(listener);
}

export function getAdminShippingSnapshot() {
  if (!initialized) {
    initialize();
  }
  return snapshotCache;
}

export function buildAdminCheckoutConfig(): CheckoutConfig {
  return {
    deliveryServices: snapshotCache.services.map((service) => ({
      id: service.id,
      name: { ...service.name },
      supportedTypes: [...service.supportedTypes],
      active: service.active,
    })),
    ainTemouchentCommunes: snapshotCache.ainTemouchentCommunes.map((commune) => ({
      communeCode: commune.communeCode,
      communeName: { ...commune.communeName },
      deliveryServiceId: commune.deliveryServiceId,
      price: commune.price,
      active: commune.active,
    })),
    stopdeskLocations: snapshotCache.stopdeskLocations.map((location) => ({
      wilayaCode: location.wilayaCode,
      wilayaName: { ...location.wilayaName },
      deliveryServiceId: location.deliveryServiceId,
      stopdeskId: location.stopdeskId,
      stopdeskName: { ...location.stopdeskName },
      price: location.price,
      active: location.active,
    })),
    homeDeliveryRates: snapshotCache.homeDeliveryRates.map((rate) => ({
      wilayaCode: rate.wilayaCode,
      wilayaName: { ...rate.wilayaName },
      deliveryServiceId: rate.deliveryServiceId,
      price: rate.price,
      active: rate.active,
    })),
  };
}

export async function createDeliveryService(input: AdminDeliveryServiceInput) {
  await api_post("/admin/shipping/services/", {
    name_fr: input.name.fr.trim(),
    name_ar: input.name.ar.trim(),
    supported_types: input.supportedTypes,
    active: input.active,
  });
  await refreshAdminShipping();
}

export async function updateDeliveryService(
  id: string,
  input: Partial<AdminDeliveryServiceInput>,
) {
  await api_patch(`/admin/shipping/services/${id}/`, {
    ...(input.name
      ? {
          name_fr: input.name.fr.trim(),
          name_ar: input.name.ar.trim(),
        }
      : {}),
    ...(input.supportedTypes
      ? { supported_types: input.supportedTypes }
      : {}),
    ...(input.active !== undefined ? { active: input.active } : {}),
  });
  await refreshAdminShipping();
}

export async function deleteDeliveryService(id: string) {
  await api_delete(`/admin/shipping/services/${id}/`);
  await refreshAdminShipping();
}

export async function toggleDeliveryService(id: string) {
  const current = snapshotCache.services.find((service) => service.id === id);
  if (!current) {
    throw new Error("service-not-found");
  }
  await updateDeliveryService(id, { active: !current.active });
}

export async function createCustomWilaya(input: AdminWilayaInput) {
  await api_post("/admin/shipping/wilayas/", {
    code: input.code.trim(),
    name_fr: input.name.fr.trim(),
    name_ar: input.name.ar.trim(),
    active: input.active,
  });
  await refreshAdminShipping();
}

export async function updateCustomWilaya(
  id: string,
  input: Partial<AdminWilayaInput>,
) {
  await api_patch(`/admin/shipping/wilayas/${id}/`, {
    ...(input.code ? { code: input.code.trim() } : {}),
    ...(input.name
      ? {
          name_fr: input.name.fr.trim(),
          name_ar: input.name.ar.trim(),
        }
      : {}),
    ...(input.active !== undefined ? { active: input.active } : {}),
  });
  await refreshAdminShipping();
}

export async function deleteCustomWilaya(id: string) {
  await api_delete(`/admin/shipping/wilayas/${id}/`);
  await refreshAdminShipping();
}

export async function createAinTemouchentPlace(
  input: AdminAinTemouchentPlaceInput,
) {
  await api_post("/admin/shipping/ain-temouchent-communes/", {
    delivery_service_id: input.deliveryServiceId,
    commune_name_fr: input.communeName.fr.trim(),
    commune_name_ar: input.communeName.ar.trim(),
    price: input.price,
    active: input.active,
  });
  await refreshAdminShipping();
}

export async function updateAinTemouchentPlace(
  id: string,
  input: Partial<AdminAinTemouchentPlaceInput>,
) {
  await api_patch(`/admin/shipping/ain-temouchent-communes/${id}/`, {
    ...(input.deliveryServiceId
      ? { delivery_service_id: input.deliveryServiceId }
      : {}),
    ...(input.communeName
      ? {
          commune_name_fr: input.communeName.fr.trim(),
          commune_name_ar: input.communeName.ar.trim(),
        }
      : {}),
    ...(input.price !== undefined ? { price: input.price } : {}),
    ...(input.active !== undefined ? { active: input.active } : {}),
  });
  await refreshAdminShipping();
}

export async function deleteAinTemouchentPlace(id: string) {
  await api_delete(`/admin/shipping/ain-temouchent-communes/${id}/`);
  await refreshAdminShipping();
}

export async function createStopdeskLocation(input: AdminStopdeskLocationInput) {
  await api_post("/admin/shipping/stopdesks/", {
    wilaya_code: input.wilayaCode,
    delivery_service_id: input.deliveryServiceId,
    stopdesk_name_fr: input.stopdeskName.fr.trim(),
    stopdesk_name_ar: input.stopdeskName.ar.trim(),
    price: input.price,
    active: input.active,
  });
  await refreshAdminShipping();
}

export async function updateStopdeskLocation(
  id: string,
  input: Partial<AdminStopdeskLocationInput>,
) {
  await api_patch(`/admin/shipping/stopdesks/${id}/`, {
    ...(input.wilayaCode ? { wilaya_code: input.wilayaCode } : {}),
    ...(input.deliveryServiceId
      ? { delivery_service_id: input.deliveryServiceId }
      : {}),
    ...(input.stopdeskName
      ? {
          stopdesk_name_fr: input.stopdeskName.fr.trim(),
          stopdesk_name_ar: input.stopdeskName.ar.trim(),
        }
      : {}),
    ...(input.price !== undefined ? { price: input.price } : {}),
    ...(input.active !== undefined ? { active: input.active } : {}),
  });
  await refreshAdminShipping();
}

export async function deleteStopdeskLocation(id: string) {
  await api_delete(`/admin/shipping/stopdesks/${id}/`);
  await refreshAdminShipping();
}

export async function upsertHomeDeliveryRate(input: {
  wilayaCode: string;
  deliveryServiceId: string;
  price: number;
  active: boolean;
}) {
  await api_post("/admin/shipping/home-delivery-rates/upsert/", {
    wilaya_code: input.wilayaCode,
    delivery_service_id: input.deliveryServiceId,
    price: input.price,
    active: input.active,
  });
  await refreshAdminShipping();
}

export function getAdminShippingErrorMessage(
  error: unknown,
  fallback?: string,
) {
  return getErrorMessage(error, fallback);
}
