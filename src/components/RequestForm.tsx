import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { SERVICES } from "@/lib/site";

const field = "h-11 w-full rounded-sm border border-input bg-card px-3 outline-hidden focus:ring-2 focus:ring-ring";

export function RequestForm({ kind }: { kind: "quote" | "contact" }) {
  const [sent, setSent] = useState(false);
  if (sent)
    return (
      <div className="rounded-sm border border-border bg-card p-10 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-accent" />
        <h3 className="mt-4 font-display text-3xl">Thank you</h3>
        <p className="mt-2 text-muted-foreground">Our team will be in touch within one business day.</p>
      </div>
    );
  return (
    <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} className="grid gap-4 rounded-sm border border-border bg-card p-8 sm:grid-cols-2">
      <label className="text-sm">Full name<input required className={field + " mt-1"} /></label>
      <label className="text-sm">Email<input required type="email" className={field + " mt-1"} /></label>
      {kind === "quote" ? (
        <>
          <label className="text-sm">Origin<input required className={field + " mt-1"} /></label>
          <label className="text-sm">Destination<input required className={field + " mt-1"} /></label>
          <label className="text-sm">Service
            <select className={field + " mt-1"}>{SERVICES.map((s) => <option key={s.title}>{s.title}</option>)}</select>
          </label>
          <label className="text-sm">Weight (kg)<input type="number" min="0" className={field + " mt-1"} /></label>
        </>
      ) : (
        <label className="text-sm sm:col-span-2">Subject<input className={field + " mt-1"} /></label>
      )}
      <label className="text-sm sm:col-span-2">{kind === "quote" ? "Shipment details" : "Message"}
        <textarea required rows={5} className="mt-1 w-full rounded-sm border border-input bg-card p-3 outline-hidden focus:ring-2 focus:ring-ring" />
      </label>
      <button type="submit" className="h-12 rounded-sm bg-primary font-semibold text-primary-foreground hover:bg-primary/90 sm:col-span-2">
        {kind === "quote" ? "Request a Quote" : "Send Message"}
      </button>
    </form>
  );
}
