/**
 * Search engine helpers: the sitemap, robots.txt rules and structured data (JSON-LD,
 * schema.org) that lets Google show races in its event results.
 */
import type { MetadataRoute } from "next";
import { eventPlace, eventSports, type Event } from "@/lib/events";
import { isPast } from "@/lib/filters";
import { eventPath } from "@/lib/paths";
import { SITE_NAME, SITE_URL } from "@/lib/site";

/** Full address of a page on the live site, e.g. "https://www.racely.ro/harta". */
export function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).toString();
}

/** Public pages worth indexing, besides the race pages. Not /favorite: it differs per visitor. */
export const INDEXED_PAGES = ["/", "/harta", "/despre", "/cookies"];

/** Never crawled: the admin and the login callback. */
export const PRIVATE_PATHS = ["/admin", "/auth"];

/** The sitemap: the main pages, then every published race, past ones included (their pages stay up). */
export function sitemapEntries(eventSlugs: string[]): MetadataRoute.Sitemap {
  return [
    ...INDEXED_PAGES.map((path) => ({ url: absoluteUrl(path) })),
    ...eventSlugs.map((slug) => ({ url: absoluteUrl(eventPath({ slug })) })),
  ];
}

export function robotsRules(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}

/** Name and address of the site, so Google shows "Racely" in results instead of the domain. */
export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    alternateName: "racely.ro",
    url: absoluteUrl("/"),
  };
}

/**
 * UTC offset of Romanian time on a given day, "+02:00" (winter) or "+03:00" (summer).
 * Measured at noon UTC, so it is only off for times during the night the clocks change.
 */
export function bucharestOffset(date: string): string {
  const name = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Bucharest",
    timeZoneName: "longOffset",
  })
    .formatToParts(new Date(`${date}T12:00:00Z`))
    .find((part) => part.type === "timeZoneName")?.value;
  return name?.replace("GMT", "") || "+00:00";
}

/** "2027-05-09" when the start time is unknown, otherwise "2027-05-09T09:00:00+03:00". */
export function startDateTime(date: string, time: string | null): string {
  if (!time) return date;
  return `${date}T${time.slice(0, 5)}:00${bucharestOffset(date)}`;
}

/**
 * A race as a schema.org SportsEvent (see Google's "Event" structured data). Only facts
 * shown on the page itself; nothing about where the data came from.
 */
export function eventJsonLd(event: Event, todayDate: string) {
  const pageUrl = absoluteUrl(eventPath(event));
  const county = event.counties?.name;
  const location = event.is_virtual
    ? { "@type": "VirtualLocation", url: event.registration_url ?? event.website_url ?? pageUrl }
    : {
        "@type": "Place",
        name: eventPlace(event) ?? undefined,
        address: {
          "@type": "PostalAddress",
          addressLocality: event.city ?? undefined,
          addressRegion: county ?? undefined,
          addressCountry: "RO",
        },
        geo:
          event.latitude !== null && event.longitude !== null
            ? { "@type": "GeoCoordinates", latitude: event.latitude, longitude: event.longitude }
            : undefined,
      };
  // Registration is closed once a race is over, so no offer then (as on the page).
  const registrationUrl = isPast(event, todayDate) ? null : event.registration_url;

  return {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    name: event.name,
    url: pageUrl,
    description: event.description ?? undefined,
    startDate: startDateTime(event.start_date, event.start_time),
    endDate: event.end_date,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: event.is_virtual
      ? "https://schema.org/OnlineEventAttendanceMode"
      : "https://schema.org/OfflineEventAttendanceMode",
    location,
    sport: eventSports(event),
    organizer: event.organizer
      ? { "@type": "Organization", name: event.organizer, url: event.website_url ?? undefined }
      : undefined,
    offers: registrationUrl ? { "@type": "Offer", url: registrationUrl } : undefined,
  };
}

/**
 * JSON for a <script type="application/ld+json"> tag. "<" is escaped so text from the
 * database (names, descriptions) can never close the tag and inject HTML.
 */
export function jsonLdHtml(data: object): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
