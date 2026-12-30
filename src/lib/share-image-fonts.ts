import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { SHARE_FONT_FAMILY } from "@/lib/share-image";

/**
 * Geist, the site's font, for the share images (next/og needs the font files
 * themselves; it can't use next/font). Static TTFs from the `geist` package, SIL Open
 * Font License (assets/fonts/OFL.txt); they include the Romanian letters ă â î ș ț.
 * Read once, when the image routes first load.
 */
const [regular, bold] = await Promise.all([
  readFile(join(process.cwd(), "assets/fonts/Geist-Regular.ttf")),
  readFile(join(process.cwd(), "assets/fonts/Geist-Bold.ttf")),
]);

export const SHARE_FONTS = [
  { name: SHARE_FONT_FAMILY, data: regular, weight: 400 as const, style: "normal" as const },
  { name: SHARE_FONT_FAMILY, data: bold, weight: 700 as const, style: "normal" as const },
];
