import {
  resetAdminProductsMockState,
  toggleGlobalColor,
} from "@/lib/admin-products";
import {
  resetAdminPromotionsMockState,
  updateTopBarSettings,
} from "@/lib/admin-promotions";
import {
  getSettings,
  getSettingsStats,
  resetAdminSettingsMockState,
  updateSocialMedia,
  updateStoreInfo,
} from "@/lib/admin-settings";

describe("admin settings service", () => {
  beforeEach(async () => {
    resetAdminSettingsMockState();
    resetAdminProductsMockState();
    await resetAdminPromotionsMockState();
  });

  it("returns shared settings payload and stats", async () => {
    const [settings, stats] = await Promise.all([
      getSettings(),
      getSettingsStats(),
    ]);

    expect(settings.storeInfo.addressFr).toContain("Alger");
    expect(settings.socialMedia.instagramUrl).toContain("instagram.com");
    expect(settings.productColors.length).toBeGreaterThan(0);
    expect(stats.hasAddress).toBe(true);
    expect(stats.completedSocialLinks).toBe(3);
    expect(stats.promoBarActive).toBe(true);
  });

  it("updates store info and social media settings", async () => {
    await updateStoreInfo({
      addressFr: "1 rue Didouche Mourad, Oran 31000",
      addressAr: "1 شارع ديدوش مراد، وهران 31000",
      mapEmbedUrl: "https://maps.google.com/?q=oran",
      phone: "0555 11 22 33",
      email: "oran@zakimode.dz",
    });

    await updateSocialMedia({
      facebookHandle: "@zakimode.oran",
      facebookUrl: "https://facebook.com/zakimode.oran",
      instagramHandle: "@zakimode.oran",
      instagramUrl: "https://instagram.com/zakimode.oran",
      tiktokHandle: "@zakimode.oran",
      tiktokUrl: "https://tiktok.com/@zakimode.oran",
    });

    const settings = await getSettings();
    expect(settings.storeInfo.addressFr).toContain("Oran");
    expect(settings.socialMedia.facebookUrl).toContain("zakimode.oran");
  });

  it("reflects shared color changes in settings stats", async () => {
    const before = await getSettingsStats();
    await toggleGlobalColor("berry");
    const after = await getSettingsStats();

    expect(after.activeColorsCount).toBe(before.activeColorsCount - 1);
  });

  it("prevents enabling the promo bar without both localized texts", async () => {
    await expect(
      updateTopBarSettings({
        isVisible: true,
        textFr: "",
        textAr: "",
        linkUrl: "/shop",
      }),
    ).rejects.toThrow("invalid-top-bar");
  });
});
