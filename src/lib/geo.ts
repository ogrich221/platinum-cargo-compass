export interface GeoPoint {
  lat: number;
  lon: number;
  displayName: string;
  source: 'preset' | 'nominatim';
}

const PRESET_HUBS: Array<{ keys: string[]; lat: number; lon: number; displayName: string }> = [
  { keys: ['london', 'heathrow', 'uk', 'united kingdom'], lat: 51.5074, lon: -0.1278, displayName: 'London, United Kingdom' },
  { keys: ['new york', 'jfk', 'newark', 'nyc'], lat: 40.7128, lon: -74.006, displayName: 'New York, NY, USA' },
  { keys: ['rotterdam', 'maasvlakte'], lat: 51.9244, lon: 4.4777, displayName: 'Rotterdam, Netherlands' },
  { keys: ['amsterdam', 'schiphol'], lat: 52.3676, lon: 4.9041, displayName: 'Amsterdam, Netherlands' },
  { keys: ['singapore', 'jurong', 'changi'], lat: 1.3521, lon: 103.8198, displayName: 'Singapore' },
  { keys: ['dubai', 'jebel ali', 'dxb'], lat: 25.2048, lon: 55.2708, displayName: 'Dubai, United Arab Emirates' },
  { keys: ['tokyo', 'narita', 'haneda'], lat: 35.6762, lon: 139.6503, displayName: 'Tokyo, Japan' },
  { keys: ['shanghai', 'pudong'], lat: 31.2304, lon: 121.4737, displayName: 'Shanghai, China' },
  { keys: ['hong kong'], lat: 22.3193, lon: 114.1694, displayName: 'Hong Kong' },
  { keys: ['los angeles', 'lax', 'long beach'], lat: 34.0522, lon: -118.2437, displayName: 'Los Angeles, CA, USA' },
  { keys: ['miami'], lat: 25.7617, lon: -80.1918, displayName: 'Miami, FL, USA' },
  { keys: ['chicago'], lat: 41.8781, lon: -87.6298, displayName: 'Chicago, IL, USA' },
  { keys: ['houston'], lat: 29.7604, lon: -95.3698, displayName: 'Houston, TX, USA' },
  { keys: ['toronto'], lat: 43.6532, lon: -79.3832, displayName: 'Toronto, Canada' },
  { keys: ['paris', 'cdg', 'le havre'], lat: 48.8566, lon: 2.3522, displayName: 'Paris, France' },
  { keys: ['frankfurt'], lat: 50.1109, lon: 8.6821, displayName: 'Frankfurt, Germany' },
  { keys: ['hamburg'], lat: 53.5511, lon: 9.9937, displayName: 'Hamburg, Germany' },
  { keys: ['antwerp'], lat: 51.2194, lon: 4.4025, displayName: 'Antwerp, Belgium' },
  { keys: ['lagos', 'apapa', 'tin can'], lat: 6.5244, lon: 3.3792, displayName: 'Lagos, Nigeria' },
  { keys: ['abuja'], lat: 9.0765, lon: 7.3986, displayName: 'Abuja, Nigeria' },
  { keys: ['accra', 'tema'], lat: 5.6037, lon: -0.187, displayName: 'Accra, Ghana' },
  { keys: ['johannesburg', 'durban'], lat: -26.2041, lon: 28.0473, displayName: 'Johannesburg, South Africa' },
  { keys: ['cape town'], lat: -33.9249, lon: 18.4241, displayName: 'Cape Town, South Africa' },
  { keys: ['nairobi', 'mombasa'], lat: -1.2921, lon: 36.8219, displayName: 'Nairobi, Kenya' },
  { keys: ['sydney'], lat: -33.8688, lon: 151.2093, displayName: 'Sydney, Australia' },
  { keys: ['melbourne'], lat: -37.8136, lon: 144.9631, displayName: 'Melbourne, Australia' },
  { keys: ['istanbul'], lat: 41.0082, lon: 28.9784, displayName: 'Istanbul, Turkey' },
  { keys: ['mumbai', 'nhava sheva'], lat: 19.076, lon: 72.8777, displayName: 'Mumbai, India' },
  { keys: ['seoul', 'incheon', 'busan'], lat: 37.5665, lon: 126.978, displayName: 'Seoul, South Korea' },
  { keys: ['sao paulo', 'santos'], lat: -23.5505, lon: -46.6333, displayName: 'São Paulo, Brazil' },
  { keys: ['madrid'], lat: 40.4168, lon: -3.7038, displayName: 'Madrid, Spain' },
  { keys: ['milan', 'genoa'], lat: 45.4642, lon: 9.19, displayName: 'Milan, Italy' },
  { keys: ['zurich'], lat: 47.3769, lon: 8.5417, displayName: 'Zurich, Switzerland' },
  { keys: ['doha'], lat: 25.2854, lon: 51.531, displayName: 'Doha, Qatar' },
];

