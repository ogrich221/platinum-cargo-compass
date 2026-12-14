import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHero } from "@/components/SiteChrome";
import { SERVICES } from "@/lib/site";

export const Route = createFileRoute("/services")({
  staticData: { sitemap: true },
  head: () => ({ meta: [{ title: "Services | Chartered Platinum Cargo" }, { name: "description", content: "Domestic courier, international shipping, express, corporate logistics, freight and document delivery." }, { property: "og:title", content: "Services | Chartered Platinum Cargo" }, { property: "og:description", content: "Domestic courier, international shipping, express, corporate logistics, freight and document delivery." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Services,
});

function Services() {
  return (
    <>
      <PageHero eyebrow="Our services" title="Every shipment, expertly handled." text="Whatever you need to move, wherever it needs to go, we have a solution built around you." />
      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-14 sm:px-6 sm:py-20 md:grid-cols-2">
        {SERVICES.map((s, i) => (
          <div key={s.title} className="glass rounded-md p-6 sm:p-8">
            <span className="font-display text-4xl text-accent">{String(i + 1).padStart(2, "0")}</span>
            <h2 className="mt-3 font-display text-2xl sm:text-3xl font-semibold">{s.title}</h2>
            <p className="mt-2 text-muted-foreground">{s.text}</p>
            <Link to="/quote" className="mt-5 inline-block font-semibold text-primary hover:text-accent">Request a quote →</Link>
          </div>
        ))}
      </section>
    </>
  );
}
