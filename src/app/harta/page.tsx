import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { FilterForm } from "@/components/FilterForm";
import { RaceMap, type MapEvent } from "@/components/RaceMap";
import { SportTag } from "@/components/SportTag";
import { getEvents, getFilterOptions } from "@/lib/events";
import { parseFilters } from "@/lib/filters";
import { formatEventDates } from "@/lib/format";
import { eventSportList } from "@/lib/sports";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Map");
  return { title: t("title"), alternates: { canonical: "/harta" } };
}

export default async function MapPage({ searchParams }: PageProps<"/harta">) {
  const params = await searchParams;
  const t = await getTranslations("Map");
  const format = await getFormatter();
  const filters = parseFilters(params);
  // The map only shows upcoming races, even if "De la" reaches into the past.
  const [events, options] = await Promise.all([
    getEvents(filters, { allowPast: false }),
    getFilterOptions(),
  ]);

  const located: MapEvent[] = events.flatMap((event) => {
    const sports = eventSportList(event.races);
    return event.latitude !== null && event.longitude !== null
      ? [
          {
            id: event.id,
            slug: event.slug,
            name: event.name,
            dates: formatEventDates(format, event),
            sport: sports[0]?.slug ?? null,
            sports: sports.map((sport) => sport.name).join(", "),
            latitude: event.latitude,
            longitude: event.longitude,
          },
        ]
      : [];
  });
  const notShown = events.length - located.length;
  const focusId = typeof params.event === "string" ? params.event : undefined;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:py-10">
      <header className="mb-6">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1>
        <p className="mt-2 text-lg text-muted">{t("tagline")}</p>
      </header>

      <FilterForm action="/harta" filters={filters} virtualToggle={false} {...options} />

      <div className="mt-6">
        <RaceMap events={located} focusId={focusId} />
        <ul aria-label={t("legend")} className="mt-3 flex flex-wrap items-center gap-2">
          {options.sports.map((sport) => (
            <li key={sport.slug}>
              <SportTag slug={sport.slug} name={sport.name_ro} />
            </li>
          ))}
        </ul>
        {notShown > 0 && (
          <p className="mt-2 text-sm text-muted">{t("notShown", { count: notShown })}</p>
        )}
      </div>
    </main>
  );
}
