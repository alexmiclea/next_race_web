import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { EventCard } from "@/components/EventCard";
import { FilterForm } from "@/components/FilterForm";
import { JsonLd } from "@/components/JsonLd";
import { Slogan } from "@/components/Slogan";
import { getEvents, getFilterOptions } from "@/lib/events";
import { getFavoriteIds } from "@/lib/favorites-server";
import { parseFilters } from "@/lib/filters";
import { formatMonth, groupByMonth } from "@/lib/months";
import { websiteJsonLd } from "@/lib/seo";

// Filtered lists (?sport=…) all point search engines to the plain list.
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function Home({ searchParams }: PageProps<"/">) {
  const t = await getTranslations("Home");
  const format = await getFormatter();
  const filters = parseFilters(await searchParams);
  const [events, options, favorites] = await Promise.all([
    getEvents(filters),
    getFilterOptions(),
    getFavoriteIds(),
  ]);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:py-10">
      <JsonLd data={websiteJsonLd()} />
      <header className="mb-6">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
          <Slogan />
        </h1>
        <p className="mt-2 text-lg text-muted">{t("tagline")}</p>
      </header>

      <FilterForm action="/" filters={filters} {...options} />

      <section aria-labelledby="results-count" className="mt-6">
        <p id="results-count" className="mb-3 text-sm font-semibold text-muted" aria-live="polite">
          {t("count", { count: events.length })}
        </p>
        {events.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-6 text-center text-muted">
            {t("empty")}
          </p>
        ) : (
          <div className="flex flex-col gap-6">
            {groupByMonth(events).map((group) => (
              <section key={group.month}>
                {/* Stays at the top while scrolling through its month; the next month's
                    heading pushes it away. */}
                <h2 className="sticky top-0 z-10 -mx-4 mb-1 bg-background/95 px-4 py-2 text-xl font-bold backdrop-blur-sm">
                  {formatMonth(format, group.month)}
                </h2>
                <ul className="flex flex-col gap-3">
                  {group.events.map((event) => (
                    <EventCard
                      key={event.id}
                      event={event}
                      isFavorite={favorites.includes(event.id)}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
