import { ImageResponse } from "next/og";
import { getFormatter, getTranslations } from "next-intl/server";
import { EventShareImage } from "@/components/ShareImage";
import { getEvent } from "@/lib/events";
import { isPast, today } from "@/lib/filters";
import { formatEventDates } from "@/lib/format";
import { eventShareImageProps, SHARE_IMAGE_SIZE } from "@/lib/share-image";
import { SHARE_FONTS } from "@/lib/share-image-fonts";

/**
 * A race's link preview (the race page's og:image), from the same facts as its page.
 * A plain route rather than an opengraph-image file: those build their metadata
 * outside a request, where the database can't be read. Only published races have an
 * image; anything else answers 404.
 */
export async function GET(_request: Request, { params }: RouteContext<"/concurs/[slug]/imagine.png">) {
  const event = await getEvent((await params).slug);
  if (!event) return new Response(null, { status: 404 });

  const t = await getTranslations("Event");
  const props = eventShareImageProps(event, {
    dates: formatEventDates(await getFormatter(), event),
    past: isPast(event, today()),
    labels: {
      virtual: t("virtual"),
      unknownPlace: t("unknownPlace"),
      virtualTag: t("virtualTag"),
      pastTag: t("pastTag"),
    },
  });
  return new ImageResponse(<EventShareImage {...props} />, {
    ...SHARE_IMAGE_SIZE,
    fonts: SHARE_FONTS,
  });
}
