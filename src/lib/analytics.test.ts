import { describe, expect, it } from "vitest";
import { analyticsConfig, CLICK_EVENTS, clickEventAttributes } from "./analytics";

const SCRIPT = "https://cloud.umami.is/script.js";
const ID = "94db1cb1-74f4-4a40-ad6c-962362670409";

describe("analyticsConfig", () => {
  it("uses the script and site id from the environment", () => {
    expect(analyticsConfig({ UMAMI_SCRIPT_URL: SCRIPT, UMAMI_WEBSITE_ID: ID })).toEqual({
      scriptUrl: SCRIPT,
      websiteId: ID,
      domains: "www.racely.ro",
    });
  });

  it("ignores surrounding spaces from a pasted value", () => {
    expect(
      analyticsConfig({ UMAMI_SCRIPT_URL: ` ${SCRIPT}\n`, UMAMI_WEBSITE_ID: ` ${ID} ` }),
    ).toMatchObject({ scriptUrl: SCRIPT, websiteId: ID });
  });

  it("loads no tracker unless both values are set", () => {
    expect(analyticsConfig({})).toBeNull();
    expect(analyticsConfig({ UMAMI_SCRIPT_URL: SCRIPT })).toBeNull();
    expect(analyticsConfig({ UMAMI_WEBSITE_ID: ID })).toBeNull();
    expect(analyticsConfig({ UMAMI_SCRIPT_URL: " ", UMAMI_WEBSITE_ID: ID })).toBeNull();
  });

  it("loads no tracker from an address that isn't https", () => {
    expect(analyticsConfig({ UMAMI_SCRIPT_URL: "http://cloud.umami.is/script.js", UMAMI_WEBSITE_ID: ID })).toBeNull();
    expect(analyticsConfig({ UMAMI_SCRIPT_URL: "script.js", UMAMI_WEBSITE_ID: ID })).toBeNull();
  });
});

describe("click events", () => {
  it("have names Umami accepts (at most 50 characters)", () => {
    for (const name of Object.values(CLICK_EVENTS)) expect(name.length).toBeLessThanOrEqual(50);
  });

  it("tag a link with the event and the race", () => {
    expect(clickEventAttributes(CLICK_EVENTS.registration, "bucharest-marathon-2026")).toEqual({
      "data-umami-event": "registration-click",
      "data-umami-event-race": "bucharest-marathon-2026",
    });
  });
});
