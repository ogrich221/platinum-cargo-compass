import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Compass,
  ExternalLink,
  Globe,
  Map as MapIcon,
  MapPin,
  Navigation,
  Building2,
  ArrowRight,
  Clock,
  LocateFixed,
} from 'lucide-react';
import {
  buildGoogleMapsEmbedUrl,
  buildOsmEmbedUrl,
  buildStreetViewUrl,
  compassLabel,
  computeBearing,
  geocodePlace,
  haversineKm,
  matchPresetHub,
  type GeoPoint,
} from '@/lib/geo';
import { displayProgress } from '@/lib/shipments';

export interface TrackingMapShipment {
  number: string;
  service: string;
  origin: string;
  destination: string;
  status: string;
  eta: string | null;
  progress?: number | null | undefined;
  distance_km?: number | null | undefined;
  distance_left_km?: number | null | undefined;
  current_location?: string | undefined;
  updated_at?: string | undefined;
  events: Array<{
    date: string;
    status: string;
    location: string;
    note: string;
  }>;
}

type ViewMode = 'live' | 'city' | 'pano360';

const VIEW_TABS: Array<{ id: ViewMode; label: string; icon: typeof MapIcon }> = [
  { id: 'live', label: 'Live Location Map', icon: MapIcon },
  { id: 'city', label: 'City View', icon: Building2 },
  { id: 'pano360', label: '360° View', icon: Compass },
];

