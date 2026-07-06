import type {
  StorefrontContactContent,
  StorefrontFooterContent,
  StorefrontPromotion,
} from "@/lib/types";

export const homePageFeaturedProductConfig = [] as const;

export const storefrontContactContent: StorefrontContactContent = {
  address: { fr: "", ar: "" },
  phone: "",
  mapEmbedUrl: "",
  socialLinks: [],
};

export const storefrontFooterContent: StorefrontFooterContent = {
  agencyName: "",
  socialLinks: [],
};

export const storefrontPromotion: StorefrontPromotion | null = null;
