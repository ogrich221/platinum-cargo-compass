import { Link, useRouter, useCanGoBack } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Menu, X, ArrowLeft, ArrowRight, Home } from "lucide-react";
import { BRAND } from "@/lib/site";
import { LanguageSelector } from "./LanguageSelector";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/services", label: "Services" },
  { to: "/track", label: "Track" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
] as const;

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-3">
      <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" aria-hidden>
        <rect width="32" height="32" rx="4" className="fill-primary" />
        <path d="M8 22 L16 8 L24 22 Z" className="fill-accent" />
        <path d="M12 22 L16 15 L20 22 Z" className="fill-primary" />
      </svg>
      <span translate="no" className="notranslate font-display text-lg sm:text-xl font-semibold leading-none tracking-wide">
        Chartered <span className="text-accent">Platinum</span> Cargo
      </span>
    </Link>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const router = useRouter();
  useEffect(() => { supabase.auth.getUser().then(({ data }) => setSignedIn(!!data.user)); }, [router.state.location.href]);
  return (
    <header className="fixed inset-x-0 top-0 z-40 glass-dark border-x-0 border-t-0 text-ink-foreground">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 sm:py-4">
        <div className="flex min-w-0 items-center gap-3"><LanguageSelector /><div className="hidden sm:block"><Logo /></div><div className="sm:hidden"><MiniLogo /></div></div>
        <nav className="hidden items-center gap-5 lg:flex">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className="text-sm tracking-wide text-ink-foreground/75 transition-colors hover:text-accent"
              activeProps={{ className: "text-accent" }}
              activeOptions={{ exact: true }}
            >
              {n.label}
            </Link>
          ))}
          <Link to={signedIn ? "/admin" : "/auth"} className="text-sm text-ink-foreground/75 hover:text-accent">{signedIn ? "Dashboard" : "Admin sign in"}</Link>
          <Link to="/quote" className="rounded-sm bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground hover:bg-accent/90">
            Get a Quote
          </Link>
        </nav>
        <button className="p-2 lg:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu">
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <nav className="flex flex-col gap-1 border-t border-ink-foreground/10 px-4 py-3 lg:hidden">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} onClick={() => setOpen(false)} className="rounded-sm px-2 py-3 hover:bg-ink-foreground/10">{n.label}</Link>
          ))}
          <Link to={signedIn ? "/admin" : "/auth"} onClick={() => setOpen(false)} className="rounded-sm px-2 py-3">{signedIn ? "Dashboard" : "Admin sign in"}</Link>
          <Link to="/quote" onClick={() => setOpen(false)} className="rounded-sm px-2 py-3 text-accent">Get a Quote</Link>
        </nav>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="bg-ink text-ink-foreground/70">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 sm:py-16 sm:grid-cols-2 md:grid-cols-4">
        <div className="sm:col-span-2">
          <Logo />
          <p className="mt-4 max-w-sm text-sm">Premium courier, freight and logistics — by sea, by air and by road, handled with care at every step.</p>
        </div>
        <div>
          <h4 className="mb-3 text-xs uppercase tracking-[0.2em] text-accent">Company</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/about">About us</Link></li>
            <li><Link to="/services">Services</Link></li>
            <li><Link to="/contact">Contact</Link></li>
            <li><Link to="/admin">Admin dashboard</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-xs uppercase tracking-[0.2em] text-accent">Shipping</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/track">Track a shipment</Link></li>
            <li><Link to="/quote">Request a quote</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-ink-foreground/10 py-6 text-center text-xs">© 2026 {BRAND}. All rights reserved.</div>
    </footer>
  );
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="mb-3 text-xs font-semibold uppercase tracking-[0.3em] text-accent">{children}</p>;
}

export function PageHero({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) {
  return (
    <section className="bg-ink text-ink-foreground">
      <div className="mx-auto max-w-7xl px-4 pb-14 pt-32 sm:px-6 sm:pb-20 sm:pt-40">
        <PageNav title={eyebrow} />
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="font-display text-4xl font-semibold sm:text-5xl md:text-6xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-ink-foreground/70">{text}</p>
      </div>
    </section>
  );
}

export function ImageBadge() {
  return (
    <div className="glass-dark absolute bottom-3 left-3 flex items-center gap-2 rounded-sm px-3 py-1.5 text-ink-foreground">
      <svg viewBox="0 0 32 32" className="h-5 w-5" aria-hidden>
        <rect width="32" height="32" rx="4" className="fill-primary" />
        <path d="M8 22 L16 8 L24 22 Z" className="fill-accent" />
        <path d="M12 22 L16 15 L20 22 Z" className="fill-primary" />
      </svg>
      <span className="font-display text-sm font-semibold tracking-wide">Chartered Platinum Cargo</span>
    </div>
  );
}

function PageNav({ title }: { title: string }) {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const btn = "glass-dark inline-flex h-9 items-center gap-1.5 rounded-sm px-3 text-sm hover:text-accent disabled:opacity-40";
  return (
    <div className="mb-8 flex flex-wrap items-center gap-2">
      <button type="button" className={btn} onClick={() => (canGoBack ? router.history.back() : router.navigate({ to: "/" }))}>
        <ArrowLeft className="h-4 w-4" /> Back
      </button>
      <button type="button" className={btn} onClick={() => router.history.forward()} aria-label="Forward">
        Forward <ArrowRight className="h-4 w-4" />
      </button>
      <nav aria-label="Breadcrumb" className="ml-1 flex min-w-0 items-center gap-2 text-sm text-ink-foreground/60">
        <Link to="/" className="inline-flex items-center gap-1 hover:text-accent"><Home className="h-3.5 w-3.5" />Home</Link>
        <span>/</span>
        <span className="truncate text-ink-foreground">{title}</span>
      </nav>
    </div>
  );
}

function MiniLogo() {
  return (
    <Link to="/" aria-label="Chartered Platinum Cargo home" className="notranslate font-display text-lg font-semibold" translate="no">
      CP<span className="text-accent">C</span>
    </Link>
  );
}
