import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck, Globe2, Zap, Eye, Package, Headphones, CalendarCheck, Check } from "lucide-react";
import hero from "@/assets/hero.jpg";
import ship from "@/assets/ship.jpg";
import air from "@/assets/air.jpg";
import road from "@/assets/road.jpg";
import { Eyebrow, ImageBadge } from "@/components/SiteChrome";
import { TrackForm } from "@/components/TrackForm";
import { SERVICES } from "@/lib/site";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({ meta: [{ title: "Premium Courier & Freight | Chartered Platinum Cargo" }, { name: "description", content: "Chartered Platinum Cargo delivers parcels, documents and freight by sea, air and road — tracked, secure and on time." }, { property: "og:title", content: "Premium Courier & Freight | Chartered Platinum Cargo" }, { property: "og:description", content: "Chartered Platinum Cargo delivers parcels, documents and freight by sea, air and road — tracked, secure and on time." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Index,
});

const STEPS = [
  ["Book Your Shipment", "Tell us where it's going and what you're sending."],
  ["Parcel Collection", "Arrange a confirmed collection or approved drop-off."],
  ["Shipment in Transit", "Follow recorded updates as your parcel moves."],
  ["Successful Delivery", "Your shipment arrives with delivery confirmation."],
];
const WHY = [
  [ShieldCheck, "Reliable delivery", "Dependable shipping is at the heart of everything we do."],
  [Eye, "Full transparency", "Follow your shipment throughout its journey."],
  [Package, "Secure handling", "Responsible care for the things that matter."],
  [Globe2, "Flexible options", "The right solution for individuals and businesses."],
  [Headphones, "Dedicated support", "Assistance at every stage of your shipment."],
  [CalendarCheck, "Easy booking", "Simple shipment requests, without the complexity."],
] as const;
const MODES = [
  { img: ship, tag: "Across the water", title: "Ocean freight", text: "For larger consignments and commercial cargo — routes, handling requirements and documentation reviewed before acceptance.", points: ["Cargo requirements reviewed", "Secure packing guidance", "Route availability confirmed"] },
  { img: air, tag: "Beyond the horizon", title: "Air freight", text: "When distance and timing matter. Availability, customs paperwork and estimates confirmed for your specific journey.", points: ["Time-sensitive shipments", "Responsible cargo handling", "Clear documentation"] },
  { img: road, tag: "Over every mile", title: "Road freight", text: "Door-to-door transport across cities and borders, with scheduled collections and tracked delivery.", points: ["Scheduled collections", "Full and part loads", "Tracked to the door"] },
];

function Index() {
  return (
    <>
      <section className="relative overflow-hidden bg-ink text-ink-foreground">
        <img src={hero} alt="Silver cargo jet being loaded at night" fetchPriority="high" width={1792} height={1008} className="absolute inset-0 h-full w-full object-cover opacity-60" />
        <div className="absolute inset-0 bg-ink-fade" />
        <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-32 sm:px-6 md:pb-28 md:pt-44">
          <Eyebrow>Your cargo. Our charter.</Eyebrow>
          <h1 className="max-w-4xl font-display text-4xl font-semibold leading-[1.05] sm:text-5xl md:text-7xl">
            Delivering more than packages. <em className="text-platinum-sheen">Delivering trust.</em>
          </h1>
          <p className="mt-6 max-w-xl text-base sm:text-lg text-ink-foreground/75">
            From local parcels to international freight, Chartered Platinum Cargo moves what matters to you — securely, transparently and on time.
          </p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:gap-4">
            <Link to="/track" className="rounded-sm bg-accent px-7 py-3.5 text-center font-semibold text-accent-foreground hover:bg-accent/90">Track Your Shipment</Link>
            <Link to="/services" className="glass-dark rounded-sm px-7 py-3.5 text-center font-semibold hover:border-accent hover:text-accent">Explore our services</Link>
          </div>
          <div className="mt-14 flex flex-wrap gap-x-10 gap-y-3 text-sm text-ink-foreground/70">
            <span className="flex items-center gap-2"><Zap className="h-4 w-4 text-accent" />Fast & reliable</span>
            <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-accent" />Secure handling</span>
            <span className="flex items-center gap-2"><Globe2 className="h-4 w-4 text-accent" />Domestic & international</span>
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto -mt-14 max-w-5xl px-4 sm:px-6">
        <div className="glass rounded-md p-5 sm:p-8">
          <h2 className="font-display text-2xl font-semibold sm:text-3xl">Track your shipment</h2>
          <p className="mb-5 mt-1 text-muted-foreground">Real-time updates from collection to delivery.</p>
          <TrackForm />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div><Eyebrow>Solutions that go the extra mile</Eyebrow><h2 className="font-display text-3xl font-semibold sm:text-5xl">One partner. Every delivery.</h2></div>
          <Link to="/services" className="font-semibold text-primary hover:text-accent">View all services →</Link>
        </div>
        <div className="mt-12 grid gap-px sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
          {SERVICES.map((s, i) => (
            <div key={s.title} className="glass rounded-md p-6 transition-transform hover:-translate-y-1 sm:p-8">
              <span className="font-display text-4xl text-accent">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Eyebrow>Simple from start to finish</Eyebrow>
          <h2 className="font-display text-3xl font-semibold sm:text-5xl">Your shipment, in four steps.</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 md:grid-cols-4 md:gap-6">
            {STEPS.map(([t, d], i) => (
              <div key={t} className="glass rounded-md border-t-2 border-t-accent p-6">
                <span className="text-sm font-semibold text-muted-foreground">STEP {i + 1}</span>
                <h3 className="mt-2 text-lg font-semibold">{t}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
        <Eyebrow>By sea. By air. By road.</Eyebrow>
        <h2 className="font-display text-3xl font-semibold sm:text-5xl">More ways to move. One commitment to safety.</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {MODES.map((m) => (
            <article key={m.title} className="glass overflow-hidden rounded-md">
              <div className="relative">
              <img src={m.img} alt={m.title} loading="lazy" width={1472} height={1104} className="aspect-[4/3] w-full object-cover" />
              <ImageBadge />
              </div>
              <div className="p-7">
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">{m.tag}</p>
                <h3 className="mt-2 font-display text-3xl font-semibold">{m.title}</h3>
                <p className="mt-3 text-sm text-muted-foreground">{m.text}</p>
                <ul className="mt-4 space-y-1.5 text-sm">{m.points.map((p) => <li key={p} className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-accent" />{p}</li>)}</ul>
                <Link to="/quote" className="mt-6 inline-block font-semibold text-primary hover:text-accent">Enquire about {m.title.toLowerCase()} →</Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-ink py-16 text-ink-foreground sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Eyebrow>Confidence in every connection</Eyebrow>
          <h2 className="font-display text-3xl font-semibold sm:text-5xl">Why customers trust Platinum.</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {WHY.map(([Icon, t, d]) => (
              <div key={t} className="glass-dark rounded-md p-6">
                <Icon className="h-7 w-7 text-accent" />
                <h3 className="mt-4 text-lg font-semibold">{t}</h3>
                <p className="mt-2 text-sm text-ink-foreground/65">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 text-center">
        <Eyebrow>Built for your business</Eyebrow>
        <h2 className="mx-auto max-w-3xl font-display text-3xl font-semibold sm:text-5xl">Logistics that keep your business moving.</h2>
        <p className="mx-auto mt-4 max-w-xl text-muted-foreground">Corporate parcel delivery, bulk shipping and business logistics support — designed around your operations.</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row sm:gap-4">
          <Link to="/quote" className="rounded-sm bg-primary px-7 py-3.5 font-semibold text-primary-foreground">Get a Quote</Link>
          <Link to="/contact" className="glass rounded-sm px-7 py-3.5 font-semibold text-primary">Contact Us</Link>
        </div>
      </section>
    </>
  );
}
