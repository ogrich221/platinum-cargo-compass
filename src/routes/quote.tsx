import { createFileRoute } from "@tanstack/react-router";
import { PageHero } from "@/components/SiteChrome";
import { RequestForm } from "@/components/RequestForm";

export const Route = createFileRoute("/quote")({
  staticData: { sitemap: true },
  head: () => ({ meta: [{ title: "Get a Quote | Chartered Platinum Cargo" }, { name: "description", content: "Request a shipping quote by sea, air or road." }, { property: "og:title", content: "Get a Quote | Chartered Platinum Cargo" }, { property: "og:description", content: "Request a shipping quote by sea, air or road." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Quote,
});

function Quote() {
  return (
    <>
      <PageHero eyebrow="Get a quote" title="Find your shipping solution." text="Tell us about your shipment and we'll confirm routes, timing and pricing." />
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-20"><RequestForm kind="quote" /></section>
    </>
  );
}
