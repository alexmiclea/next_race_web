"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ZOOM_HINT_MS, isZoomWheel, zoomKeyLabel } from "@/lib/map-zoom";
import { eventPath } from "@/lib/paths";
import { markerColorVar } from "@/lib/sports";

export type MapEvent = {
  id: string;
  slug: string;
  name: string;
  /** Preformatted, e.g. "24 – 25 aprilie 2027". */
  dates: string;
  /** Main sport slug, for the marker colour (see src/lib/sports.ts). */
  sport: string | null;
  /** Sport names, e.g. "Triatlon, Înot", shown in the popup. */
  sports: string;
  latitude: number;
  longitude: number;
};

/** Center of Romania, used when there is nothing to fit the view to. */
const ROMANIA: [number, number] = [45.94, 24.97];

export function RaceMap({ events, focusId }: { events: MapEvent[]; focusId?: string }) {
  const wrapper = useRef<HTMLDivElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const [hint, setHint] = useState({ visible: false, key: "Ctrl" });
  const t = useTranslations("Map");
  const detailsLabel = useTranslations("Event")("details");
  const attribution = t("attribution");

  // Only Ctrl/⌘ + wheel (or a trackpad pinch) reaches Leaflet's wheel zoom. A plain
  // wheel is stopped here, before the map sees it, so the page scrolls on and a hint
  // says how to zoom.
  useEffect(() => {
    const element = wrapper.current;
    if (!element) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onWheel = (event: WheelEvent) => {
      clearTimeout(timer);
      if (isZoomWheel(event)) {
        setHint((current) => ({ ...current, visible: false }));
        return;
      }
      event.stopPropagation();
      setHint({ visible: true, key: zoomKeyLabel(navigator.userAgent) });
      timer = setTimeout(
        () => setHint((current) => ({ ...current, visible: false })),
        ZOOM_HINT_MS,
      );
    };
    element.addEventListener("wheel", onWheel, { capture: true });
    return () => {
      clearTimeout(timer);
      element.removeEventListener("wheel", onWheel, { capture: true });
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    let cleanup = () => {};

    // Leaflet touches `window` on import, so load it only in the browser.
    import("leaflet").then((L) => {
      if (cancelled || !container.current) return;

      const map = L.map(container.current).setView(ROMANIA, 7);
      cleanup = () => map.remove();
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        attribution: `<a href="https://www.openstreetmap.org/copyright">${attribution}</a>`,
      }).addTo(map);

      const rootStyle = getComputedStyle(document.documentElement);
      const markers: L.CircleMarker[] = [];
      let focused: L.CircleMarker | undefined;

      // Several events in the same place share one marker.
      for (const group of groupByPlace(events)) {
        const { latitude, longitude } = group[0];
        const marker = L.circleMarker([latitude, longitude], {
          radius: 7 + Math.min(group.length - 1, 4) * 2,
          color: "#ffffff",
          weight: 2,
          fillColor: rootStyle
            .getPropertyValue(markerColorVar(group.map((event) => event.sport)))
            .trim(),
          fillOpacity: 0.9,
        })
          .bindPopup(() => popupContent(group, detailsLabel))
          .addTo(map);
        markers.push(marker);
        if (group.some((event) => event.id === focusId)) focused = marker;
      }

      if (focused) {
        map.setView(focused.getLatLng(), 10);
        focused.openPopup();
      } else if (markers.length > 0) {
        map.fitBounds(L.featureGroup(markers).getBounds(), { padding: [30, 30], maxZoom: 10 });
      }
    });

    return () => {
      cancelled = true;
      cleanup();
    };
  }, [events, focusId, attribution, detailsLabel]);

  return (
    // `isolate` on the wrapper keeps Leaflet's high z-index layers inside the map, so the
    // filter dropdowns open on top of it; on the map itself it keeps them under the hint.
    <div ref={wrapper} className="relative isolate">
      <div
        ref={container}
        className="isolate h-[65vh] min-h-80 w-full overflow-hidden rounded-xl border border-border"
      />
      <div
        aria-hidden="true"
        data-testid="zoom-hint"
        data-visible={hint.visible}
        className={`pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-black/50 p-6 text-center text-lg font-semibold text-white transition-opacity duration-300 ${hint.visible ? "opacity-100" : "opacity-0"}`}
      >
        {t("zoomHint", { key: hint.key })}
      </div>
    </div>
  );
}

function groupByPlace(events: MapEvent[]): MapEvent[][] {
  const groups = new Map<string, MapEvent[]>();
  for (const event of events) {
    const key = `${event.latitude.toFixed(4)},${event.longitude.toFixed(4)}`;
    groups.set(key, [...(groups.get(key) ?? []), event]);
  }
  return [...groups.values()];
}

/** Built with DOM nodes (not HTML strings) so event names can't inject markup. */
function popupContent(events: MapEvent[], detailsLabel: string): HTMLElement {
  const list = document.createElement("ul");
  list.style.cssText = "margin:0;padding:0;list-style:none;max-height:14rem;overflow:auto";
  for (const event of events) {
    const item = document.createElement("li");
    item.style.cssText = "margin:0 0 .5rem";
    const name = document.createElement("strong");
    name.textContent = event.name;
    const dates = document.createElement("div");
    dates.textContent = event.sports ? `${event.dates} · ${event.sports}` : event.dates;
    const link = document.createElement("a");
    link.href = eventPath(event);
    link.textContent = `${detailsLabel} →`;
    item.append(name, dates, link);
    list.append(item);
  }
  return list;
}
