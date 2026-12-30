import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Event, Race } from "./events";
import {
  BASE_OPEN_GRAPH,
  eventOpenGraph,
  eventShareImageProps,
  PAST_SHARE_COLORS,
  SHARE_COLORS,
  SHARE_IMAGE_SIZE,
  shareImageDomain,
  shareRaceLabels,
  shareText,
  SPORT_SHARE_COLORS,
  sportShareColors,
  titleFontSize,
  VIRTUAL_SHARE_COLORS,
} from "./share-image";

function race(label: string, sport = "running", name = "Alergare"): Race {
  return { id: label, label, distance_km: null, sort_order: 0, sport_slug: sport, sports: { name_ro: name } };
}

const EVENT: Event = {
  id: "0f1e2d3c-4b5a-6978-8a9b-0c1d2e3f4a5b",
  slug: "maratonul-brasovului-2027",
  name: "Maratonul Brașovului",
  organizer: null,
  start_date: "2027-05-09",
  end_date: "2027-05-09",
  start_time: null,
  city: "Brașov",
  county_code: "BV",
  is_virtual: false,
  latitude: null,
  longitude: null,
  website_url: null,
  registration_url: null,
  description: null,
  counties: { name: "Brașov" },
  races: [race("42 km"), race("MTB 30 km", "cycling", "Ciclism"), race("10 km")],
};

const LABELS = {
  virtual: "Oriunde",
  unknownPlace: "Locație necunoscută",
  virtualTag: "Virtual",
  pastTag: "A avut loc",
};

describe("share image colours", () => {
  // The image can't read the CSS, so its colours are copies of the dark theme's.
  const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
  const start = css.indexOf(':root[data-theme="dark"]');
  const dark = css.slice(start, css.indexOf("}", start));
  const token = (name: string) => dark.match(new RegExp(`--${name}:\\s*(#[0-9a-f]+);`))?.[1];

  it("uses the dark theme's sport colours", () => {
    for (const [sport, colors] of Object.entries(SPORT_SHARE_COLORS)) {
      expect(colors).toEqual({
        main: token(sport),
        soft: token(`${sport}-soft`),
        ink: token(`${sport}-ink`),
      });
    }
  });

  it("uses the dark theme's past, virtual and text colours", () => {
    expect(PAST_SHARE_COLORS).toEqual({
      main: token("past"),
      soft: token("past-soft"),
      ink: token("past-ink"),
    });
    expect(VIRTUAL_SHARE_COLORS).toEqual({ soft: token("accent-soft"), ink: token("accent") });
    expect(SHARE_COLORS.muted).toBe(token("muted"));
    expect(SHARE_COLORS.border).toBe(token("border"));
  });

  it("uses the brand's ink and volt", () => {
    expect(css).toContain(`--brand: ${SHARE_COLORS.volt};`);
    expect(css).toContain(`--foreground: ${SHARE_COLORS.ink};`);
  });

  it("gives a sport without its own colour the neutral one", () => {
    expect(sportShareColors("duathlon")).toBe(SPORT_SHARE_COLORS.other);
    expect(sportShareColors("swimming")).toBe(SPORT_SHARE_COLORS.swimming);
  });
});

describe("titleFontSize", () => {
  it("draws short names larger than long ones", () => {
    expect(titleFontSize("Team Up & Run")).toBe(88);
    expect(titleFontSize("Bucharest International Half Marathon")).toBe(72);
    expect(titleFontSize("Campionatul Mondial de Înot în Ape Înghețate (IISA)")).toBe(60);
  });
});

describe("shareRaceLabels", () => {
  it("shows every label when they fit in one row", () => {
    expect(shareRaceLabels(["42 km", "21 km", "10 km", "5 km"])).toEqual({
      shown: ["42 km", "21 km", "10 km", "5 km"],
      hidden: 0,
    });
  });

  it("drops unknown distances and repeats", () => {
    expect(shareRaceLabels(["?", "10 km", "10 km"])).toEqual({ shown: ["10 km"], hidden: 0 });
    expect(shareRaceLabels(["?"])).toEqual({ shown: [], hidden: 0 });
  });

  it("counts the labels that don't fit, keeping their order", () => {
    const labels = ["46km", "20,5km", "14km", "3km", "1,5km", "copii 300m", "Cursa Generațiilor (echipe)", "MTB 50km", "MTB 30km", "MTB 15km"];
    const { shown, hidden } = shareRaceLabels(labels);
    expect(shown).toEqual(labels.slice(0, shown.length));
    expect(shown.length).toBeGreaterThan(0);
    expect(hidden).toBe(labels.length - shown.length);
    expect(hidden).toBeGreaterThan(0);
  });

  it("always shows the first label, however long", () => {
    const long = "Distanță olimpică: 1,5 km / 40,8 km / 11,5 km — ștafetă pe echipe de trei";
    expect(shareRaceLabels([long, "5 km"])).toEqual({ shown: [long], hidden: 1 });
  });
});

describe("shareText", () => {
  it("joins words with a no-break space and a wrap point", () => {
    expect(shareText("Team Up  & Run")).toBe("Team\u00a0\u200bUp\u00a0\u200b&\u00a0\u200bRun");
  });

  it("leaves text without spaces alone", () => {
    expect(shareText("racely.ro")).toBe("racely.ro");
  });
});

describe("shareImageDomain", () => {
  it("is the main address without www", () => {
    expect(shareImageDomain()).toBe("racely.ro");
  });
});

describe("eventOpenGraph", () => {
  it("keeps the site's fields and adds the race's own image", () => {
    expect(eventOpenGraph(EVENT, "Maratonul Brașovului: 9 mai 2027, Brașov")).toEqual({
      ...BASE_OPEN_GRAPH,
      images: [
        {
          url: "/concurs/maratonul-brasovului-2027/imagine.png",
          width: SHARE_IMAGE_SIZE.width,
          height: SHARE_IMAGE_SIZE.height,
          alt: "Maratonul Brașovului: 9 mai 2027, Brașov",
          type: "image/png",
        },
      ],
    });
  });

  it("names the site in Romanian", () => {
    expect(BASE_OPEN_GRAPH).toMatchObject({ siteName: "Racely", locale: "ro_RO" });
  });
});

describe("eventShareImageProps", () => {
  const props = (event: Event, past = false) =>
    eventShareImageProps(event, { dates: "9 mai 2027", past, labels: LABELS });

  it("shows the race's facts, main sport first", () => {
    expect(props(EVENT)).toEqual({
      name: "Maratonul Brașovului",
      dates: "9 mai 2027",
      place: "Brașov",
      sports: [
        { slug: "running", name: "Alergare" },
        { slug: "cycling", name: "Ciclism" },
      ],
      raceLabels: ["42 km", "MTB 30 km", "10 km"],
      virtualTag: undefined,
      pastTag: undefined,
      domain: "racely.ro",
    });
  });

  it("tags past and virtual races", () => {
    const virtual = { ...EVENT, is_virtual: true, city: null, counties: null };
    expect(props(virtual, true)).toMatchObject({
      place: "Oriunde",
      virtualTag: "Virtual",
      pastTag: "A avut loc",
    });
  });

  it("says so when the place isn't known", () => {
    expect(props({ ...EVENT, city: null, counties: null }).place).toBe("Locație necunoscută");
  });
});
