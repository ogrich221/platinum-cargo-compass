import { createFileRoute } from "@tanstack/react-router";
import { PageHero } from "@/components/SiteChrome";
import { RequestForm } from "@/components/RequestForm";
import { CONTACT_EMAIL } from "@/lib/site";

export const Route = createFileRoute("/contact")({
  staticData: { sitemap: true },
  head: () => ({ meta: [{ title: "Contact | Chartered Platinum Cargo" }, { name: "description", content: "Get in touch with the Chartered Platinum Cargo team." }, { property: "og:title", content: "Contact | Chartered Platinum Cargo" }, { property: "og:description", content: "Get in touch with the Chartered Platinum Cargo team." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Contact,
});

function Contact() {
  return (
    <>
      <PageHero eyebrow="Contact" title="We're here to help." text="Questions about a shipment or a partnership? Send us a message." />
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-20">
        <div className="glass mb-6 rounded-md p-5 sm:p-8">
          <h2 className="font-display text-2xl">Email support</h2>
          <a href={`mailto:${CONTACT_EMAIL}`} className="mt-2 inline-block max-w-full break-all text-accent hover:underline">{CONTACT_EMAIL}</a>
        </div>
        <RequestForm kind="contact" />
      </section>
    </>
  );
}
