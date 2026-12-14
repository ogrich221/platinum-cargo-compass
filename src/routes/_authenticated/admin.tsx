import { createFileRoute, Link, useNavigate, useRouter } from '@tanstack/react-router';
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useState } from 'react';
import { Package, Truck, CheckCircle, PauseCircle, Plus, LogOut, Search, MapPin, Route as RouteIcon, Clock, ExternalLink, Home, X, Trash2, Copy, Gauge } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { createShipment, deleteShipment, getDashboard, updateTracking } from '@/lib/shipments.functions';
import { displayProgress, shipmentInput, STATUSES, updateInput } from '@/lib/shipments';
import { SERVICES } from '@/lib/site';
import bg from '@/assets/hero.jpg';

const options = () => queryOptions({ queryKey: ['admin-shipments'], queryFn: () => getDashboard() });
export const Route = createFileRoute('/_authenticated/admin')({ loader: ({ context }) => context.queryClient.ensureQueryData(options()), head: () => ({ meta: [{ title: 'Shipment Dashboard | Chartered Platinum Cargo' }, { name: 'description', content: 'Manage shipments and tracking updates.' }, { name: 'robots', content: 'noindex' }] }), errorComponent: ({ reset }) => { const router = useRouter(); return <section className="mx-auto max-w-xl px-4 py-40"><p>Unable to load the dashboard.</p><Button onClick={() => { router.invalidate(); reset(); }}>Try again</Button></section>; }, notFoundComponent: () => <p>Dashboard not found.</p>, component: Admin });

const field = 'mt-1 h-11 w-full rounded-sm border bg-background/60 px-3 text-sm';
const localNow = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };

