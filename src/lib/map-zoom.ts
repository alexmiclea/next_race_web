/**
 * The map zooms on Ctrl + wheel (⌘ + wheel on a Mac); a plain wheel keeps scrolling the
 * page, so the map can't trap someone scrolling past it. Browsers report a trackpad
 * pinch as Ctrl + wheel, so pinching zooms the map too.
 */
export function isZoomWheel(event: Pick<WheelEvent, "ctrlKey" | "metaKey">): boolean {
  return event.ctrlKey || event.metaKey;
}

/** The modifier key to name in the zoom hint: "⌘" on Apple devices, otherwise "Ctrl". */
export function zoomKeyLabel(userAgent: string): string {
  return /Mac|iPhone|iPad/.test(userAgent) ? "⌘" : "Ctrl";
}

/** How long the zoom hint stays after the last plain wheel turn over the map. */
export const ZOOM_HINT_MS = 1500;
