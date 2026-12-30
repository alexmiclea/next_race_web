import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { EventShareImageProps } from "@/lib/share-image";
import { EventShareImage, SiteShareImage } from "./ShareImage";

afterEach(cleanup);

/** The drawn text with ordinary spaces (shareText joins words with no-break ones). */
function text(container: HTMLElement): string {
  return container.textContent!.replace(/\u00a0\u200b/g, " ");
}

const PROPS: EventShareImageProps = {
  name: "Alergăraș în Făgăraș",
  dates: "24–25 aprilie 2027",
  place: "Făgăraș, Brașov",
  sports: [
    { slug: "running", name: "Alergare" },
    { slug: "cycling", name: "Ciclism" },
  ],
  raceLabels: ["46km", "20,5km", "14km"],
  domain: "racely.ro",
};

describe("EventShareImage", () => {
  it("shows the race's sports, name, dates, place, distances and the site", () => {
    const { container } = render(<EventShareImage {...PROPS} />);
    const shown = text(container);
    for (const part of ["Alergare", "Ciclism", "Alergăraș în Făgăraș", "24–25 aprilie 2027 · Făgăraș, Brașov", "46km", "20,5km", "14km", "Racely", "racely.ro"]) {
      expect(shown).toContain(part);
    }
  });

  it("draws the sport icons", () => {
    const { container } = render(<EventShareImage {...PROPS} />);
    expect(container.querySelectorAll("svg")).toHaveLength(2);
  });

  it("colours the side stripe with the main sport", () => {
    const { container } = render(<EventShareImage {...PROPS} />);
    const stripe = container.firstElementChild!.firstElementChild as HTMLElement;
    expect(stripe.style.background).toBe("rgb(255, 116, 102)"); // running, dark theme
  });

  it("counts the distances that don't fit", () => {
    const many = ["46km", "20,5km", "14km", "3km", "1,5km", "copii 300m", "Cursa Generațiilor (echipe)", "MTB 50km", "MTB 30km", "MTB 15km"];
    const { container } = render(<EventShareImage {...PROPS} raceLabels={many} />);
    expect(text(container)).toMatch(/\+\d+/);
    expect(text(container)).not.toContain("MTB 15km");
  });

  it("shows the virtual and past tags only when given", () => {
    const plain = render(<EventShareImage {...PROPS} />);
    expect(text(plain.container)).not.toContain("A avut loc");
    expect(text(plain.container)).not.toContain("Virtual");
    cleanup();

    const tagged = render(<EventShareImage {...PROPS} virtualTag="Virtual" pastTag="A avut loc" />);
    expect(text(tagged.container)).toContain("Virtual");
    expect(text(tagged.container)).toContain("A avut loc");
  });

  it("leaves out the distance row when no distance is known", () => {
    const { container } = render(<EventShareImage {...PROPS} raceLabels={["?"]} />);
    expect(text(container)).not.toContain("?");
  });
});

describe("SiteShareImage", () => {
  it("shows the logo, slogan, tagline, every sport and the site", () => {
    const { container } = render(
      <SiteShareImage
        slogan="Find your next race."
        tagline="Alergare, ciclism, înot și triatlon — în toată România."
        domain="racely.ro"
      />,
    );
    const shown = text(container);
    expect(shown).toContain("Racely");
    expect(shown).toContain("Find your next race.");
    expect(shown).toContain("Alergare, ciclism, înot și triatlon — în toată România.");
    expect(shown).toContain("racely.ro");
    expect(container.querySelectorAll("svg")).toHaveLength(4);
  });
});
