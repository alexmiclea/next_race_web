import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { EventCard } from "@/components/EventCard";
import { FilterForm } from "@/components/FilterForm";
import { JsonLd } from "@/components/JsonLd";
import { Slogan } from "@/components/Slogan";
import { getEvents, getFilterOptions } from "@/lib/events";
import { getFavoriteIds } from "@/lib/favorites-server";
import { parseFilters } from "@/lib/filters";
import { websiteJsonLd } from "@/lib/seo";

// Filtered lists (?sport=…) all point search engines to the plain list.
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function Home({ searchParams }: PageProps<"/">) {
  const t = await getTranslations("Home");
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

      <section aria-labelledby="results-heading" className="mt-6">
        <h2 id="results-heading" className="mb-3 text-sm font-semibold text-muted" aria-live="polite">
          {t("count", { count: events.length })}
        </h2>
        {events.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-6 text-center text-muted">
            {t("empty")}
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} isFavorite={favorites.includes(event.id)} />
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
