/**
 * Share images (Open Graph): the picture a link shows when it is pasted into WhatsApp,
 * Facebook, Messenger and similar apps. Drawn by next/og (Satori), which can't read the
 * site's CSS, so the colours it needs are repeated here.
 */
import type { Metadata } from "next";
import { eventPlace, type Event } from "@/lib/events";
import { eventShareImagePath } from "@/lib/paths";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { eventSportList, sportStyle, type SportStyle } from "@/lib/sports";

/** The site's font (Geist), loaded from assets/fonts by share-image-fonts.ts. */
export const SHARE_FONT_FAMILY = "Geist";

/** The size Facebook and most apps expect for a large link preview. */
export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 };

/**
 * Open Graph fields of every page, set in the root layout. Each page's title and
 * description fill in og:title / og:description. Metadata merges shallowly, so a page
 * that sets openGraph itself must start from these.
 */
export const BASE_OPEN_GRAPH = { siteName: SITE_NAME, locale: "ro_RO", type: "website" } as const;

/**
 * A race page's Open Graph fields: its own image (route `imagine.png`) instead of the
 * site's. `alt` describes the image for screen readers in apps that show it.
 */
export function eventOpenGraph(event: { slug: string }, alt: string): Metadata["openGraph"] {
  return {
    ...BASE_OPEN_GRAPH,
    images: [{ url: eventShareImagePath(event), ...SHARE_IMAGE_SIZE, alt, type: "image/png" }],
  };
}

/** What a race's image shows. */
export type EventShareImageProps = {
  name: string;
  /** Formatted dates, e.g. "24 aprilie 2027". */
  dates: string;
  /** City and county, or the "anywhere" label for virtual races. */
  place: string;
  /** The event's sports, main sport first (eventSportList). */
  sports: { slug: string; name: string }[];
  /** Race labels in race order ("5 km", "Semimaraton"…). */
  raceLabels: string[];
  /** Label of the "Virtual" tag, when the race is virtual. */
  virtualTag?: string;
  /** Label of the "A avut loc" tag, when the race is over. */
  pastTag?: string;
  /** "racely.ro". */
  domain: string;
};

/** The translated labels a race's image needs (the Event messages). */
export type EventShareLabels = {
  virtual: string;
  unknownPlace: string;
  virtualTag: string;
  pastTag: string;
};

/** A race's image content, from the same facts as its page. */
export function eventShareImageProps(
  event: Event,
  { dates, past, labels }: { dates: string; past: boolean; labels: EventShareLabels },
): EventShareImageProps {
  return {
    name: event.name,
    dates,
    place: event.is_virtual ? labels.virtual : (eventPlace(event) ?? labels.unknownPlace),
    sports: eventSportList(event.races),
    raceLabels: event.races.map((race) => race.label),
    virtualTag: event.is_virtual ? labels.virtualTag : undefined,
    pastTag: past ? labels.pastTag : undefined,
    domain: shareImageDomain(),
  };
}

/**
 * The image is always dark: ink background, volt logo. Text colours are the dark
 * theme's (globals.css), which stay readable on ink.
 */
export const SHARE_COLORS = {
  ink: "#14171c",
  volt: "#c6f432",
  text: "#ffffff",
  muted: "#9ba3ae",
  border: "#2a303a",
};

type TagColors = { main: string; soft: string; ink: string };

/**
 * Each sport's colours in the dark theme: main colour, soft tint and text on the tint.
 * Must match the `:root[data-theme="dark"]` block of globals.css (a test checks it).
 */
export const SPORT_SHARE_COLORS: Record<SportStyle, TagColors> = {
  running: { main: "#ff7466", soft: "#2e1513", ink: "#ffaaa2" },
  swimming: { main: "#38bdf8", soft: "#0c2a3d", ink: "#7dd3fc" },
  cycling: { main: "#4ade80", soft: "#0f2a1a", ink: "#86efac" },
  triathlon: { main: "#c084fc", soft: "#2a1640", ink: "#d8b4fe" },
  other: { main: "#94a3b8", soft: "#1e2530", ink: "#cbd5e1" },
};

/** The grey "A avut loc" tag, dark theme (the --past tokens). */
export const PAST_SHARE_COLORS: TagColors = { main: "#94a3b8", soft: "#1e2530", ink: "#cbd5e1" };

/** The "Virtual" tag, dark theme (--accent-soft and --accent). */
export const VIRTUAL_SHARE_COLORS = { soft: "#1f2610", ink: "#c6f432" };

export function sportShareColors(slug: string): TagColors {
  return SPORT_SHARE_COLORS[sportStyle(slug)];
}

/**
 * Text as drawn in a share image. Satori measures some words of Geist too wide
 * ("Team", "septembrie", "next"…), leaving uneven gaps after them. Text without break
 * opportunities is measured correctly, so each space becomes a no-break space (the
 * visible gap, as wide as a space in Geist) followed by a zero-width space (where a
 * line may still wrap). Letter spacing applies to both, so negative tracking counts
 * twice in each gap: keep it about half the site's.
 */
export function shareText(text: string): string {
  return text.replace(/ +/g, "\u00a0\u200b");
}

/** The domain without "www.", shown in the corner of the image: "racely.ro". */
export function shareImageDomain(): string {
  return new URL(SITE_URL).hostname.replace(/^www\./, "");
}

/**
 * Font size of the race name. Short names are drawn larger; long ones get smaller so
 * they fit in three lines (longer still are cut with "…").
 */
export function titleFontSize(name: string): number {
  if (name.length <= 20) return 88;
  if (name.length <= 40) return 72;
  return 60;
}

/**
 * Size of the distance row's budget, in characters. Each pill costs its label plus
 * PILL_COST for its padding and the gap. 70 is about one row of 28 px text in the
 * 1040 px the image leaves for it.
 */
const ROW_BUDGET = 70;
const PILL_COST = 4;
/** Room kept for the "+3" pill when some distances don't fit. */
const MORE_COST = 2 + PILL_COST;

/**
 * Which distance labels fit in the image's single row, in race order, and how many
 * are left out (shown as "+N"). Unknown distances ("?") and repeats are dropped.
 */
export function shareRaceLabels(labels: string[]): { shown: string[]; hidden: number } {
  const unique = [...new Set(labels.filter((label) => label !== "?"))];
  const cost = (label: string) => label.length + PILL_COST;
  const total = unique.reduce((sum, label) => sum + cost(label), 0);
  if (total <= ROW_BUDGET) return { shown: unique, hidden: 0 };

  const shown: string[] = [];
  let used = MORE_COST;
  for (const label of unique) {
    // The first label is always shown, even one too long for the row.
    if (shown.length > 0 && used + cost(label) > ROW_BUDGET) break;
    shown.push(label);
    used += cost(label);
  }
  return { shown, hidden: unique.length - shown.length };
}
