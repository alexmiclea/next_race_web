import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import messages from "../../messages/ro.json";
import { ZOOM_HINT_MS } from "@/lib/map-zoom";
import { RaceMap } from "./RaceMap";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Renders the map and returns the zoom hint and the element Leaflet draws into. */
function renderMap() {
  render(
    <NextIntlClientProvider locale="ro" messages={messages}>
      <RaceMap events={[]} />
    </NextIntlClientProvider>,
  );
  const hint = screen.getByTestId("zoom-hint");
  const map = hint.parentElement!.firstElementChild as HTMLElement;
  const reachedMap = vi.fn();
  map.addEventListener("wheel", reachedMap);
  return { hint, map, reachedMap };
}

describe("RaceMap wheel zoom", () => {
  it("lets a plain wheel scroll the page and shows how to zoom", () => {
    const { hint, map, reachedMap } = renderMap();
    expect(hint.dataset.visible).toBe("false");

    fireEvent.wheel(map, { deltaY: 100 });

    expect(reachedMap).not.toHaveBeenCalled();
    expect(hint.dataset.visible).toBe("true");
    expect(hint.textContent).toBe(
      "Ține apăsat Ctrl și folosește rotița mouse-ului ca să mărești harta",
    );
  });

  it("passes Ctrl + wheel and ⌘ + wheel on to the map, without the hint", () => {
    const { hint, map, reachedMap } = renderMap();

    fireEvent.wheel(map, { deltaY: -100, ctrlKey: true });
    fireEvent.wheel(map, { deltaY: -100, metaKey: true });

    expect(reachedMap).toHaveBeenCalledTimes(2);
    expect(hint.dataset.visible).toBe("false");
  });

  it("hides the hint shortly after the wheel stops", () => {
    vi.useFakeTimers();
    const { hint, map } = renderMap();

    fireEvent.wheel(map, { deltaY: 100 });
    act(() => vi.advanceTimersByTime(ZOOM_HINT_MS - 100));
    expect(hint.dataset.visible).toBe("true");

    act(() => vi.advanceTimersByTime(100));
    expect(hint.dataset.visible).toBe("false");
  });

  it("names ⌘ on a Mac", () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
    );
    const { hint, map } = renderMap();

    fireEvent.wheel(map, { deltaY: 100 });

    expect(hint.textContent).toContain("Ține apăsat ⌘");
  });
});
