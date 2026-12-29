import { describe, expect, it } from "vitest";
import { isZoomWheel, zoomKeyLabel } from "./map-zoom";

describe("isZoomWheel", () => {
  it("zooms with Ctrl or ⌘ held (a trackpad pinch arrives as Ctrl)", () => {
    expect(isZoomWheel({ ctrlKey: true, metaKey: false })).toBe(true);
    expect(isZoomWheel({ ctrlKey: false, metaKey: true })).toBe(true);
  });

  it("leaves a plain wheel to scroll the page", () => {
    expect(isZoomWheel({ ctrlKey: false, metaKey: false })).toBe(false);
  });
});

describe("zoomKeyLabel", () => {
  it("names ⌘ on Apple devices", () => {
    expect(zoomKeyLabel("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)")).toBe("⌘");
    expect(zoomKeyLabel("Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)")).toBe("⌘");
  });

  it("names Ctrl everywhere else", () => {
    expect(zoomKeyLabel("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBe("Ctrl");
    expect(zoomKeyLabel("Mozilla/5.0 (X11; Linux x86_64)")).toBe("Ctrl");
  });
});
