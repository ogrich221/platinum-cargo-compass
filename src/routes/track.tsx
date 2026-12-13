import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { MapPin } from "lucide-react";
import { PageHero } from "@/components/SiteChrome";
import { TrackForm } from "@/components/TrackForm";
import { findShipment } from "@/lib/site";

export const Route = createFileRoute("/track")({
  validateSearch: z.object({ n: z.string().optional() }),
  head: () => ({ meta: [{ title: "Track a Shipment | Chartered Platinum Cargo" }, { name: "description", content: "Track your Chartered Platinum Cargo shipment in real time." }, { property: "og:title", content: "Track a Shipment | Chartered Platinum Cargo" }, { property: "og:description", content: "Track your Chartered Platinum Cargo shipment in real time." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Track,
});

function Track() {
  const { n } = Route.useSearch();
  const s = n ? findShipment(n) : undefined;
  return (
    <>
      <PageHero eyebrow="Tracking" title="Where is my shipment?" text="Enter the tracking number from your receipt or confirmation email." />
      <section className="mx-auto max-w-4xl px-6 py-16">
        <TrackForm key={n} initial={n ?? ""} />
        {n && !s && <p className="mt-10 rounded-sm border border-border bg-card p-6">No shipment found for <strong>{n}</strong>. Please check the number and try again.</p>}
        {s && (
          <div className="mt-10 rounded-sm border border-border bg-card p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm text-muted-foreground">{s.service}</p>
                <h2 className="font-display text-3xl font-semibold">{s.number}</h2>
              </div>
              <span className="rounded-sm bg-accent px-3 py-1 text-sm font-semibold text-accent-foreground">{s.status}</span>
            </div>
            <div className="mt-6 grid gap-4 text-sm sm:grid-cols-3">
              <div><p className="text-muted-foreground">From</p><p className="font-semibold">{s.origin}</p></div>
              <div><p className="text-muted-foreground">To</p><p className="font-semibold">{s.destination}</p></div>
              <div><p className="text-muted-foreground">Estimated delivery</p><p className="font-semibold">{s.eta}</p></div>
            </div>
            <div className="mt-6 h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full bg-primary" style={{ width: s.progress + "%" }} /></div>
            <ol className="mt-8 space-y-6 border-l-2 border-border pl-6">
              {s.events.map((e) => (
                <li key={e.date} className="relative">
                  <span className="absolute -left-[31px] top-1 h-3 w-3 rounded-full bg-accent" />
                  <p className="font-semibold">{e.status}</p>
                  <p className="flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="h-3.5 w-3.5" />{e.location} · {e.date}</p>
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>
    </>
  );
}
