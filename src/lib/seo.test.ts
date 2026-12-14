import { describe, expect, it } from "vitest";
import type { Event } from "./events";
import {
  absoluteUrl,
  bucharestOffset,
  eventJsonLd,
  jsonLdHtml,
  robotsRules,
  sitemapEntries,
  startDateTime,
  websiteJsonLd,
} from "./seo";

const EVENT: Event = {
  id: "0f1e2d3c-4b5a-6978-8a9b-0c1d2e3f4a5b",
  slug: "maratonul-brasovului-2027",
  name: "Maratonul Brașovului",
  organizer: "Clubul Sportiv Brașov",
  start_date: "2027-05-09",
  end_date: "2027-05-09",
  start_time: "09:00:00",
  city: "Brașov",
  county_code: "BV",
  is_virtual: false,
  latitude: 45.65,
  longitude: 25.6,
  website_url: "https://example.ro",
  registration_url: "https://example.ro/inscriere",
  description: "Traseu de șosea prin centrul vechi.",
  counties: { name: "Brașov" },
  races: [
    { id: "r1", label: "42 km", distance_km: 42.2, sort_order: 1, sport_slug: "alergare", sports: { name_ro: "Alergare" } },
    { id: "r2", label: "10 km", distance_km: 10, sort_order: 2, sport_slug: "alergare", sports: { name_ro: "Alergare" } },
  ],
};

describe("absoluteUrl", () => {
  it("uses the main address", () => {
    expect(absoluteUrl("/harta")).toBe("https://www.racely.ro/harta");
    expect(absoluteUrl("/")).toBe("https://www.racely.ro/");
  });
});

describe("sitemapEntries", () => {
  it("lists the main pages and every race page", () => {
    const urls = sitemapEntries(["maratonul-brasovului-2027"]).map((entry) => entry.url);
    expect(urls).toEqual([
      "https://www.racely.ro/",
      "https://www.racely.ro/harta",
      "https://www.racely.ro/despre",
      "https://www.racely.ro/cookies",
      "https://www.racely.ro/concurs/maratonul-brasovului-2027",
    ]);
  });

  it("leaves out each visitor's own favourites page", () => {
    const urls = sitemapEntries([]).map((entry) => entry.url);
    expect(urls).not.toContain("https://www.racely.ro/favorite");
  });
});

describe("robotsRules", () => {
  it("keeps crawlers out of the admin and points them to the sitemap", () => {
    expect(robotsRules()).toEqual({
      rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/auth"] },
      sitemap: "https://www.racely.ro/sitemap.xml",
    });
  });
});

describe("websiteJsonLd", () => {
  it("names the site", () => {
    expect(websiteJsonLd()).toMatchObject({ "@type": "WebSite", name: "Racely", url: "https://www.racely.ro/" });
  });
});

describe("startDateTime", () => {
  it("is just the date when the start time is unknown", () => {
    expect(startDateTime("2027-05-09", null)).toBe("2027-05-09");
  });

  it("adds Romanian summer or winter time", () => {
    expect(startDateTime("2027-05-09", "09:00:00")).toBe("2027-05-09T09:00:00+03:00");
    expect(startDateTime("2027-01-17", "10:30:00")).toBe("2027-01-17T10:30:00+02:00");
  });

  it("switches offset with the clocks", () => {
    // Romania moves to summer time on the last Sunday of March (28 March 2027).
    expect(bucharestOffset("2027-03-27")).toBe("+02:00");
    expect(bucharestOffset("2027-03-29")).toBe("+03:00");
  });
});

describe("eventJsonLd", () => {
  const today = "2027-01-01";

  it("describes a race as a sports event at a place in Romania", () => {
    expect(eventJsonLd(EVENT, today)).toMatchObject({
      "@context": "https://schema.org",
      "@type": "SportsEvent",
      name: "Maratonul Brașovului",
      url: "https://www.racely.ro/concurs/maratonul-brasovului-2027",
      description: "Traseu de șosea prin centrul vechi.",
      startDate: "2027-05-09T09:00:00+03:00",
      endDate: "2027-05-09",
      eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      location: {
        "@type": "Place",
        name: "Brașov",
        address: { addressLocality: "Brașov", addressRegion: "Brașov", addressCountry: "RO" },
        geo: { latitude: 45.65, longitude: 25.6 },
      },
      sport: ["Alergare"],
      organizer: { "@type": "Organization", name: "Clubul Sportiv Brașov", url: "https://example.ro" },
      offers: { "@type": "Offer", url: "https://example.ro/inscriere" },
    });
  });

  it("offers no registration once the race is over", () => {
    expect(eventJsonLd(EVENT, "2027-06-01").offers).toBeUndefined();
  });

  it("gives virtual races an online location", () => {
    const data = eventJsonLd({ ...EVENT, is_virtual: true, city: null, counties: null }, today);
    expect(data.eventAttendanceMode).toBe("https://schema.org/OnlineEventAttendanceMode");
    expect(data.location).toEqual({ "@type": "VirtualLocation", url: "https://example.ro/inscriere" });
  });

  it("leaves out what isn't known", () => {
    const data = eventJsonLd(
      { ...EVENT, organizer: null, description: null, latitude: null, longitude: null },
      today,
    );
    const json = JSON.parse(jsonLdHtml(data));
    expect(json.organizer).toBeUndefined();
    expect(json.description).toBeUndefined();
    expect(json.location.geo).toBeUndefined();
  });
});

describe("jsonLdHtml", () => {
  it("can't be used to close the script tag", () => {
    const html = jsonLdHtml({ name: "</script><script>alert(1)</script>" });
    expect(html).not.toContain("<");
    expect(JSON.parse(html).name).toBe("</script><script>alert(1)</script>");
  });
});
