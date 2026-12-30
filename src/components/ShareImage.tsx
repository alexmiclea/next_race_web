/**
 * The share images (link previews), drawn by next/og. Satori only understands inline
 * styles and flexbox, so these components use no Tailwind classes; every element with
 * more than one child needs display: flex. Text goes through shareText (even word gaps).
 */
import type { CSSProperties } from "react";
import { SPORT_ICON_SHAPES } from "@/components/SportTag";
import {
  type EventShareImageProps,
  PAST_SHARE_COLORS,
  SHARE_COLORS,
  SHARE_FONT_FAMILY,
  shareRaceLabels,
  shareText,
  sportShareColors,
  titleFontSize,
  VIRTUAL_SHARE_COLORS,
} from "@/lib/share-image";
import { STYLED_SPORTS, sportStyle } from "@/lib/sports";

function ShareIcon({ slug, size, color }: { slug: string; size: number; color: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {SPORT_ICON_SHAPES[sportStyle(slug)]}
    </svg>
  );
}

/** "Race" + "ly" on volt, like the header logo. */
function ShareLogo({ fontSize }: { fontSize: number }) {
  return (
    <div style={{ display: "flex", fontSize, fontWeight: 700, letterSpacing: "-0.03em" }}>
      <span>Race</span>
      <span
        style={{
          background: SHARE_COLORS.volt,
          color: SHARE_COLORS.ink,
          borderRadius: fontSize * 0.14,
          padding: `0 ${fontSize * 0.08}px`,
        }}
      >
        ly
      </span>
    </div>
  );
}

const tagStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 10,
  borderRadius: 999,
  padding: "8px 20px",
  fontSize: 26,
  fontWeight: 700,
};

const frame: CSSProperties = {
  width: "100%",
  height: "100%",
  display: "flex",
  background: SHARE_COLORS.ink,
  color: SHARE_COLORS.text,
  fontFamily: SHARE_FONT_FAMILY,
};

/** A race's link preview: sport, name, date and place, distances, logo. */
export function EventShareImage({
  name,
  dates,
  place,
  sports,
  raceLabels,
  virtualTag,
  pastTag,
  domain,
}: EventShareImageProps) {
  const stripe = sportShareColors(sports[0]?.slug ?? "").main;
  const { shown, hidden } = shareRaceLabels(raceLabels);
  const pill: CSSProperties = {
    display: "flex",
    border: `2px solid ${SHARE_COLORS.border}`,
    borderRadius: 999,
    padding: "6px 22px",
    fontSize: 28,
  };

  return (
    <div style={frame}>
      <div style={{ width: 24, height: "100%", background: stripe }} />
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          padding: "56px 72px 52px 64px",
        }}
      >
        <div style={{ display: "flex", gap: 14 }}>
          {sports.map((sport) => {
            const colors = sportShareColors(sport.slug);
            return (
              <div
                key={sport.slug}
                style={{ ...tagStyle, background: colors.soft, color: colors.ink }}
              >
                <ShareIcon slug={sport.slug} size={28} color={colors.ink} />
                <span>{shareText(sport.name)}</span>
              </div>
            );
          })}
          {virtualTag && (
            <div
              style={{
                ...tagStyle,
                background: VIRTUAL_SHARE_COLORS.soft,
                color: VIRTUAL_SHARE_COLORS.ink,
                textTransform: "uppercase",
                letterSpacing: "0.04em",
              }}
            >
              {shareText(virtualTag)}
            </div>
          )}
          {pastTag && (
            <div
              style={{
                ...tagStyle,
                background: PAST_SHARE_COLORS.soft,
                color: PAST_SHARE_COLORS.ink,
                border: `2px solid ${PAST_SHARE_COLORS.main}`,
                textTransform: "uppercase",
                letterSpacing: "0.04em",
              }}
            >
              {shareText(pastTag)}
            </div>
          )}
        </div>

        <div
          style={{
            display: "block",
            lineClamp: 3,
            marginTop: 30,
            fontSize: titleFontSize(name),
            fontWeight: 700,
            lineHeight: 1.08,
            letterSpacing: "-0.015em",
          }}
        >
          {shareText(name)}
        </div>

        <div style={{ display: "flex", marginTop: 26, fontSize: 36, color: SHARE_COLORS.muted }}>
          {shareText(`${dates} · ${place}`)}
        </div>

        {shown.length > 0 && (
          <div style={{ display: "flex", gap: 12, marginTop: 28 }}>
            {shown.map((label) => (
              <div key={label} style={pill}>
                {shareText(label)}
              </div>
            ))}
            {hidden > 0 && <div style={{ ...pill, color: SHARE_COLORS.muted }}>{`+${hidden}`}</div>}
          </div>
        )}

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginTop: "auto",
          }}
        >
          <ShareLogo fontSize={46} />
          <span style={{ fontSize: 30, color: SHARE_COLORS.muted }}>{domain}</span>
        </div>
      </div>
    </div>
  );
}

export type SiteShareImageProps = {
  slogan: string;
  /** "Alergare, ciclism, înot și triatlon — în toată România." */
  tagline: string;
  domain: string;
};

/** The link preview of every other page (home, map, about…): logo, slogan, sports. */
export function SiteShareImage({ slogan, tagline, domain }: SiteShareImageProps) {
  return (
    <div style={{ ...frame, flexDirection: "column", padding: "80px 88px 64px" }}>
      <ShareLogo fontSize={132} />
      <div
        style={{
          display: "flex",
          marginTop: 36,
          fontSize: 64,
          fontWeight: 700,
          letterSpacing: "-0.015em",
        }}
      >
        {shareText(slogan)}
      </div>
      <div style={{ display: "flex", marginTop: 18, fontSize: 36, color: SHARE_COLORS.muted }}>
        {shareText(tagline)}
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginTop: "auto",
        }}
      >
        <div style={{ display: "flex", gap: 16 }}>
          {STYLED_SPORTS.map((slug) => {
            const colors = sportShareColors(slug);
            return (
              <div
                key={slug}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 76,
                  height: 76,
                  borderRadius: 999,
                  background: colors.soft,
                }}
              >
                <ShareIcon slug={slug} size={40} color={colors.main} />
              </div>
            );
          })}
        </div>
        <span style={{ fontSize: 34, color: SHARE_COLORS.muted }}>{domain}</span>
      </div>
    </div>
  );
}