export function TrackingMapPanel({ shipment, compact = false }: { shipment: TrackingMapShipment; compact?: boolean }) {
  const [view, setView] = useState<ViewMode>('live');
  const [originGeo, setOriginGeo] = useState<GeoPoint | null>(() => matchPresetHub(shipment.origin));
  const [currentGeo, setCurrentGeo] = useState<GeoPoint | null>(() =>
    matchPresetHub(shipment.current_location || shipment.events[0]?.location || shipment.origin),
  );
  const [destGeo, setDestGeo] = useState<GeoPoint | null>(() => matchPresetHub(shipment.destination));
  const [geocoding, setGeocoding] = useState(false);

  // Interactive 360 panorama state
  const [yaw, setYaw] = useState(25);
  const [pitch, setPitch] = useState(0);
  const draggingRef = useRef<{ active: boolean; startX: number; startY: number; startYaw: number; startPitch: number }>({
    active: false,
    startX: 0,
    startY: 0,
    startYaw: 25,
    startPitch: 0,
  });

  const baseId = useId();
  const currentAddress = (shipment.current_location || shipment.events[0]?.location || shipment.origin).trim();
  const progress = Math.max(0, Math.min(100, displayProgress(shipment)));
  const isDelivered = shipment.status === 'Delivered';
  const arrowLeftPct = isDelivered ? 96 : Math.max(4, Math.min(94, progress));

  useEffect(() => {
    const controller = new AbortController();
    setGeocoding(true);
    Promise.all([
      geocodePlace(shipment.origin, controller.signal),
      geocodePlace(currentAddress, controller.signal),
      geocodePlace(shipment.destination, controller.signal),
    ])
      .then(([orig, curr, dest]) => {
        if (controller.signal.aborted) return;
        if (orig) setOriginGeo(orig);
        if (curr) setCurrentGeo(curr);
        if (dest) setDestGeo(dest);
      })
      .finally(() => {
        if (!controller.signal.aborted) setGeocoding(false);
      });
    return () => controller.abort();
  }, [shipment.origin, currentAddress, shipment.destination]);

  const bearingToDest = useMemo(() => {
    if (currentGeo && destGeo) return Math.round(computeBearing(currentGeo, destGeo));
    return 72;
  }, [currentGeo, destGeo]);

  const estimatedTotalKm = useMemo(() => {
    if (shipment.distance_km != null) return shipment.distance_km;
    if (originGeo && destGeo) return haversineKm(originGeo, destGeo);
    return null;
  }, [shipment.distance_km, originGeo, destGeo]);

  const uniqueStops = useMemo(() => {
    const seen = new Set<string>();
    const stops: string[] = [];
    for (let i = shipment.events.length - 1; i >= 0; i--) {
      const loc = shipment.events[i]?.location?.trim();
      if (loc && !seen.has(loc.toLowerCase()) && loc.toLowerCase() !== shipment.origin.toLowerCase() && loc.toLowerCase() !== shipment.destination.toLowerCase()) {
        seen.add(loc.toLowerCase());
        stops.push(loc);
      }
    }
    return stops.slice(-3);
  }, [shipment.events, shipment.origin, shipment.destination]);

  const liveMapUrl = currentGeo
    ? buildOsmEmbedUrl(currentGeo.lat, currentGeo.lon, 0.25)
    : buildGoogleMapsEmbedUrl(currentAddress, 11);

  const cityMapUrl = currentGeo
    ? buildOsmEmbedUrl(currentGeo.lat, currentGeo.lon, 0.028)
    : buildGoogleMapsEmbedUrl(currentAddress, 14);

  const streetViewHref = currentGeo
    ? buildStreetViewUrl(currentGeo.lat, currentGeo.lon)
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(currentAddress)}`;

  const externalMapHref = currentGeo
    ? `https://www.openstreetmap.org/?mlat=${currentGeo.lat.toFixed(5)}&mlon=${currentGeo.lon.toFixed(5)}#map=13/${currentGeo.lat.toFixed(5)}/${currentGeo.lon.toFixed(5)}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(currentAddress)}`;

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setView(VIEW_TABS[(idx + 1) % VIEW_TABS.length]!.id);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setView(VIEW_TABS[(idx - 1 + VIEW_TABS.length) % VIEW_TABS.length]!.id);
    }
  };

  const mapHeightClass = compact ? 'h-64' : 'h-72 sm:h-88';

  return (
    <section aria-label="Live shipment route and map" className="space-y-5">
      {/* Bold Current Address Banner */}
      <div className="rounded-md border border-accent/40 bg-ink p-4 text-ink-foreground shadow-sm sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-accent">
              <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
                {!isDelivered && (
                  <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 motion-safe:animate-ping" />
                )}
                <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${isDelivered ? 'bg-accent' : 'bg-emerald-400'}`} />
              </span>
              <span>{isDelivered ? 'Delivered Location' : 'Live Current Address'}</span>
            </div>
            <p className="mt-1.5 flex items-start gap-2 text-xl font-bold tracking-tight text-white sm:text-2xl">
              <MapPin className="mt-1 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
              <span className="break-words">{currentAddress}</span>
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-foreground/75">
              {currentGeo && (
                <span className="inline-flex items-center gap-1 font-mono">
                  <LocateFixed className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  {currentGeo.lat.toFixed(4)}°, {currentGeo.lon.toFixed(4)}°
                </span>
              )}
              {geocoding && !currentGeo && <span>Resolving coordinates…</span>}
              {shipment.updated_at && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  Updated {new Date(shipment.updated_at).toLocaleString()}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <span className="rounded-sm bg-accent px-3 py-1 text-xs font-bold uppercase tracking-wide text-accent-foreground">
              {shipment.status}
            </span>
            <span className="text-xs font-semibold text-ink-foreground/80">{progress}% complete</span>
          </div>
        </div>
      </div>

      {/* Inter-City Route Line with Moving Arrow */}
      <div className="rounded-md border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
          <span className="uppercase tracking-[0.16em]">Active Transit Corridor</span>
          <span>
            {shipment.distance_left_km != null && estimatedTotalKm != null
              ? `${shipment.distance_left_km} of ${estimatedTotalKm} km remaining`
              : estimatedTotalKm != null
                ? `~${estimatedTotalKm.toLocaleString()} km route`
                : `${progress}% of route`}
          </span>
        </div>

        <div className="mt-4">
          {/* City Endpoints & Track */}
          <div className="relative pb-2 pt-7">
            {/* Base dashed route line connecting cities */}
            <div
              className="relative h-1.5 w-full rounded-full bg-secondary"
              role="progressbar"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Route progress from ${shipment.origin} to ${shipment.destination}: ${progress}%`}
            >
              {/* Dashed remaining overlay */}
              <div
                className="absolute inset-y-0 right-0 rounded-r-full border-b-2 border-dashed border-muted-foreground/40 bg-transparent"
                style={{ left: `${progress}%` }}
              />
              {/* Completed solid route segment */}
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary via-primary to-accent transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>

            {/* Origin City Node */}
            <div className="absolute left-0 top-1/2 -translate-y-1/2 pt-5">
              <div className="h-3.5 w-3.5 rounded-full border-2 border-primary bg-card shadow-sm" title={shipment.origin} />
            </div>

            {/* Destination City Node */}
            <div className="absolute right-0 top-1/2 -translate-y-1/2 pt-5">
              <div
                className={`h-3.5 w-3.5 rounded-full border-2 shadow-sm ${
                  isDelivered ? 'border-emerald-600 bg-emerald-500' : 'border-accent bg-card'
                }`}
                title={shipment.destination}
              />
            </div>

            {/* Moving Little Arrow on the Line */}
            <div
              className="absolute top-0 -translate-x-1/2 transition-all duration-500"
              style={{ left: `${arrowLeftPct}%` }}
            >
              <div className="flex flex-col items-center">
                <span className="mb-1 whitespace-nowrap rounded bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground shadow">
                  {progress}%
                </span>
                <div
                  className={`flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-accent text-accent-foreground shadow-md ${
                    isDelivered ? '' : 'cargo-arrow-animate'
                  }`}
                  title={`Moving toward ${shipment.destination}`}
                >
                  <ArrowRight className="h-3.5 w-3.5 stroke-[2.75]" aria-hidden="true" />
                </div>
              </div>
            </div>
          </div>

          {/* City Labels Row */}
          <div className="mt-2 grid grid-cols-3 items-start gap-2 text-xs sm:text-sm">
            <div className="text-left">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Origin City</p>
              <p className="font-semibold text-foreground">{shipment.origin}</p>
            </div>
            <div className="text-center">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Current Hub</p>
              <p className="font-bold text-primary">{currentAddress}</p>
            </div>
            <div className="text-right">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Destination</p>
              <p className="font-semibold text-foreground">{shipment.destination}</p>
            </div>
          </div>

          {uniqueStops.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t pt-3 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">Route checkpoints:</span>
              <span>{shipment.origin}</span>
              {uniqueStops.map((stop) => (
                <span key={stop} className="inline-flex items-center gap-1">
                  <ArrowRight className="h-3 w-3 text-accent" aria-hidden="true" />
                  <span>{stop}</span>
                </span>
              ))}
              <ArrowRight className="h-3 w-3 text-accent" aria-hidden="true" />
              <span className="font-medium text-foreground">{shipment.destination}</span>
            </div>
          )}
        </div>
      </div>

      {/* View Mode Switcher: Live Map / City View / 360° View */}
      <div className="overflow-hidden rounded-md border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-secondary/40 px-3 py-2.5 sm:px-4">
          <div role="tablist" aria-label="Tracking map views" className="flex flex-wrap gap-1.5">
            {VIEW_TABS.map((tab, idx) => {
              const Icon = tab.icon;
              const selected = view === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`${baseId}-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`${baseId}-panel-${tab.id}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setView(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                    selected
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-card text-foreground hover:bg-secondary'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <a
            href={externalMapHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            Open full map
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>

        {/* Live Location Map Panel */}
        <div
          id={`${baseId}-panel-live`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-live`}
          hidden={view !== 'live'}
          className="relative"
        >
          {view === 'live' && (
            <>
              <iframe
                title={`Live location map for ${currentAddress}`}
                src={liveMapUrl}
                className={`w-full border-0 ${mapHeightClass}`}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-card px-4 py-2.5 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">
                  Live Pin: <strong className="font-bold">{currentAddress}</strong>
                </span>
                <span>
                  {originGeo && destGeo
                    ? `Corridor bearing ${bearingToDest}° ${compassLabel(bearingToDest)} toward ${shipment.destination}`
                    : `En route: ${shipment.origin} → ${shipment.destination}`}
                </span>
              </div>
            </>
          )}
        </div>

        {/* City View Panel */}
        <div
          id={`${baseId}-panel-city`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-city`}
          hidden={view !== 'city'}
        >
          {view === 'city' && (
            <div className="grid md:grid-cols-[minmax(0,1fr)_240px]">
              <iframe
                title={`City view map of ${currentAddress}`}
                src={cityMapUrl}
                className={`w-full border-0 ${mapHeightClass}`}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
              <div className="flex flex-col justify-between border-t bg-secondary/20 p-4 md:border-l md:border-t-0">
                <div className="space-y-3 text-xs">
                  <p className="font-semibold uppercase tracking-[0.16em] text-muted-foreground">City Telemetry</p>
                  <div>
                    <p className="text-muted-foreground">Current City / Address</p>
                    <p className="mt-0.5 text-sm font-bold text-foreground">{currentAddress}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Service Tier</p>
                    <p className="mt-0.5 font-semibold text-foreground">{shipment.service}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Next / Final Destination</p>
                    <p className="mt-0.5 font-semibold text-foreground">{shipment.destination}</p>
                  </div>
                  {currentGeo && (
                    <div>
                      <p className="text-muted-foreground">GPS Coordinates</p>
                      <p className="mt-0.5 font-mono text-foreground">
                        {currentGeo.lat.toFixed(5)}, {currentGeo.lon.toFixed(5)}
                      </p>
                    </div>
                  )}
                </div>
                <a
                  href={streetViewHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-sm bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  Launch Street View
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Interactive 360° Panoramic View Panel */}
        <div
          id={`${baseId}-panel-pano360`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-pano360`}
          hidden={view !== 'pano360'}
        >
          {view === 'pano360' && (
            <div
              tabIndex={0}
              aria-label={`Interactive 360 degree panoramic view around ${currentAddress}. Use left and right arrow keys or drag to look around.`}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') setYaw((y) => (y + 15) % 360);
                if (e.key === 'ArrowLeft') setYaw((y) => (y - 15 + 360) % 360);
                if (e.key === 'ArrowUp') setPitch((p) => Math.min(20, p + 4));
                if (e.key === 'ArrowDown') setPitch((p) => Math.max(-20, p - 4));
              }}
              onPointerDown={(e) => {
                draggingRef.current = {
                  active: true,
                  startX: e.clientX,
                  startY: e.clientY,
                  startYaw: yaw,
                  startPitch: pitch,
                };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (!draggingRef.current.active) return;
                const dx = e.clientX - draggingRef.current.startX;
                const dy = e.clientY - draggingRef.current.startY;
                setYaw(((draggingRef.current.startYaw - dx * 0.45) % 360 + 360) % 360);
                setPitch(Math.max(-20, Math.min(20, draggingRef.current.startPitch + dy * 0.2)));
              }}
              onPointerUp={() => {
                draggingRef.current.active = false;
              }}
              className={`relative select-none overflow-hidden bg-ink text-ink-foreground outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-grab active:cursor-grabbing ${mapHeightClass}`}
            >
              {/* Sky & Horizon Gradient */}
              <div
                className="absolute inset-0 transition-transform duration-75"
                style={{
                  transform: `translateY(${pitch * 1.5}px)`,
                  background:
                    'linear-gradient(180deg, oklch(0.22 0.06 258) 0%, oklch(0.32 0.05 245) 44%, oklch(0.18 0.03 260) 50%, oklch(0.14 0.02 260) 100%)',
                }}
              />

              {/* 360° Repeating City Skyline & Grid Horizon */}
              <div
                className="pointer-events-none absolute inset-x-0 top-1/2 h-36 -translate-y-1/2 opacity-35"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(90deg, transparent 0 42px, oklch(0.78 0.08 80 / 0.28) 42px 44px), repeating-linear-gradient(90deg, oklch(0.95 0.01 250 / 0.14) 0 18px, transparent 18px 54px)',
                  backgroundPositionX: `${-yaw * 4}px`,
                }}
              />

              {/* Perspective Street Grid */}
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 opacity-30"
                style={{
                  backgroundImage:
                    'linear-gradient(to bottom, oklch(0.78 0.08 80 / 0.25) 1px, transparent 1px), linear-gradient(90deg, oklch(0.78 0.08 80 / 0.2) 1px, transparent 1px)',
                  backgroundSize: '48px 24px',
                  backgroundPositionX: `${-yaw * 3}px`,
                  transform: 'perspective(360px) rotateX(55deg)',
                  transformOrigin: 'top center',
                }}
              />

              {/* Top Compass HUD */}
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 p-4">
                <div className="inline-flex items-center gap-2 rounded-sm bg-black/45 px-3 py-1.5 text-xs font-mono backdrop-blur-sm">
                  <Compass className="h-4 w-4 text-accent" aria-hidden="true" />
                  <span>
                    360° Heading: <strong>{Math.round(yaw)}° {compassLabel(yaw)}</strong>
                  </span>
                </div>
                <div className="inline-flex items-center gap-2 rounded-sm bg-black/45 px-3 py-1.5 text-xs backdrop-blur-sm">
                  <Navigation
                    className="h-3.5 w-3.5 text-accent"
                    style={{ transform: `rotate(${bearingToDest - yaw}deg)` }}
                    aria-hidden="true"
                  />
                  <span>
                    Dest. Bearing: <strong>{bearingToDest}° {compassLabel(bearingToDest)}</strong>
                  </span>
                </div>
              </div>

              {/* Center Bold Current Address Pin */}
              <div className="relative z-10 flex h-[calc(100%-7.5rem)] flex-col items-center justify-center px-4 text-center">
                <div className="rounded-md border border-accent/60 bg-black/60 px-4 py-3 backdrop-blur-md">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
                    360° Current Location Pin
                  </p>
                  <p className="mt-1 text-base font-bold text-white sm:text-lg">{currentAddress}</p>
                  {currentGeo && (
                    <p className="mt-0.5 font-mono text-xs text-ink-foreground/75">
                      {currentGeo.lat.toFixed(5)}°, {currentGeo.lon.toFixed(5)}°
                    </p>
                  )}
                </div>
                <p className="mt-2 text-xs text-ink-foreground/70">
                  Drag or use Arrow keys to pan 360° around this hub
                </p>
              </div>

              {/* Bottom Controls Bar */}
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-black/50 px-4 py-2 text-xs backdrop-blur-sm">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setYaw((y) => (y - 45 + 360) % 360)}
                    className="rounded border border-white/20 px-2 py-1 hover:bg-white/10"
                  >
                    −45°
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setYaw(bearingToDest);
                      setPitch(0);
                    }}
                    className="rounded border border-accent/60 px-2 py-1 text-accent hover:bg-accent/15"
                  >
                    Face Destination
                  </button>
                  <button
                    type="button"
                    onClick={() => setYaw((y) => (y + 45) % 360)}
                    className="rounded border border-white/20 px-2 py-1 hover:bg-white/10"
                  >
                    +45°
                  </button>
                </div>
                <a
                  href={streetViewHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                >
                  <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                  Open Google Street View 360°
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