function Admin() {
  const { data } = useSuspenseQuery(options());
  const cache = useQueryClient(); const navigate = useNavigate();
  const [adding, setAdding] = useState(false); const [newNumber, setNewNumber] = useState('');
  const [selected, setSelected] = useState<string | null>(null); const [message, setMessage] = useState('');
  const [query, setQuery] = useState(''); const [filter, setFilter] = useState('All');
  const [pct, setPct] = useState(0); const [confirmDel, setConfirmDel] = useState(false);
  const remove = useServerFn(deleteShipment);
  const del = useMutation({ mutationFn: remove, onSuccess: () => { refresh(); setSelected(null); setConfirmDel(false); setMessage('Shipment deleted.'); } });
  const save = useServerFn(createShipment); const update = useServerFn(updateTracking);
  const refresh = () => { cache.invalidateQueries({ queryKey: ['admin-shipments'] }); cache.invalidateQueries({ queryKey: ['tracking'] }); };
  const create = useMutation({ mutationFn: save, onSuccess: () => { refresh(); setAdding(false); setMessage('Shipment created. Share its tracking number with the customer.'); } });
  const change = useMutation({ mutationFn: update, onSuccess: () => { refresh(); setSelected(null); setMessage('Tracking update saved. Customers can now see it.'); } });
  async function signOut() { await cache.cancelQueries(); cache.clear(); await supabase.auth.signOut(); await navigate({ to: '/auth', replace: true }); }
  const active = data.shipments.find((s) => s.id === selected);
  const list = data.shipments.filter((s) => (filter === 'All' || s.status === filter) && `${s.number} ${s.origin} ${s.destination} ${s.current_location}`.toLowerCase().includes(query.toLowerCase()));
  const open = (s: (typeof data.shipments)[number]) => { setSelected(s.id); setPct(displayProgress(s)); setConfirmDel(false); del.reset(); change.reset(); setMessage(''); };

  return (
    <div className="relative min-h-screen"><div aria-hidden className="fixed inset-0 -z-10 bg-cover bg-center" style={{ backgroundImage: `url(${bg})` }} /><div aria-hidden className="fixed inset-0 -z-10 bg-background/70 backdrop-blur-sm" />
      <header className="sticky top-0 z-30 glass-dark border-x-0 border-t-0 text-ink-foreground">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="min-w-0"><p className="notranslate truncate font-display text-lg font-semibold" translate="no">Chartered <span className="text-accent">Platinum</span> Cargo</p><p className="text-xs text-ink-foreground/60">Admin dashboard</p></div>
          <div className="flex shrink-0 items-center gap-2">
            <Button variant="ghost" size="sm" asChild className="text-ink-foreground hover:bg-ink-foreground/10 hover:text-accent"><Link to="/"><Home />View website</Link></Button>
            <Button variant="outline" size="sm" onClick={signOut} className="border-ink-foreground/30 bg-transparent text-ink-foreground hover:bg-ink-foreground/10"><LogOut />Sign out</Button>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <h1 className="font-display text-3xl font-semibold sm:text-4xl">{data.name ? `Welcome, ${data.name}` : 'Shipment command centre'}</h1>
        <p className="mt-1 text-sm text-muted-foreground">Add shipments and update what your customers see when they track.</p>
        {!data.admin ? <div className="mt-8 glass rounded-md p-8"><h2 className="font-display text-2xl">Administrator approval required</h2><p className="mt-3">You are signed in, but this account cannot manage shipments.</p></div> : <>
          <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-5">
            {[{ label: 'All shipments', value: data.shipments.length, icon: Package }, { label: 'In transit', value: data.shipments.filter((s) => s.status === 'In transit' || s.status === 'Out for delivery').length, icon: Truck }, { label: 'Delivered', value: data.shipments.filter((s) => s.status === 'Delivered').length, icon: CheckCircle }, { label: 'On hold', value: data.shipments.filter((s) => s.status === 'On hold').length, icon: PauseCircle }, { label: 'Average progress', value: `${data.shipments.length ? Math.round(data.shipments.reduce((t, s) => t + displayProgress(s), 0) / data.shipments.length) : 0}%`, icon: Gauge }].map((i) => <div key={i.label} className="glass rounded-md p-5"><i.icon className="mb-3 h-5 w-5 text-accent" /><p className="font-display text-3xl">{i.value}</p><p className="text-sm text-muted-foreground">{i.label}</p></div>)}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <div className="relative min-w-0 flex-1 basis-64"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search number, city or location" aria-label="Search shipments" className="h-11 w-full rounded-sm border bg-background/60 pl-9 pr-3 text-sm" /></div>
            <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter by status" className="h-11 rounded-sm border bg-background/60 px-3 text-sm"><option>All</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
            <Button className="h-11" onClick={() => { if (!adding) setNewNumber(`CPC-${crypto.randomUUID().replaceAll('-', '').slice(0, 16).toUpperCase()}`); setAdding(!adding); setMessage(''); }}><Plus />{adding ? 'Cancel' : 'Add shipment'}</Button>
          </div>
          <p role="status" className="mt-3 text-sm text-primary">{message}</p>

          {adding && <form className="mt-4 grid gap-4 glass rounded-md p-5 sm:grid-cols-2 sm:p-6" onSubmit={(e) => { e.preventDefault(); const r = shipmentInput.safeParse(Object.fromEntries(new FormData(e.currentTarget))); if (!r.success) { setMessage(r.error.issues[0]?.message ?? 'Check the shipment details.'); return; } create.mutate({ data: r.data }); }}>
            <h2 className="font-display text-2xl sm:col-span-2">New shipment</h2>
            <label className="text-sm">Tracking number<input name="number" aria-label="Tracking number" required defaultValue={newNumber} minLength={12} maxLength={64} className={field} /></label>
            <label className="text-sm">Service<select name="service" className={field}>{SERVICES.map((s) => <option key={s.title}>{s.title}</option>)}</select></label>
            <label className="text-sm">Origin city / country<input name="origin" required maxLength={200} className={field} /></label>
            <label className="text-sm">Destination city / country<input name="destination" required maxLength={200} className={field} /></label>
            <label className="text-sm">Estimated delivery<input name="eta" type="date" className={field} /></label>
            <div className="flex items-end"><Button className="h-11" disabled={create.isPending}>{create.isPending ? 'Saving…' : 'Save shipment'}</Button></div>
            {create.error && <p role="alert" className="text-destructive sm:col-span-2">{create.error.message}</p>}
          </form>}

          <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
            <div className="space-y-3">
              {list.length === 0 && <div className="glass rounded-md p-10 text-center"><Package className="mx-auto mb-3 h-8 w-8 text-muted-foreground" /><p className="font-display text-xl">{data.shipments.length ? 'No shipments match' : 'No shipments yet'}</p></div>}
              {list.map((s) => { const p = displayProgress(s); return (
                <button key={s.id} type="button" onClick={() => open(s)} className={`block w-full glass rounded-md p-4 text-left transition hover:border-accent ${selected === s.id ? 'border-accent ring-2 ring-accent/30' : ''}`}>
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3"><p className="truncate font-semibold">{s.number}</p><span className="rounded-sm bg-secondary px-2 py-0.5 text-xs">{s.status}</span></div>
                  <p className="mt-1 text-sm">{s.origin} → {s.destination}</p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{s.current_location || 'No location yet'}</span>{s.distance_km != null && <span className="inline-flex items-center gap-1"><RouteIcon className="h-3 w-3" />{s.distance_left_km ?? s.distance_km} of {s.distance_km} km left</span>}<span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{new Date(s.updated_at).toLocaleString()}</span></div>
                  <div className="mt-3 flex items-center gap-2"><div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary"><div className="h-full bg-primary" style={{ width: `${p}%` }} /></div><span className="text-xs font-semibold">{p}%</span></div>
                </button>); })}
              <p className="text-xs text-muted-foreground">Showing up to the latest 100 shipments.</p>
            </div>

            <aside className="lg:sticky lg:top-20 lg:self-start">
              {!active ? <div className="glass rounded-md border-dashed p-8 text-center text-sm text-muted-foreground">Select a shipment to edit its status, percentage, distance, location, date and time.</div> :
              <div className="glass rounded-md p-5">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2"><div className="min-w-0"><p className="text-xs text-muted-foreground">Editing</p><h2 className="truncate font-semibold">{active.number}</h2><button type="button" onClick={() => { navigator.clipboard.writeText(active.number); setMessage('Tracking number copied.'); }} className="mt-1 inline-flex items-center gap-1 text-xs text-primary hover:underline"><Copy className="h-3 w-3" />Copy number</button></div><button type="button" aria-label="Close editor" onClick={() => setSelected(null)} className="p-1"><X className="h-4 w-4" /></button></div>
                <form key={active.id} className="mt-4 grid grid-cols-2 gap-3" onSubmit={(e) => { e.preventDefault(); const r = updateInput.safeParse({ ...Object.fromEntries(new FormData(e.currentTarget)), id: active.id }); if (!r.success) { setMessage(r.error.issues[0]?.message ?? 'Check the update.'); return; } change.mutate({ data: r.data }); }}>
                  <label className="col-span-2 text-sm">Shipment status<select name="status" defaultValue={active.status} className={field}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
                  <label className="col-span-2 text-sm">Delivery progress: <strong>{pct}%</strong>
                    <div className="mt-1 flex items-center gap-3"><input type="range" min={0} max={100} value={pct} onChange={(e) => setPct(Number(e.target.value))} aria-label="Progress slider" className="flex-1 accent-[var(--primary)]" /><input name="progress" type="number" min={0} max={100} value={pct} onChange={(e) => setPct(Math.max(0, Math.min(100, Number(e.target.value))))} aria-label="Progress percentage" className="h-11 w-20 rounded-sm border bg-background/60 px-2 text-sm" /></div></label>
                  <label className="text-sm">Total distance (km)<input name="distance" type="number" min={0} step="any" defaultValue={active.distance_km ?? ''} className={field} /></label>
                  <label className="text-sm">Distance left (km)<input name="distanceLeft" type="number" min={0} step="any" defaultValue={active.distance_left_km ?? ''} className={field} /></label>
                  <label className="col-span-2 text-sm">Current location<input name="location" required maxLength={200} defaultValue={active.current_location} placeholder="e.g. Port of Rotterdam" className={field} /></label>
                  <label className="text-sm">Update date & time<input name="occurredAt" type="datetime-local" defaultValue={localNow()} className={field} /></label>
                  <label className="text-sm">Estimated delivery<input name="eta" type="date" defaultValue={active.eta ?? ''} className={field} /></label>
                  <label className="col-span-2 text-sm">Customer-visible note<textarea name="note" maxLength={500} className="mt-1 min-h-20 w-full rounded-sm border bg-background/60 p-3 text-sm" /></label>
                  <div className="col-span-2 flex flex-wrap gap-2"><Button disabled={change.isPending}>{change.isPending ? 'Saving…' : 'Save update'}</Button><Button variant="ghost" asChild><Link to="/track" search={{ n: active.number }}><ExternalLink />Customer view</Link></Button></div>
                  {change.error && <p role="alert" className="col-span-2 text-sm text-destructive">{change.error.message}</p>}
                </form>
                <div className="mt-5 rounded-sm border border-destructive/30 bg-destructive/5 p-3">{!confirmDel ? <Button type="button" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setConfirmDel(true)}><Trash2 />Delete shipment</Button> : <div className="space-y-2"><p className="text-sm">Delete <strong className="break-all">{active.number}</strong> and its tracking history? Customers will no longer find it. This cannot be undone.</p><div className="flex gap-2"><Button type="button" variant="destructive" disabled={del.isPending} onClick={() => del.mutate({ data: { id: active.id } })}>{del.isPending ? 'Deleting…' : 'Yes, delete'}</Button><Button type="button" variant="outline" onClick={() => setConfirmDel(false)}>Cancel</Button></div>{del.error && <p role="alert" className="text-sm text-destructive">{del.error.message}</p>}</div>}</div>
                <h3 className="mb-2 mt-6 text-sm font-semibold">Tracking history</h3>
                <ol className="max-h-72 space-y-3 overflow-auto">{data.events.filter((e) => e.shipment_id === active.id).map((e) => <li key={e.id} className="border-l-2 border-accent pl-3 text-sm"><p className="font-semibold">{e.status}</p><p className="text-xs">{e.location} · {new Date(e.occurred_at).toLocaleString()}</p>{e.note && <p className="text-xs text-muted-foreground">{e.note}</p>}</li>)}</ol>
              </div>}
            </aside>
          </div>
        </>}
      </div>
    </div>
  );
}
