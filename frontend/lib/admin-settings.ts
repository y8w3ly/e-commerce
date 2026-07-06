import { api_get, api_put } from "@/lib/api-client";
import type { GlobalColor } from "@/lib/admin-products";

export type StoreInfoSettings = {
  addressFr: string;
  addressAr: string;
  mapEmbedUrl?: string;
  phone?: string;
  email?: string;
};

export type SocialMediaSettings = {
  facebookHandle: string;
  facebookUrl: string;
  instagramHandle: string;
  instagramUrl: string;
  tiktokHandle: string;
  tiktokUrl: string;
};

export type TopBarSettings = {
  isVisible: boolean;
  textFr: string;
  textAr: string;
  linkUrl: string;
  linkTextFr: string;
  linkTextAr: string;
};

export type SettingsResponse = {
  storeInfo: StoreInfoSettings;
  socialMedia: SocialMediaSettings;
  productColors: GlobalColor[];
  topBar: TopBarSettings;
};

export type SettingsStats = {
  hasAddress: boolean;
  completedSocialLinks: number;
  activeColorsCount: number;
  promoBarActive: boolean;
};

export type AdminSettingsSnapshot = {
  version: number;
  storeInfo: StoreInfoSettings;
  socialMedia: SocialMediaSettings;
};

const emptyStoreInfo: StoreInfoSettings = {
  addressFr: "",
  addressAr: "",
};

const emptySocialMedia: SocialMediaSettings = {
  facebookHandle: "",
  facebookUrl: "",
  instagramHandle: "",
  instagramUrl: "",
  tiktokHandle: "",
  tiktokUrl: "",
};

let snapshotCache: AdminSettingsSnapshot = {
  version: 0,
  storeInfo: { ...emptyStoreInfo },
  socialMedia: { ...emptySocialMedia },
};

const listeners = new Set<() => void>();
let initialized = false;

function emit() {
  listeners.forEach((l) => l());
}

async function initialize() {
  if (initialized) return;
  initialized = true;
  try {
    const data = await api_get<{
      address_fr: string;
      address_ar: string;
      map_embed_url?: string;
      phone?: string;
      email?: string;
      facebook_handle: string;
      facebook_url: string;
      instagram_handle: string;
      instagram_url: string;
      tiktok_handle: string;
      tiktok_url: string;
    }>("/admin/settings/");
    snapshotCache = {
      version: 1,
      storeInfo: {
        addressFr: data.address_fr,
        addressAr: data.address_ar,
        mapEmbedUrl: data.map_embed_url || undefined,
        phone: data.phone || undefined,
        email: data.email || undefined,
      },
      socialMedia: {
        facebookHandle: data.facebook_handle,
        facebookUrl: data.facebook_url,
        instagramHandle: data.instagram_handle,
        instagramUrl: data.instagram_url,
        tiktokHandle: data.tiktok_handle,
        tiktokUrl: data.tiktok_url,
      },
    };
    emit();
  } catch {
    // leave empty on error
  }
}

export function subscribeAdminSettings(listener: () => void) {
  listeners.add(listener);
  if (!initialized) initialize();
  return () => listeners.delete(listener);
}

export function getAdminSettingsSnapshot() {
  if (!initialized) initialize();
  return snapshotCache;
}

function isValidHttpUrl(value: string) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function isValidSocialUrl(value: string) {
  return value.trim() === "" || isValidHttpUrl(value.trim());
}

export function hasConfiguredAddress(storeInfo: StoreInfoSettings) {
  return Boolean(storeInfo.addressFr.trim() && storeInfo.addressAr.trim());
}

export function getSettingsStatsFromSources(
  storeInfo: StoreInfoSettings,
  socialMedia: SocialMediaSettings,
  productColors: GlobalColor[],
  topBar: TopBarSettings,
): SettingsStats {
  const socialUrls = [
    socialMedia.facebookUrl,
    socialMedia.instagramUrl,
    socialMedia.tiktokUrl,
  ];
  return {
    hasAddress: hasConfiguredAddress(storeInfo),
    completedSocialLinks: socialUrls.filter(
      (link) => Boolean(link.trim()) && isValidSocialUrl(link),
    ).length,
    activeColorsCount: productColors.filter((c) => c.isActive).length,
    promoBarActive: topBar.isVisible,
  };
}

export async function getSettings(): Promise<SettingsResponse> {
  const data = await api_get<{
    address_fr: string;
    address_ar: string;
    map_embed_url?: string;
    phone?: string;
    email?: string;
    facebook_handle: string;
    facebook_url: string;
    instagram_handle: string;
    instagram_url: string;
    tiktok_handle: string;
    tiktok_url: string;
    productColors: Array<{
      id: number;
      slug: string;
      name_fr: string;
      name_ar: string;
      hex: string;
      active: boolean;
      sort_order: number;
    }>;
    topBar: {
      isVisible: boolean;
      textFr: string;
      textAr: string;
      linkUrl: string;
      linkTextFr: string;
      linkTextAr: string;
    };
  }>("/admin/settings/");

  return {
    storeInfo: {
      addressFr: data.address_fr,
      addressAr: data.address_ar,
      mapEmbedUrl: data.map_embed_url || undefined,
      phone: data.phone || undefined,
      email: data.email || undefined,
    },
    socialMedia: {
      facebookHandle: data.facebook_handle,
      facebookUrl: data.facebook_url,
      instagramHandle: data.instagram_handle,
      instagramUrl: data.instagram_url,
      tiktokHandle: data.tiktok_handle,
      tiktokUrl: data.tiktok_url,
    },
    productColors: data.productColors.map((c) => ({
      id: String(c.id),
      nameFr: c.name_fr,
      nameAr: c.name_ar,
      hex: c.hex,
      isActive: c.active,
    })),
    topBar: data.topBar,
  };
}

export async function getSettingsStats(): Promise<SettingsStats> {
  const settings = await getSettings();
  return getSettingsStatsFromSources(
    settings.storeInfo,
    settings.socialMedia,
    settings.productColors,
    settings.topBar,
  );
}

export async function updateStoreInfo(
  input: StoreInfoSettings,
): Promise<StoreInfoSettings> {
  await api_put("/admin/settings/store-info/", {
    address_fr: input.addressFr,
    address_ar: input.addressAr,
    map_embed_url: input.mapEmbedUrl ?? "",
    phone: input.phone ?? "",
    email: input.email ?? "",
  });
  snapshotCache = {
    ...snapshotCache,
    version: snapshotCache.version + 1,
    storeInfo: { ...input },
  };
  emit();
  return { ...input };
}

export async function updateSocialMedia(
  input: SocialMediaSettings,
): Promise<SocialMediaSettings> {
  await api_put("/admin/settings/social-media/", {
    facebook_handle: input.facebookHandle,
    facebook_url: input.facebookUrl,
    instagram_handle: input.instagramHandle,
    instagram_url: input.instagramUrl,
    tiktok_handle: input.tiktokHandle,
    tiktok_url: input.tiktokUrl,
  });
  snapshotCache = {
    ...snapshotCache,
    version: snapshotCache.version + 1,
    socialMedia: { ...input },
  };
  emit();
  return { ...input };
}

export function resetAdminSettingsMockState() {
  initialized = false;
  snapshotCache = {
    version: 0,
    storeInfo: { ...emptyStoreInfo },
    socialMedia: { ...emptySocialMedia },
  };
  emit();
}
