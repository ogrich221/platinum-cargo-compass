import { createFileRoute } from "@tanstack/react-router";
import ship from "@/assets/ship.jpg";
import { PageHero } from "@/components/SiteChrome";

export const Route = createFileRoute("/about")({
  head: () => ({ meta: [{ title: "About Us | Chartered Platinum Cargo" }, { name: "description", content: "Chartered Platinum Cargo moves the world forward, one delivery at a time." }, { property: "og:title", content: "About Us | Chartered Platinum Cargo" }, { property: "og:description", content: "Chartered Platinum Cargo moves the world forward, one delivery at a time." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: About,
});

function About() {
  return (
    <>
      <PageHero eyebrow="More than a delivery company" title="Moving the world forward, one delivery at a time." text="Dependable courier and logistics solutions for individuals, businesses and organisations." />
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 lg:grid-cols-2">
        <img src={ship} alt="Container ship at sea" width={1472} height={1104} className="rounded-sm" />
        <div className="space-y-5 text-muted-foreground">
          <p>Efficient operations. Secure handling. A shipping experience built around your needs.</p>
          <p>From collection to final delivery, we prioritise transparency, accountability and care — because what matters to you matters to us.</p>
          <div className="grid grid-cols-3 gap-4 pt-4 text-center">
            {["Reliability", "Efficiency", "Customer Satisfaction"].map((v) => (
              <div key={v} className="rounded-sm border border-border bg-card p-4 text-sm font-semibold text-foreground">{v}</div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
