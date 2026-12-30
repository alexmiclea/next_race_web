import { ImageResponse } from "next/og";
import { getTranslations } from "next-intl/server";
import { SiteShareImage } from "@/components/ShareImage";
import { SHARE_IMAGE_SIZE, shareImageDomain } from "@/lib/share-image";
import { SHARE_FONTS } from "@/lib/share-image-fonts";
import { SLOGAN } from "@/lib/site";

/**
 * Link preview for every page without its own (home, map, about…). Race pages have
 * their own, next to their page.
 */
export async function generateImageMetadata() {
  const t = await getTranslations("Metadata");
  return [{ id: "site", alt: t("title"), size: SHARE_IMAGE_SIZE, contentType: "image/png" }];
}

export default async function Image() {
  const t = await getTranslations("Home");
  return new ImageResponse(
    <SiteShareImage slogan={SLOGAN} tagline={t("tagline")} domain={shareImageDomain()} />,
    { ...SHARE_IMAGE_SIZE, fonts: SHARE_FONTS },
  );
}
