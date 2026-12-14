import { createFileRoute, Link, useNavigate, useRouter } from '@tanstack/react-router';
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Package,
  Truck,
  CheckCircle,
  PauseCircle,
  Plus,
  LogOut,
  Search,
  MapPin,
  Route as RouteIcon,
  Clock,
  ExternalLink,
  Home,
  X,
  AlertTriangle,
  Copy,
  Check,
  Download,
  RefreshCw,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  LayoutGrid,
  Table as TableIcon,
  Pencil,
  Activity,
  Map as MapIcon,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TrackingMapPanel } from '@/components/TrackingMapPanel';
import { calculateRouteMetrics } from '@/lib/geo';
import { supabase } from '@/integrations/supabase/client';
import { createShipment, deleteShipment, getDashboard, updateShipmentDetails, updateTracking } from '@/lib/shipments.functions';
import {
  displayProgress,
  generateTrackingCode,
  isShipmentOverdue,
  shipmentDetailsInput,
  shipmentInput,
  shipmentProgress,
  shipmentsToCsv,
  STATUSES,
  updateInput,
} from '@/lib/shipments';
import { SERVICES } from '@/lib/site';

const options = () => queryOptions({ queryKey: ['admin-shipments'], queryFn: () => getDashboard() });

export const Route = createFileRoute('/_authenticated/admin')({
  staticData: { sitemap: false },
  loader: ({ context }) => context.queryClient.ensureQueryData(options()),
  head: () => ({
    meta: [
      { title: 'Shipment Dashboard | Chartered Platinum Cargo' },
      { name: 'description', content: 'Manage shipments and tracking updates.' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  errorComponent: ({ reset }) => {
    const router = useRouter();
    return (
      <section className="mx-auto max-w-xl px-4 py-40">
        <p>Unable to load the dashboard.</p>
        <Button
          onClick={() => {
            router.invalidate();
            reset();
          }}
        >
          Try again
        </Button>
      </section>
    );
  },
  notFoundComponent: () => <p>Dashboard not found.</p>,
  component: Admin,
});

const field = 'mt-1 h-11 w-full rounded-sm border bg-background px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary';
const localNow = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

type SortKey = 'number' | 'route' | 'status' | 'progress' | 'eta' | 'updated_at';
type SortDir = 'ascending' | 'descending';
type InspectorTab = 'update' | 'details' | 'map';

const STATUS_BADGE: Record<string, string> = {
  'Shipment created': 'bg-secondary text-secondary-foreground',
  Collected: 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200',
  'In transit': 'bg-indigo-100 text-indigo-900 dark:bg-indigo-950 dark:text-indigo-200',
  'Out for delivery': 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  Delivered: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200',
  'On hold': 'bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200',
};

const STATUS_BAR_COLOR: Record<string, string> = {
  'Shipment created': 'bg-slate-400',
  Collected: 'bg-sky-500',
  'In transit': 'bg-indigo-600',
  'Out for delivery': 'bg-amber-500',
  Delivered: 'bg-emerald-600',
  'On hold': 'bg-rose-600',
};

function Admin() {
  const { data, isFetching } = useSuspenseQuery(options());
  const cache = useQueryClient();
  const navigate = useNavigate();

  const [newService, setNewService] = useState(SERVICES[0]?.title ?? 'Domestic Courier Delivery');
  const [newNumber, setNewNumber] = useState(() => generateTrackingCode(SERVICES[0]?.title));
  const [newOrigin, setNewOrigin] = useState('');
  const [newDestination, setNewDestination] = useState('');
  const [newDistance, setNewDistance] = useState('');
  const [calculatingNewDist, setCalculatingNewDist] = useState(false);

  const [selected, setSelected] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('update');
  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [serviceFilter, setServiceFilter] = useState('All');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [sortKey, setSortKey] = useState<SortKey>('updated_at');
  const [sortDir, setSortDir] = useState<SortDir>('descending');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [editStatus, setEditStatus] = useState<string>('Shipment created');
  const [editLocation, setEditLocation] = useState('');
  const [pct, setPct] = useState(0);
  const [totalDist, setTotalDist] = useState('');
  const [leftDist, setLeftDist] = useState('');
  const [calculatingEditDist, setCalculatingEditDist] = useState(false);
  const [createFormError, setCreateFormError] = useState('');
  const [updateFormError, setUpdateFormError] = useState('');
  const [detailsFormError, setDetailsFormError] = useState('');

  const createDialogRef = useRef<HTMLDialogElement>(null);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);
  const tableCaptionId = useId();
  const createTitleId = useId();
  const deleteTitleId = useId();

  const save = useServerFn(createShipment);
  const update = useServerFn(updateTracking);
  const updateDetails = useServerFn(updateShipmentDetails);
  const remove = useServerFn(deleteShipment);

  const refresh = () => {
    cache.invalidateQueries({ queryKey: ['admin-shipments'] });
    cache.invalidateQueries({ queryKey: ['tracking'] });
  };

  const create = useMutation({
    mutationFn: save,
    onSuccess: (created) => {
      refresh();
      createDialogRef.current?.close();
      setErrorMessage('');
      setMessage('Shipment created. Share its tracking number with the customer.');
      if (created?.id) {
        setSelected(created.id);
      }
    },
  });

  const change = useMutation({
    mutationFn: update,
    onSuccess: () => {
      refresh();
      setErrorMessage('');
      setMessage('Tracking update saved. Customers can now see it.');
    },
  });

  const editMeta = useMutation({
    mutationFn: updateDetails,
    onSuccess: () => {
      refresh();
      setErrorMessage('');
      setMessage('Shipment details updated.');
    },
  });

  const destroy = useMutation({
    mutationFn: remove,
    onSuccess: () => {
      refresh();
      deleteDialogRef.current?.close();
      setSelected(null);
      setErrorMessage('');
      setMessage('Shipment permanently deleted.');
    },
  });

  async function signOut() {
    await cache.cancelQueries();
    cache.clear();
    await supabase.auth.signOut();
    await navigate({ to: '/auth', replace: true });
  }

  const active = useMemo(() => data.shipments.find((s) => s.id === selected) ?? null, [data.shipments, selected]);

  useEffect(() => {
    if (!active) return;
    setEditStatus(active.status);
    setEditLocation(active.current_location);
    setPct(displayProgress(active));
    setTotalDist(active.distance_km != null ? String(active.distance_km) : '');
    setLeftDist(active.distance_left_km != null ? String(active.distance_left_km) : '');
  }, [active]);

  // Auto-calculate total distance (km) in New Shipment modal when origin & destination are entered.
  useEffect(() => {
    const orig = newOrigin.trim();
    const dest = newDestination.trim();
    if (orig.length < 2 || dest.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setCalculatingNewDist(true);
      calculateRouteMetrics(orig, dest, undefined, controller.signal)
        .then((metrics) => {
          if (controller.signal.aborted || !metrics) return;
          setNewDistance(String(metrics.totalKm));
        })
        .finally(() => {
          if (!controller.signal.aborted) setCalculatingNewDist(false);
        });
    }, 400);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [newOrigin, newDestination]);

  // Auto-calculate remaining km & progress bar when admin updates current location in Inspector.
  useEffect(() => {
    if (!active) return;
    const loc = editLocation.trim();
    if (loc.length < 2 || loc === active.current_location.trim()) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setCalculatingEditDist(true);
      calculateRouteMetrics(active.origin, active.destination, loc, controller.signal)
        .then((metrics) => {
          if (controller.signal.aborted || !metrics) return;
          const totalNum = totalDist ? Number(totalDist) : metrics.totalKm;
          const effectiveTotal = Number.isFinite(totalNum) && totalNum > 0 ? totalNum : metrics.totalKm;
          const clampedLeft = Math.min(effectiveTotal, metrics.leftKm);
          if (!totalDist) setTotalDist(String(effectiveTotal));
          setLeftDist(String(clampedLeft));
          if (editStatus !== 'Delivered') {
            setPct(Math.max(0, Math.min(100, Math.round(((effectiveTotal - clampedLeft) / effectiveTotal) * 100))));
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setCalculatingEditDist(false);
        });
    }, 450);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [editLocation, active, totalDist, editStatus]);

  const open = (s: (typeof data.shipments)[number], tab: InspectorTab = 'update') => {
    setSelected(s.id);
    setInspectorTab(tab);
    setEditStatus(s.status);
    setEditLocation(s.current_location);
    setPct(displayProgress(s));
    setTotalDist(s.distance_km != null ? String(s.distance_km) : '');
    setLeftDist(s.distance_left_km != null ? String(s.distance_left_km) : '');
    change.reset();
    editMeta.reset();
    destroy.reset();
    setErrorMessage('');
    setUpdateFormError('');
    setDetailsFormError('');
    setMessage('');
  };

  const openCreateModal = () => {
    setNewNumber(generateTrackingCode(newService));
    setNewOrigin('');
    setNewDestination('');
    setNewDistance('');
    create.reset();
    setErrorMessage('');
    setCreateFormError('');
    createDialogRef.current?.showModal();
  };

  const copyText = async (text: string, id: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setMessage(`${label} copied to clipboard.`);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      setMessage(`Could not copy automatically: ${text}`);
    }
  };

  const stats = useMemo(() => {
    const total = data.shipments.length;
    const inTransit = data.shipments.filter((s) => s.status === 'In transit' || s.status === 'Out for delivery').length;
    const delivered = data.shipments.filter((s) => s.status === 'Delivered').length;
    const onHold = data.shipments.filter((s) => s.status === 'On hold').length;
    const overdue = data.shipments.filter((s) => isShipmentOverdue(s)).length;
    const deliveryRate = total > 0 ? Math.round((delivered / total) * 100) : 0;
    const byStatus = STATUSES.map((st) => ({
      status: st,
      count: data.shipments.filter((s) => s.status === st).length,
    }));
    return { total, inTransit, delivered, onHold, overdue, deliveryRate, byStatus };
  }, [data.shipments]);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = data.shipments.filter((s) => {
      if (filter === 'Active') {
        if (s.status !== 'In transit' && s.status !== 'Out for delivery') return false;
      } else if (filter === 'Overdue') {
        if (!isShipmentOverdue(s)) return false;
      } else if (filter !== 'All' && s.status !== filter) {
        return false;
      }
      if (serviceFilter !== 'All' && s.service !== serviceFilter) return false;
      if (!q) return true;
      return `${s.number} ${s.origin} ${s.destination} ${s.current_location} ${s.service}`.toLowerCase().includes(q);
    });

    const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
    const factor = sortDir === 'ascending' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      switch (sortKey) {
        case 'number':
          return factor * collator.compare(a.number, b.number);
        case 'route':
          return factor * collator.compare(`${a.origin} ${a.destination}`, `${b.origin} ${b.destination}`);
        case 'status':
          return factor * collator.compare(a.status, b.status);
        case 'progress':
          return factor * (displayProgress(a) - displayProgress(b));
        case 'eta':
          return factor * collator.compare(a.eta ?? '9999-99-99', b.eta ?? '9999-99-99');
        case 'updated_at':
        default:
          return factor * (new Date(a.updated_at).getTime() - new Date(b.updated_at).getTime());
      }
    });
  }, [data.shipments, filter, serviceFilter, query, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'ascending' ? 'descending' : 'ascending'));
    } else {
      setSortKey(key);
      setSortDir(key === 'updated_at' ? 'descending' : 'ascending');
    }
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="h-3.5 w-3.5 opacity-45" aria-hidden="true" />;
    return sortDir === 'ascending' ? (
      <ArrowUp className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
    );
  };

  const exportCsv = () => {
    const csv = shipmentsToCsv(list);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `shipments-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setMessage(`Exported ${list.length} shipment${list.length === 1 ? '' : 's'} to CSV.`);
  };

  const applyStatusPreset = (status: string) => {
    setEditStatus(status);
    setPct(shipmentProgress(status));
    if (status === 'Delivered') {
      setLeftDist('0');
    }
  };

  const autoCalcProgressFromDistance = () => {
    const t = Number(totalDist);
    const l = Number(leftDist);
    if (!Number.isFinite(t) || t <= 0 || !Number.isFinite(l) || l < 0 || l > t) {
      setErrorMessage('Enter valid Total distance (> 0) and Distance left (<= Total) to auto-calculate.');
      return;
    }
    setErrorMessage('');
    setPct(Math.round(((t - l) / t) * 100));
  };

  const activeEvents = useMemo(
    () => (active ? data.events.filter((e) => e.shipment_id === active.id) : []),
    [data.events, active],
  );

  const shipmentById = useMemo(() => new Map(data.shipments.map((s) => [s.id, s])), [data.shipments]);

  return (
    <div className="min-h-screen bg-secondary/40">
      <header className="sticky top-0 z-30 border-b bg-ink text-ink-foreground">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <p className="notranslate truncate font-display text-lg font-semibold" translate="no">
              Chartered <span className="text-accent">Platinum</span> Cargo
            </p>
            <p className="text-xs text-ink-foreground/60">Operations &amp; Tracking Command Centre</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={refresh}
              disabled={isFetching}
              className="text-ink-foreground hover:bg-ink-foreground/10 hover:text-accent"
              aria-label="Refresh dashboard data"
            >
              <RefreshCw className={isFetching ? 'animate-spin' : ''} aria-hidden="true" />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            <Button variant="ghost" size="sm" asChild className="text-ink-foreground hover:bg-ink-foreground/10 hover:text-accent">
              <Link to="/">
                <Home aria-hidden="true" />
                <span className="hidden sm:inline">View website</span>
              </Link>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={signOut}
              className="border-ink-foreground/30 bg-transparent text-ink-foreground hover:bg-ink-foreground/10"
            >
              <LogOut aria-hidden="true" />
              <span>Sign out</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-semibold sm:text-4xl">
              {data.name ? `Welcome, ${data.name}` : 'Shipment command centre'}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage consignments, dispatch status updates, inspect live routes, and export operations reports.
            </p>
          </div>
          {data.admin && (
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" className="h-10" onClick={exportCsv} disabled={list.length === 0}>
                <Download aria-hidden="true" />
                Export CSV
              </Button>
              <Button className="h-10" onClick={openCreateModal}>
                <Plus aria-hidden="true" />
                New shipment
              </Button>
            </div>
          )}
        </div>

        {!data.admin ? (
          <div className="mt-8 rounded-md border bg-card p-8">
            <h2 className="font-display text-2xl">Administrator approval required</h2>
            <p className="mt-3 text-sm text-muted-foreground">
              You are signed in, but this account does not have administrator privileges to manage shipments.
            </p>
          </div>
        ) : (
          <>
            {/* KPI Strip */}
            <section aria-label="Operations summary" className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              <button
                type="button"
                onClick={() => setFilter('All')}
                className={`rounded-md border bg-card p-4 text-left transition hover:border-accent ${filter === 'All' ? 'ring-1 ring-accent' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <Package className="h-5 w-5 text-accent" aria-hidden="true" />
                  <span className="text-[11px] uppercase tracking-wider text-muted-foreground">Total</span>
                </div>
                <p className="mt-2 font-display text-3xl font-semibold">{stats.total}</p>
                <p className="text-xs text-muted-foreground">All shipments</p>
              </button>

              <button
                type="button"
                onClick={() => setFilter('Active')}
                className={`rounded-md border bg-card p-4 text-left transition hover:border-accent ${filter === 'Active' ? 'ring-1 ring-accent' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <Truck className="h-5 w-5 text-indigo-600" aria-hidden="true" />
                  <span className="text-[11px] uppercase tracking-wider text-muted-foreground">Active</span>
                </div>
                <p className="mt-2 font-display text-3xl font-semibold">{stats.inTransit}</p>
                <p className="text-xs text-muted-foreground">In transit &amp; out for delivery</p>
              </button>

              <button
                type="button"
                onClick={() => setFilter('Delivered')}
                className={`rounded-md border bg-card p-4 text-left transition hover:border-accent ${filter === 'Delivered' ? 'ring-1 ring-accent' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <CheckCircle className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                  <span className="text-[11px] font-semibold text-emerald-700">{stats.deliveryRate}% rate</span>
                </div>
                <p className="mt-2 font-display text-3xl font-semibold">{stats.delivered}</p>
                <p className="text-xs text-muted-foreground">Delivered</p>
              </button>

              <button
                type="button"
                onClick={() => setFilter('On hold')}
                className={`rounded-md border bg-card p-4 text-left transition hover:border-accent ${filter === 'On hold' ? 'ring-1 ring-accent' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <PauseCircle className={`h-5 w-5 ${stats.onHold > 0 ? 'text-rose-600' : 'text-muted-foreground'}`} aria-hidden="true" />
                  <span className="text-[11px] uppercase tracking-wider text-muted-foreground">Exceptions</span>
                </div>
                <p className="mt-2 font-display text-3xl font-semibold">{stats.onHold}</p>
                <p className="text-xs text-muted-foreground">On hold</p>
              </button>

              <button
                type="button"
                onClick={() => setFilter('Overdue')}
                className={`col-span-2 rounded-md border bg-card p-4 text-left transition hover:border-accent sm:col-span-1 ${filter === 'Overdue' ? 'ring-1 ring-accent' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <AlertTriangle className={`h-5 w-5 ${stats.overdue > 0 ? 'text-amber-600' : 'text-muted-foreground'}`} aria-hidden="true" />
                  <span className="text-[11px] uppercase tracking-wider text-muted-foreground">SLA</span>
                </div>
                <p className="mt-2 font-display text-3xl font-semibold">{stats.overdue}</p>
                <p className="text-xs text-muted-foreground">Past ETA</p>
              </button>
            </section>

            {/* Status Distribution Bar */}
            {stats.total > 0 && (
              <div className="mt-4 rounded-md border bg-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold uppercase tracking-wider text-muted-foreground">Pipeline Distribution</span>
                  <div className="flex flex-wrap gap-3">
                    {stats.byStatus.map((item) => (
                      <button
                        key={item.status}
                        type="button"
                        onClick={() => setFilter(filter === item.status ? 'All' : item.status)}
                        className={`inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 transition hover:bg-secondary ${
                          filter === item.status ? 'bg-secondary font-semibold' : 'text-muted-foreground'
                        }`}
                      >
                        <span className={`h-2 w-2 rounded-full ${STATUS_BAR_COLOR[item.status] ?? 'bg-primary'}`} />
                        <span>
                          {item.status}: {item.count}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mt-2.5 flex h-2 w-full overflow-hidden rounded-full bg-secondary">
                  {stats.byStatus.map((item) => {
                    if (item.count === 0) return null;
                    const widthPct = (item.count / stats.total) * 100;
                    return (
                      <div
                        key={item.status}
                        title={`${item.status}: ${item.count}`}
                        className={`${STATUS_BAR_COLOR[item.status] ?? 'bg-primary'} transition-all`}
                        style={{ width: `${widthPct}%` }}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {/* Search & Filter Toolbar */}
            <search className="mt-6 flex flex-wrap items-center gap-3">
              <div className="relative min-w-0 flex-1 basis-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search tracking #, origin, destination, location or service"
                  aria-label="Search shipments"
                  className="h-11 w-full rounded-sm border bg-card pl-9 pr-3 text-sm"
                />
              </div>

              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                aria-label="Filter by status"
                className="h-11 rounded-sm border bg-card px-3 text-sm"
              >
                <option value="All">All statuses</option>
                <option value="Active">Active (In transit &amp; Out for delivery)</option>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
                <option value="Overdue">Past ETA (Overdue)</option>
              </select>

              <select
                value={serviceFilter}
                onChange={(e) => setServiceFilter(e.target.value)}
                aria-label="Filter by service"
                className="h-11 rounded-sm border bg-card px-3 text-sm"
              >
                <option value="All">All services</option>
                {SERVICES.map((s) => (
                  <option key={s.title} value={s.title}>
                    {s.title}
                  </option>
                ))}
              </select>

              <div className="inline-flex rounded-sm border bg-card p-1" role="group" aria-label="Layout view">
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  aria-pressed={viewMode === 'table'}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-sm px-2.5 text-xs font-medium ${
                    viewMode === 'table' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <TableIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  Table
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  aria-pressed={viewMode === 'cards'}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-sm px-2.5 text-xs font-medium ${
                    viewMode === 'cards' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  Cards
                </button>
              </div>
            </search>

            {/* Live Status & Error Announcements */}
            <div className="mt-3 min-h-5">
              {message && (
                <p role="status" className="text-sm font-medium text-primary">
                  {message}
                </p>
              )}
              {errorMessage && (
                <p role="alert" className="text-sm font-medium text-destructive">
                  {errorMessage}
                </p>
              )}
            </div>

            {/* Main Workspace: Shipments List/Table + Inspector */}
            <div className="mt-4 grid gap-6 xl:grid-cols-[minmax(0,1fr)_440px]">
              <div className="min-w-0 space-y-3">
                {list.length === 0 ? (
                  <div className="rounded-md border bg-card p-10 text-center">
                    <Package className="mx-auto mb-3 h-8 w-8 text-muted-foreground" aria-hidden="true" />
                    <p className="font-display text-xl">
                      {data.shipments.length ? 'No shipments match your filters' : 'No shipments yet'}
                    </p>
                    {(filter !== 'All' || serviceFilter !== 'All' || query) && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-4"
                        onClick={() => {
                          setFilter('All');
                          setServiceFilter('All');
                          setQuery('');
                        }}
                      >
                        Reset filters
                      </Button>
                    )}
                  </div>
                ) : viewMode === 'table' ? (
                  <div
                    tabIndex={0}
                    role="region"
                    aria-labelledby={tableCaptionId}
                    className="overflow-x-auto rounded-md border bg-card shadow-xs"
                  >
                    <table className="w-full min-w-[740px] border-collapse text-left text-sm">
                      <caption id={tableCaptionId} className="visually-hidden">
                        Shipments directory ({list.length} shown)
                      </caption>
                      <thead className="border-b bg-secondary/50 text-xs uppercase tracking-wider text-muted-foreground">
                        <tr>
                          <th scope="col" aria-sort={sortKey === 'number' ? sortDir : undefined} className="p-0">
                            <button
                              type="button"
                              aria-description="Sortable"
                              onClick={() => toggleSort('number')}
                              className="flex w-full items-center gap-1.5 px-4 py-3 text-left font-semibold hover:text-foreground"
                            >
                              Tracking # {renderSortIcon('number')}
                            </button>
                          </th>
                          <th scope="col" aria-sort={sortKey === 'route' ? sortDir : undefined} className="p-0">
                            <button
                              type="button"
                              aria-description="Sortable"
                              onClick={() => toggleSort('route')}
                              className="flex w-full items-center gap-1.5 px-3 py-3 text-left font-semibold hover:text-foreground"
                            >
                              Route {renderSortIcon('route')}
                            </button>
                          </th>
                          <th scope="col" aria-sort={sortKey === 'status' ? sortDir : undefined} className="p-0">
                            <button
                              type="button"
                              aria-description="Sortable"
                              onClick={() => toggleSort('status')}
                              className="flex w-full items-center gap-1.5 px-3 py-3 text-left font-semibold hover:text-foreground"
                            >
                              Status {renderSortIcon('status')}
                            </button>
                          </th>
                          <th scope="col" aria-sort={sortKey === 'progress' ? sortDir : undefined} className="p-0">
                            <button
                              type="button"
                              aria-description="Sortable"
                              onClick={() => toggleSort('progress')}
                              className="flex w-full items-center gap-1.5 px-3 py-3 text-left font-semibold hover:text-foreground"
                            >
                              Progress {renderSortIcon('progress')}
                            </button>
                          </th>
                          <th scope="col" aria-sort={sortKey === 'eta' ? sortDir : undefined} className="p-0">
                            <button
                              type="button"
                              aria-description="Sortable"
                              onClick={() => toggleSort('eta')}
                              className="flex w-full items-center gap-1.5 px-3 py-3 text-left font-semibold hover:text-foreground"
                            >
                              ETA {renderSortIcon('eta')}
                            </button>
                          </th>
                          <th scope="col" className="px-3 py-3 text-right font-semibold">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {list.map((s) => {
                          const p = displayProgress(s);
                          const overdue = isShipmentOverdue(s);
                          const isSelected = selected === s.id;
                          return (
                            <tr
                              key={s.id}
                              onClick={() => open(s)}
                              className={`cursor-pointer transition-colors hover:bg-secondary/40 ${
                                isSelected ? 'bg-accent/12' : ''
                              }`}
                            >
                              <th scope="row" className="px-4 py-3 font-medium">
                                <div className="font-mono text-xs font-semibold text-foreground">{s.number}</div>
                                <div className="mt-0.5 text-xs font-normal text-muted-foreground">{s.service}</div>
                              </th>
                              <td className="px-3 py-3">
                                <div className="font-medium text-foreground">
                                  {s.origin} → {s.destination}
                                </div>
                                <div className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                                  <MapPin className="h-3 w-3 shrink-0 text-accent" aria-hidden="true" />
                                  <span className="max-w-[200px] truncate">{s.current_location || 'Awaiting scan'}</span>
                                </div>
                              </td>
                              <td className="px-3 py-3">
                                <span
                                  className={`inline-block whitespace-nowrap rounded-sm px-2 py-0.5 text-xs font-semibold ${
                                    STATUS_BADGE[s.status] ?? 'bg-secondary text-secondary-foreground'
                                  }`}
                                >
                                  {s.status}
                                </span>
                              </td>
                              <td className="px-3 py-3">
                                <div className="flex w-24 items-center gap-2">
                                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                                    <div className="h-full bg-primary" style={{ width: `${p}%` }} />
                                  </div>
                                  <span className="text-xs font-semibold tabular-nums">{p}%</span>
                                </div>
                              </td>
                              <td className="px-3 py-3 whitespace-nowrap text-xs">
                                {s.eta ? (
                                  <span className={overdue ? 'font-semibold text-rose-600' : 'text-foreground'}>
                                    {s.eta}
                                    {overdue && ' (Overdue)'}
                                  </span>
                                ) : (
                                  <span className="text-muted-foreground">—</span>
                                )}
                              </td>
                              <td className="px-3 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    title="Copy tracking number"
                                    aria-label={`Copy tracking number ${s.number}`}
                                    onClick={() => copyText(s.number, `num-${s.id}`, 'Tracking number')}
                                    className="rounded p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                                  >
                                    {copiedId === `num-${s.id}` ? (
                                      <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                                    ) : (
                                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                    )}
                                  </button>
                                  <Link
                                    to="/track"
                                    search={{ n: s.number }}
                                    title="Open customer tracking page"
                                    aria-label={`View customer tracking for ${s.number}`}
                                    className="rounded p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                                  >
                                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                  </Link>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {list.map((s) => {
                      const p = displayProgress(s);
                      const overdue = isShipmentOverdue(s);
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => open(s)}
                          className={`block w-full rounded-md border bg-card p-4 text-left transition hover:border-accent ${
                            selected === s.id ? 'border-accent ring-2 ring-accent/30' : ''
                          }`}
                        >
                          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                            <div>
                              <p className="truncate font-mono text-sm font-semibold">{s.number}</p>
                              <p className="text-xs text-muted-foreground">{s.service}</p>
                            </div>
                            <span
                              className={`rounded-sm px-2 py-0.5 text-xs font-semibold ${
                                STATUS_BADGE[s.status] ?? 'bg-secondary'
                              }`}
                            >
                              {s.status}
                            </span>
                          </div>
                          <p className="mt-1.5 text-sm font-medium">
                            {s.origin} → {s.destination}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-accent" aria-hidden="true" />
                              {s.current_location || 'No location yet'}
                            </span>
                            {s.distance_km != null && (
                              <span className="inline-flex items-center gap-1">
                                <RouteIcon className="h-3 w-3" aria-hidden="true" />
                                {s.distance_left_km ?? s.distance_km} of {s.distance_km} km left
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" aria-hidden="true" />
                              {new Date(s.updated_at).toLocaleString()}
                            </span>
                            {overdue && <span className="font-semibold text-rose-600">Past ETA ({s.eta})</span>}
                          </div>
                          <div className="mt-3 flex items-center gap-2">
                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                              <div className="h-full bg-primary" style={{ width: `${p}%` }} />
                            </div>
                            <span className="text-xs font-semibold">{p}%</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
                <p className="text-xs text-muted-foreground">
                  Showing {list.length} of {data.shipments.length} shipments (up to latest 200).
                </p>
              </div>

              {/* Right Column: Shipment Inspector / Recent Activity */}
              <aside className="xl:sticky xl:top-20 xl:self-start">
                {!active ? (
                  <div className="space-y-4">
                    <div className="rounded-md border border-dashed bg-card p-6 text-center text-sm text-muted-foreground">
                      Select any shipment from the list to post tracking updates, edit route details, or preview its live route map.
                    </div>
                    <div className="rounded-md border bg-card p-5">
                      <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                        <Activity className="h-4 w-4 text-accent" aria-hidden="true" />
                        Recent Activity Feed
                      </h2>
                      {data.events.length === 0 ? (
                        <p className="mt-3 text-xs text-muted-foreground">No tracking events recorded yet.</p>
                      ) : (
                        <ol className="mt-3 max-h-80 space-y-3 overflow-auto pr-1">
                          {data.events.slice(0, 10).map((ev) => {
                            const parent = shipmentById.get(ev.shipment_id);
                            return (
                              <li key={ev.id} className="border-l-2 border-accent/60 pl-3 text-xs">
                                <div className="flex items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => parent && open(parent)}
                                    className="font-mono font-semibold text-primary hover:underline"
                                  >
                                    {parent?.number ?? 'Shipment'}
                                  </button>
                                  <span className="text-[11px] text-muted-foreground">
                                    {new Date(ev.occurred_at).toLocaleDateString()}
                                  </span>
                                </div>
                                <p className="mt-0.5 font-medium text-foreground">
                                  {ev.status} · {ev.location}
                                </p>
                                {ev.note && <p className="text-muted-foreground">{ev.note}</p>}
                              </li>
                            );
                          })}
                        </ol>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-md border bg-card p-5 shadow-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs uppercase tracking-wider text-muted-foreground">Selected Shipment</p>
                        <h2 className="truncate font-mono text-base font-bold">{active.number}</h2>
                        <p className="text-xs text-muted-foreground">
                          {active.origin} → {active.destination}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label="Close editor"
                        onClick={() => setSelected(null)}
                        className="rounded p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    {/* Quick Share & Delete Bar */}
                    <div className="mt-3 flex flex-wrap items-center gap-1.5 border-y py-2.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => copyText(active.number, `insp-num-${active.id}`, 'Tracking number')}
                      >
                        {copiedId === `insp-num-${active.id}` ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        Copy #
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          copyText(`${window.location.origin}/track?n=${encodeURIComponent(active.number)}`, `insp-link-${active.id}`, 'Tracking link')
                        }
                      >
                        {copiedId === `insp-link-${active.id}` ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        Copy link
                      </Button>
                      <Button variant="ghost" size="sm" asChild>
                        <Link to="/track" search={{ n: active.number }}>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          Customer view
                        </Link>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          destroy.reset();
                          deleteDialogRef.current?.showModal();
                        }}
                        className="ml-auto text-destructive hover:bg-destructive/10 hover:text-destructive"
                        aria-label={`Delete shipment ${active.number}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Delete
                      </Button>
                    </div>

                    {/* Inspector Mode Tabs */}
                    <div className="mt-3 grid grid-cols-3 gap-1 rounded-sm bg-secondary p-1" role="tablist" aria-label="Inspector sections">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={inspectorTab === 'update'}
                        onClick={() => setInspectorTab('update')}
                        className={`inline-flex items-center justify-center gap-1 rounded-sm px-2 py-1.5 text-xs font-semibold ${
                          inspectorTab === 'update' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                        Update
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={inspectorTab === 'details'}
                        onClick={() => setInspectorTab('details')}
                        className={`inline-flex items-center justify-center gap-1 rounded-sm px-2 py-1.5 text-xs font-semibold ${
                          inspectorTab === 'details' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Details
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={inspectorTab === 'map'}
                        onClick={() => setInspectorTab('map')}
                        className={`inline-flex items-center justify-center gap-1 rounded-sm px-2 py-1.5 text-xs font-semibold ${
                          inspectorTab === 'map' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        Map &amp; Log
                      </button>
                    </div>

                    {inspectorTab === 'update' && (
                      <form
                        key={`update-${active.id}`}
                        className="mt-4 grid grid-cols-2 gap-3"
                        onSubmit={(e) => {
                          e.preventDefault();
                          const formObj = Object.fromEntries(new FormData(e.currentTarget));
                          const r = updateInput.safeParse({ ...formObj, id: active.id });
                          if (!r.success) {
                            setUpdateFormError(r.error.issues[0]?.message ?? 'Check the update.');
                            return;
                          }
                          setUpdateFormError('');
                          setErrorMessage('');
                          change.mutate({ data: r.data });
                        }}
                      >
                        <div className="col-span-2">
                          <p className="text-xs font-medium text-muted-foreground">Quick status presets</p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {STATUSES.filter((st) => st !== 'Shipment created').map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => applyStatusPreset(st)}
                                className={`rounded-sm border px-2 py-1 text-xs font-medium transition ${
                                  editStatus === st
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : 'bg-background hover:bg-secondary'
                                }`}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        </div>

                        <label className="col-span-2 text-sm">
                          Shipment status
                          <select
                            name="status"
                            value={editStatus}
                            onChange={(e) => applyStatusPreset(e.target.value)}
                            className={field}
                          >
                            {STATUSES.map((s) => (
                              <option key={s}>{s}</option>
                            ))}
                          </select>
                        </label>

                        <label className="col-span-2 text-sm">
                          Delivery progress: <strong>{pct}%</strong>
                          <div className="mt-1 flex items-center gap-3">
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={pct}
                              onChange={(e) => setPct(Number(e.target.value))}
                              aria-label="Progress slider"
                              className="flex-1 accent-[var(--primary)]"
                            />
                            <input
                              name="progress"
                              type="number"
                              min={0}
                              max={100}
                              value={pct}
                              onChange={(e) => setPct(Math.max(0, Math.min(100, Number(e.target.value))))}
                              aria-label="Progress percentage"
                              className="h-11 w-20 rounded-sm border bg-background px-2 text-sm"
                            />
                          </div>
                        </label>

                        <label className="text-sm">
                          Total distance (km)
                          <input
                            name="distance"
                            type="number"
                            min={0}
                            step="any"
                            value={totalDist}
                            onChange={(e) => {
                              const nextTotal = e.target.value;
                              setTotalDist(nextTotal);
                              const t = Number(nextTotal);
                              const l = Number(leftDist);
                              if (nextTotal !== '' && leftDist !== '' && t > 0 && l >= 0 && l <= t) {
                                setPct(Math.round(((t - l) / t) * 100));
                              }
                            }}
                            className={field}
                          />
                        </label>
                        <label className="text-sm">
                          Distance left (km)
                          <input
                            name="distanceLeft"
                            type="number"
                            min={0}
                            step="any"
                            value={leftDist}
                            onChange={(e) => {
                              const nextLeft = e.target.value;
                              setLeftDist(nextLeft);
                              const t = Number(totalDist);
                              const l = Number(nextLeft);
                              if (totalDist !== '' && nextLeft !== '' && t > 0 && l >= 0 && l <= t) {
                                setPct(Math.round(((t - l) / t) * 100));
                              }
                            }}
                            className={field}
                          />
                        </label>

                        <div className="col-span-2 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={autoCalcProgressFromDistance}
                            className="text-xs font-medium text-primary hover:underline"
                          >
                            Sync progress bar from km
                          </button>
                          {calculatingEditDist && (
                            <span className="text-xs text-muted-foreground">Calculating km to destination…</span>
                          )}
                        </div>

                        <label className="col-span-2 text-sm">
                          Current location / address
                          <input
                            name="location"
                            required
                            maxLength={200}
                            value={editLocation}
                            onChange={(e) => setEditLocation(e.target.value)}
                            placeholder="e.g. Port of Rotterdam, Berth 4"
                            className={field}
                          />
                        </label>
                        <label className="text-sm">
                          Update date &amp; time
                          <input name="occurredAt" type="datetime-local" defaultValue={localNow()} className={field} />
                        </label>
                        <label className="text-sm">
                          Estimated delivery
                          <input name="eta" type="date" defaultValue={active.eta ?? ''} className={field} />
                        </label>
                        <label className="col-span-2 text-sm">
                          Customer-visible note
                          <textarea
                            name="note"
                            maxLength={500}
                            placeholder="Cleared customs and departed regional hub..."
                            className="mt-1 min-h-20 w-full rounded-sm border bg-background p-3 text-sm"
                          />
                        </label>

                        <div className="col-span-2 flex flex-wrap gap-2">
                          <Button type="submit" disabled={change.isPending} className="flex-1">
                            {change.isPending ? 'Saving…' : 'Save tracking update'}
                          </Button>
                        </div>
                        {(updateFormError || change.error) && (
                          <p role="alert" className="col-span-2 text-sm text-destructive">
                            {updateFormError || change.error?.message}
                          </p>
                        )}
                      </form>
                    )}

                    {inspectorTab === 'details' && (
                      <form
                        key={`details-${active.id}`}
                        className="mt-4 grid grid-cols-2 gap-3"
                        onSubmit={(e) => {
                          e.preventDefault();
                          const formObj = Object.fromEntries(new FormData(e.currentTarget));
                          const r = shipmentDetailsInput.safeParse({ ...formObj, id: active.id });
                          if (!r.success) {
                            setDetailsFormError(r.error.issues[0]?.message ?? 'Check the shipment details.');
                            return;
                          }
                          setDetailsFormError('');
                          setErrorMessage('');
                          editMeta.mutate({ data: r.data });
                        }}
                      >
                        <p className="col-span-2 text-xs text-muted-foreground">
                          Update consignment metadata without appending a new customer tracking event.
                        </p>
                        <label className="col-span-2 text-sm">
                          Service
                          <select name="service" defaultValue={active.service} className={field}>
                            {SERVICES.map((s) => (
                              <option key={s.title}>{s.title}</option>
                            ))}
                          </select>
                        </label>
                        <label className="col-span-2 text-sm">
                          Origin city / country
                          <input name="origin" required maxLength={200} defaultValue={active.origin} className={field} />
                        </label>
                        <label className="col-span-2 text-sm">
                          Destination city / country
                          <input name="destination" required maxLength={200} defaultValue={active.destination} className={field} />
                        </label>
                        <label className="col-span-2 text-sm">
                          Current location
                          <input
                            name="currentLocation"
                            maxLength={200}
                            defaultValue={active.current_location}
                            className={field}
                          />
                        </label>
                        <label className="text-sm">
                          Total distance (km)
                          <input
                            name="distance"
                            type="number"
                            min={0}
                            step="any"
                            defaultValue={active.distance_km ?? ''}
                            className={field}
                          />
                        </label>
                        <label className="text-sm">
                          Distance left (km)
                          <input
                            name="distanceLeft"
                            type="number"
                            min={0}
                            step="any"
                            defaultValue={active.distance_left_km ?? ''}
                            className={field}
                          />
                        </label>
                        <label className="col-span-2 text-sm">
                          Estimated delivery
                          <input name="eta" type="date" defaultValue={active.eta ?? ''} className={field} />
                        </label>
                        <div className="col-span-2">
                          <Button type="submit" disabled={editMeta.isPending} className="w-full">
                            {editMeta.isPending ? 'Updating…' : 'Save shipment details'}
                          </Button>
                        </div>
                        {(detailsFormError || editMeta.error) && (
                          <p role="alert" className="col-span-2 text-sm text-destructive">
                            {detailsFormError || editMeta.error?.message}
                          </p>
                        )}
                      </form>
                    )}

                    {inspectorTab === 'map' && (
                      <div className="mt-4 space-y-5">
                        <TrackingMapPanel
                          compact
                          shipment={{
                            number: active.number,
                            service: active.service,
                            origin: active.origin,
                            destination: active.destination,
                            status: active.status,
                            eta: active.eta,
                            progress: active.progress,
                            distance_km: active.distance_km,
                            distance_left_km: active.distance_left_km,
                            current_location: active.current_location,
                            updated_at: active.updated_at,
                            events: activeEvents.map((ev) => ({
                              date: ev.occurred_at,
                              status: ev.status,
                              location: ev.location,
                              note: ev.note,
                            })),
                          }}
                        />

                        <div>
                          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Tracking History ({activeEvents.length})
                          </h3>
                          {activeEvents.length === 0 ? (
                            <p className="text-xs text-muted-foreground">No events recorded yet.</p>
                          ) : (
                            <ol className="max-h-64 space-y-3 overflow-auto pr-1">
                              {activeEvents.map((e) => (
                                <li key={e.id} className="border-l-2 border-accent pl-3 text-sm">
                                  <p className="font-semibold">{e.status}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {e.location} · {new Date(e.occurred_at).toLocaleString()}
                                  </p>
                                  {e.note && <p className="mt-0.5 text-xs text-muted-foreground">{e.note}</p>}
                                </li>
                              ))}
                            </ol>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </aside>
            </div>
          </>
        )}
      </main>

      {/* Native Modal Dialog for Creating a New Shipment */}
      <dialog
        ref={createDialogRef}
        aria-labelledby={createTitleId}
        closedby="any"
        className="m-auto w-[min(94vw,40rem)] rounded-md border bg-card p-6 text-foreground shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 id={createTitleId} className="font-display text-2xl font-semibold">
              Create New Shipment
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Generate a consignment record and share the tracking number with your customer.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close new shipment dialog"
            onClick={() => createDialogRef.current?.close()}
            className="rounded p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form
          className="mt-5 grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            const r = shipmentInput.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
            if (!r.success) {
              setCreateFormError(r.error.issues[0]?.message ?? 'Check the shipment details.');
              return;
            }
            setCreateFormError('');
            setErrorMessage('');
            create.mutate({ data: r.data });
          }}
        >
          <div className="sm:col-span-2">
            <label htmlFor="new-number" className="text-sm font-medium">
              Tracking number
            </label>
            <div className="mt-1 flex gap-2">
              <input
                id="new-number"
                name="number"
                required
                value={newNumber}
                readOnly
                minLength={46}
                maxLength={64}
                autoCorrect="off"
                autoCapitalize="characters"
                spellCheck={false}
                className="h-11 min-w-0 flex-1 rounded-sm border bg-background px-3 font-mono text-sm"
              />
              <Button
                type="button"
                variant="outline"
                className="h-11"
                onClick={() => setNewNumber(generateTrackingCode(newService))}
              >
                Regenerate
              </Button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Securely generated to protect shipment details. Use Regenerate for a new number.</p>
          </div>

          <label className="text-sm sm:col-span-2">
            Service
            <select
              name="service"
              value={newService}
              onChange={(e) => {
                const svc = e.target.value;
                setNewService(svc);
                setNewNumber(generateTrackingCode(svc));
              }}
              className={field}
            >
              {SERVICES.map((s) => (
                <option key={s.title}>{s.title}</option>
              ))}
            </select>
          </label>

          <label className="text-sm">
            Origin city / country
            <input
              name="origin"
              required
              maxLength={200}
              autoFocus
              value={newOrigin}
              onChange={(e) => setNewOrigin(e.target.value)}
              placeholder="e.g. London, UK"
              className={field}
            />
          </label>

          <label className="text-sm">
            Destination city / country
            <input
              name="destination"
              required
              maxLength={200}
              value={newDestination}
              onChange={(e) => setNewDestination(e.target.value)}
              placeholder="e.g. New York, USA"
              className={field}
            />
          </label>

          <label className="text-sm">
            Initial location (optional)
            <input name="currentLocation" maxLength={200} placeholder="Defaults to origin" className={field} />
          </label>

          <label className="text-sm">
            Total distance (km) {calculatingNewDist && <span className="text-xs text-muted-foreground">(calculating…)</span>}
            <input
              name="distance"
              type="number"
              min={0}
              step="any"
              value={newDistance}
              onChange={(e) => setNewDistance(e.target.value)}
              placeholder="Auto-calculated from route"
              className={field}
            />
          </label>

          <fieldset className="grid gap-3 rounded-sm border bg-secondary/25 p-3.5 sm:col-span-2 sm:grid-cols-2">
            <legend className="px-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Sender &amp; Receiver Contact Details (Required)
            </legend>
            <label className="text-sm">
              Sender full name
              <input name="senderName" required minLength={2} maxLength={120} placeholder="e.g. Alice Vance" className={field} />
            </label>
            <label className="text-sm">
              Sender phone or email
              <input name="senderContact" required minLength={5} maxLength={120} placeholder="+44 20 7946 0192" className={field} />
            </label>
            <label className="text-sm">
              Receiver full name
              <input name="receiverName" required minLength={2} maxLength={120} placeholder="e.g. Marcus Chen" className={field} />
            </label>
            <label className="text-sm">
              Receiver phone or email
              <input name="receiverContact" required minLength={5} maxLength={120} placeholder="+1 212 555 0148" className={field} />
            </label>
          </fieldset>

          <label className="text-sm sm:col-span-2">
            Estimated delivery
            <input name="eta" type="date" className={field} />
          </label>

          {(createFormError || create.error) && (
            <p role="alert" className="text-sm text-destructive sm:col-span-2">
              {createFormError || create.error?.message}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => createDialogRef.current?.close()}>
              Cancel
            </Button>
            <Button type="submit" disabled={create.isPending}>
              {create.isPending ? 'Saving…' : 'Create shipment'}
            </Button>
          </div>
        </form>
      </dialog>

      {/* Native Confirmation Modal Dialog for Deleting a Shipment */}
      <dialog
        ref={deleteDialogRef}
        aria-labelledby={deleteTitleId}
        className="m-auto w-[min(92vw,28rem)] rounded-md border bg-card p-6 text-foreground shadow-xl"
      >
        <h1 id={deleteTitleId} className="font-display text-xl font-semibold">
          Delete shipment?
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This will permanently remove <strong className="font-mono text-foreground">{active?.number}</strong> and all of its tracking history. This action cannot be undone.
        </p>
        {destroy.error && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {destroy.error.message}
          </p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="outline" autoFocus onClick={() => deleteDialogRef.current?.close()}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={destroy.isPending || !active}
            onClick={() => active && destroy.mutate({ data: { id: active.id } })}
          >
            {destroy.isPending ? 'Deleting…' : 'Delete shipment'}
          </Button>
        </div>
      </dialog>
    </div>
  );
}