const geoCache = new Map<string, GeoPoint>();

export function matchPresetHub(query: string): GeoPoint | null {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return null;
  for (const hub of PRESET_HUBS) {
    if (hub.keys.some((k) => normalized.includes(k))) {
      return { lat: hub.lat, lon: hub.lon, displayName: hub.displayName, source: 'preset' };
    }
  }
  return null;
}

export async function geocodePlace(query: string, signal?: AbortSignal): Promise<GeoPoint | null> {
  const key = query.trim().toLowerCase();
  if (!key) return null;
  const cached = geoCache.get(key);
  if (cached) return cached;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    if (signal) {
      signal.addEventListener('abort', () => controller.abort(), { once: true });
    }
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query.trim())}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    clearTimeout(timeout);
    if (res.ok) {
      const items = (await res.json()) as Array<{ lat: string; lon: string; display_name: string }>;
      if (items[0]) {
        const point: GeoPoint = {
          lat: Number(items[0].lat),
          lon: Number(items[0].lon),
          displayName: items[0].display_name,
          source: 'nominatim',
        };
        if (Number.isFinite(point.lat) && Number.isFinite(point.lon)) {
          geoCache.set(key, point);
          return point;
        }
      }
    }
  } catch {
    // Fall back to built-in logistics hub coordinates when offline or rate-limited.
  }

  const preset = matchPresetHub(query);
  if (preset) {
    geoCache.set(key, preset);
    return preset;
  }
  return null;
}

export function computeBearing(from: { lat: number; lon: number }, to: { lat: number; lon: number }): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;
  const lat1 = toRad(from.lat);
  const lat2 = toRad(to.lat);
  const dLon = toRad(to.lon - from.lon);
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

export function compassLabel(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round(((deg % 360) + 360) % 360 / 45) % 8;
  return dirs[idx] ?? 'N';
}

export function haversineKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const h = sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLon * sinLon;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

export function buildOsmEmbedUrl(lat: number, lon: number, spanDeg = 0.2): string {
  const minLon = (lon - spanDeg).toFixed(5);
  const minLat = (lat - spanDeg * 0.7).toFixed(5);
  const maxLon = (lon + spanDeg).toFixed(5);
  const maxLat = (lat + spanDeg * 0.7).toFixed(5);
  return `https://www.openstreetmap.org/export/embed.html?bbox=${minLon}%2C${minLat}%2C${maxLon}%2C${maxLat}&layer=mapnik&marker=${lat.toFixed(5)}%2C${lon.toFixed(5)}`;
}

export function buildGoogleMapsEmbedUrl(query: string, zoom = 13): string {
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=${zoom}&output=embed`;
}

export function buildStreetViewUrl(lat: number, lon: number): string {
  return `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat.toFixed(6)},${lon.toFixed(6)}`;
}

export interface RouteDistanceMetrics {
  totalKm: number;
  leftKm: number;
  progress: number;
}

export async function calculateRouteMetrics(
  origin: string,
  destination: string,
  currentLocation?: string,
  signal?: AbortSignal,
): Promise<RouteDistanceMetrics | null> {
  const [orig, dest, curr] = await Promise.all([
    geocodePlace(origin, signal),
    geocodePlace(destination, signal),
    currentLocation?.trim() ? geocodePlace(currentLocation, signal) : Promise.resolve(null),
  ]);
  if (!orig || !dest) return null;
  const totalKm = Math.max(1, haversineKm(orig, dest));
  const activePoint = curr ?? orig;
  const leftKm = Math.min(totalKm, Math.max(0, haversineKm(activePoint, dest)));
  const progress = Math.max(0, Math.min(100, Math.round(((totalKm - leftKm) / totalKm) * 100)));
  return { totalKm, leftKm, progress };
}
