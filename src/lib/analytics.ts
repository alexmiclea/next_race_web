/**
 * Visitor statistics with Umami Cloud: no cookies, no profiles, so no consent banner
 * (see CLAUDE.md, analytics). Anything here must stay described on the /cookies page.
 */
import { SITE_URL } from "./site";

export type AnalyticsConfig = {
  /** The tracker script, from Umami → Websites → Edit → Tracking code. */
  scriptUrl: string;
  /** The site's id in Umami, from the same tracking code. Not a secret. */
  websiteId: string;
  /** Hostnames the tracker runs on: localhost and preview deployments send nothing. */
  domains: string;
};

/**
 * The tracker's settings from the environment (`UMAMI_SCRIPT_URL`, `UMAMI_WEBSITE_ID`),
 * or null when either is missing or the script isn't an https address: then the site
 * loads no tracker at all.
 */
export function analyticsConfig(
  env: Record<string, string | undefined> = process.env,
): AnalyticsConfig | null {
  const scriptUrl = env.UMAMI_SCRIPT_URL?.trim();
  const websiteId = env.UMAMI_WEBSITE_ID?.trim();
  if (!scriptUrl || !websiteId || !isHttpsUrl(scriptUrl)) return null;
  return { scriptUrl, websiteId, domains: new URL(SITE_URL).hostname };
}

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

/** Names of the click events shown in Umami (max 50 characters each). */
export const CLICK_EVENTS = {
  /** The race page's registration button. */
  registration: "registration-click",
  /** A link to the organizer's website from a race page. */
  website: "website-click",
} as const;

export type ClickEvent = (typeof CLICK_EVENTS)[keyof typeof CLICK_EVENTS];

/**
 * Attributes that make Umami count clicks on a link, with the race's slug so the stats
 * show which races visitors sign up for. Harmless when no tracker is loaded.
 */
export function clickEventAttributes(event: ClickEvent, raceSlug: string) {
  return { "data-umami-event": event, "data-umami-event-race": raceSlug };
}
