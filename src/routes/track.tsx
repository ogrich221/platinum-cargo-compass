import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { MapPin } from "lucide-react";
import { PageHero } from "@/components/SiteChrome";
import { TrackForm } from "@/components/TrackForm";
import { TrackingMapPanel } from "@/components/TrackingMapPanel";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { lookupShipment } from "@/lib/shipments.functions";
import { displayProgress, trackingNumber } from "@/lib/shipments";
const options = (n?: string) => queryOptions({ queryKey: ["tracking", n], queryFn: () => n && trackingNumber.safeParse(n).success ? lookupShipment({ data: n }) : Promise.resolve(null), staleTime: 0 });

export const Route = createFileRoute("/track")({
  staticData: { sitemap: true },
  validateSearch: z.object({ n: z.string().optional() }),
  loaderDeps: ({ search }) => ({ n: search.n }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(options(deps.n)),
  errorComponent: () => <section className="mx-auto max-w-4xl px-4 py-40"><p>Tracking is temporarily unavailable. Please refresh and try again.</p></section>,
  notFoundComponent: () => <p>Tracking page not found.</p>,
  head: () => ({ meta: [{ title: "Track a Shipment | Chartered Platinum Cargo" }, { name: "description", content: "Track your Chartered Platinum Cargo shipment in real time." }, { property: "og:title", content: "Track a Shipment | Chartered Platinum Cargo" }, { property: "og:description", content: "Track your Chartered Platinum Cargo shipment in real time." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Track,
});

function Track() {
  const { n } = Route.useSearch();
  const { data: s } = useSuspenseQuery(options(n));
  return (
    <>
      <PageHero eyebrow="Tracking" title="Where is my shipment?" text="Enter the tracking number from your receipt or confirmation email." />
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
        <TrackForm key={n} initial={n ?? ""} />
        {n && !s && <p className="mt-10 glass rounded-md p-6">No shipment found for <strong>{n}</strong>. Please check the number and try again.</p>}
        {s && (
          <div className="mt-10 glass rounded-md p-5 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm text-muted-foreground">{s.service}</p>
                <h2 className="break-all font-display text-2xl font-semibold sm:text-3xl">{s.number}</h2>
              </div>
              <span className="rounded-sm bg-accent px-3 py-1 text-sm font-semibold text-accent-foreground">{s.status}</span>
            </div>
            <div className="mt-6 grid gap-4 text-sm sm:grid-cols-3">
              <div><p className="text-muted-foreground">From</p><p className="font-semibold">{s.origin}</p></div>
              <div><p className="text-muted-foreground">To</p><p className="font-semibold">{s.destination}</p></div>
              <div><p className="text-muted-foreground">Estimated delivery</p><p className="font-semibold">{s.eta ?? "Not set"}</p></div>
            </div>
            <div className="mt-6 grid gap-4 text-sm sm:grid-cols-3">
              <div><p className="text-muted-foreground">Current location</p><p className="font-semibold">{s.current_location || s.events[0]?.location || "Not set"}</p></div>
              <div><p className="text-muted-foreground">Distance</p><p className="font-semibold">{s.distance_km != null ? `${s.distance_km} km total` : "Not set"}{s.distance_left_km != null && ` · ${s.distance_left_km} km to go`}</p></div>
              <div><p className="text-muted-foreground">Last updated</p><p className="font-semibold">{s.events[0] ? new Date(s.events[0].date).toLocaleString() : "—"}</p></div>
            </div>
            <div className="mt-6 flex items-center gap-3"><div className="h-2 flex-1 overflow-hidden rounded-full bg-secondary"><div className="h-full bg-primary" style={{ width: displayProgress(s) + "%" }} /></div><span className="text-sm font-semibold">{displayProgress(s)}%</span></div>
            <div className="mt-8">
              <TrackingMapPanel shipment={s} />
            </div>
            <h3 className="mt-8 text-sm font-semibold uppercase tracking-[0.16em] text-muted-foreground">Tracking History</h3>
            <ol className="mt-4 space-y-6 border-l-2 border-border pl-6">
              {s.events.map((e) => (
                <li key={`${e.date}-${e.status}`} className="relative">
                  <span className="absolute -left-[31px] top-1 h-3 w-3 rounded-full bg-accent" />
                  <p className="font-semibold">{e.status}</p>
                  <p className="flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="h-3.5 w-3.5" />{e.location} · {new Date(e.date).toLocaleString()}</p>
                  {e.note && <p className="mt-1 text-sm text-muted-foreground">{e.note}</p>}
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>
    </>
  );
}
