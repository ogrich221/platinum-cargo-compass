import { describe, expect, it, vi } from 'vitest';
import {
  generateTrackingCode,
  isShipmentOverdue,
  newTrackingNumber,
  publicShipment,
  shipmentDetailsInput,
  shipmentInput,
  shipmentProgress,
  shipmentsToCsv,
  trackingNumber,
  updateInput,
} from '../lib/shipments';
import {
  buildOsmEmbedUrl,
  buildStreetViewUrl,
  calculateRouteMetrics,
  compassLabel,
  computeBearing,
  haversineKm,
  matchPresetHub,
} from '../lib/geo';

describe('shipment tracking rules', () => {
  it('never exposes private notes or contacts in public shipment responses', () => {
    const result = publicShipment.parse({
      number: 'CPC-EXP-772910', service: 'Express Delivery', origin: 'London',
      destination: 'New York', status: 'Shipment created', eta: null,
      events: [{ date: '2026-12-14T12:00:00Z', status: 'Shipment created', location: 'London',
        note: 'Sender: Private Person (private@example.test) | Receiver: Other Person (+1 555 0100)' }],
    });
    expect(result.events[0]?.note).toBe('');
    expect(JSON.stringify(result)).not.toContain('private@example.test');
    expect(result.events[0]?.location).toBe('London');
  });
  it('normalizes tracking numbers for exact customer lookup', () => {
    expect(trackingNumber.parse('  cpc-exp-772910 ')).toBe('CPC-EXP-772910');
  });
  it('requires a sufficiently long tracking number', () => {
    expect(trackingNumber.safeParse('CPC').success).toBe(false);
  });
  it('requires origin, destination, and sender/receiver contact details for shipment creation', () => {
    expect(
      shipmentInput.safeParse({
        number: 'CPC-EXP-2612-0123456789ABCDEF0123456789ABCDEF',
        service: 'Express Delivery',
        origin: '',
        destination: 'New York',
        eta: '',
        senderName: 'Alice Vance',
        senderContact: '+44 20 7946 0192',
        receiverName: 'Marcus Chen',
        receiverContact: '+1 212 555 0148',
      }).success,
    ).toBe(false);

    expect(
      shipmentInput.safeParse({
        number: 'CPC-EXP-2612-0123456789ABCDEF0123456789ABCDEF',
        service: 'Express Delivery',
        origin: 'London, UK',
        destination: 'New York, USA',
        eta: '',
        senderName: '',
        senderContact: '',
        receiverName: 'Marcus Chen',
        receiverContact: '+1 212 555 0148',
      }).success,
    ).toBe(false);

    expect(
      shipmentInput.safeParse({
        number: 'CPC-EXP-2612-0123456789ABCDEF0123456789ABCDEF',
        service: 'Express Delivery',
        origin: 'London, UK',
        destination: 'New York, USA',
        eta: '',
        senderName: 'Alice Vance',
        senderContact: '+44 20 7946 0192',
        receiverName: 'Marcus Chen',
        receiverContact: '+1 212 555 0148',
      }).success,
    ).toBe(true);
  });
  it('requires a location for tracking updates', () => {
    expect(
      updateInput.safeParse({
        id: '67c2a6d7-6d62-4a33-a732-0f158a9b0101',
        status: 'Delivered',
        location: '',
        note: '',
      }).success,
    ).toBe(false);
  });
  it('rejects unsupported tracking statuses', () => {
    expect(
      updateInput.safeParse({
        id: '67c2a6d7-6d62-4a33-a732-0f158a9b0101',
        status: 'Unknown',
        location: 'London',
        note: '',
      }).success,
    ).toBe(false);
  });
  it('rejects a progress percentage above 100', () => {
    expect(
      updateInput.safeParse({
        id: '67c2a6d7-6d62-4a33-a732-0f158a9b0101',
        status: 'In transit',
        location: 'London',
        note: '',
        progress: '120',
      }).success,
    ).toBe(false);
  });
  it('rejects more distance left than total distance', () => {
    expect(
      updateInput.safeParse({
        id: '67c2a6d7-6d62-4a33-a732-0f158a9b0101',
        status: 'In transit',
        location: 'London',
        note: '',
        distance: '100',
        distanceLeft: '150',
      }).success,
    ).toBe(false);
  });
  it('shows delivered shipments as complete', () => {
    expect(shipmentProgress('Delivered')).toBe(100);
  });
  it('validates shipment details edits and rejects invalid remaining distance', () => {
    expect(
      shipmentDetailsInput.safeParse({
        id: '67c2a6d7-6d62-4a33-a732-0f158a9b0101',
        service: 'Express Delivery',
        origin: 'London, UK',
        destination: 'New York, USA',
        eta: '2026-12-20',
        currentLocation: 'Port of Rotterdam',
        distance: '500',
        distanceLeft: '600',
      }).success,
    ).toBe(false);

    expect(
      shipmentDetailsInput.safeParse({
        id: '67c2a6d7-6d62-4a33-a732-0f158a9b0101',
        service: 'Express Delivery',
        origin: 'London, UK',
        destination: 'New York, USA',
        eta: '2026-12-20',
        currentLocation: 'Port of Rotterdam',
        distance: '500',
        distanceLeft: '200',
      }).success,
    ).toBe(true);
  });
  it('detects overdue shipments unless delivered', () => {
    expect(isShipmentOverdue({ eta: '2026-12-01', status: 'In transit' }, '2026-12-14')).toBe(true);
    expect(isShipmentOverdue({ eta: '2026-12-01', status: 'Delivered' }, '2026-12-14')).toBe(false);
    expect(isShipmentOverdue({ eta: null, status: 'In transit' }, '2026-12-14')).toBe(false);
  });
  it('exports shipments to CSV with formula-injection protection', () => {
    const csv = shipmentsToCsv([
      {
        number: 'CPC-123456789012',
        service: 'Express Delivery',
        origin: 'London, UK',
        destination: 'New York, USA',
        status: 'In transit',
        progress: 60,
        current_location: '=HYPERLINK("bad")',
        distance_km: 5570,
        distance_left_km: 2200,
        eta: '2026-12-20',
        updated_at: '2026-12-14T08:00:00Z',
      },
    ]);
    expect(csv).toContain('Tracking Number,Service,Origin');
    expect(csv).toContain("'=HYPERLINK");
    expect(csv).toContain('"London, UK"');
  });
  it('generates service-coded tracking numbers with 128-bit random tokens', () => {
    const fixedDate = new Date('2026-12-14T12:00:00Z');
    const exp = generateTrackingCode('Express Delivery', fixedDate);
    const frt = generateTrackingCode('Freight & Cargo Services', fixedDate);
    const intl = generateTrackingCode('International Shipping', fixedDate);
    expect(exp).toMatch(/^CPC-EXP-2612-[A-F0-9]{32}$/);
    expect(frt).toMatch(/^CPC-FRT-2612-[A-F0-9]{32}$/);
    expect(intl).toMatch(/^CPC-INT-2612-[A-F0-9]{32}$/);
    expect(trackingNumber.safeParse(exp).success).toBe(true);
    expect(trackingNumber.safeParse(frt).success).toBe(true);
    expect(trackingNumber.safeParse(intl).success).toBe(true);
  });
  it('preserves every random byte rather than reducing the token to a serial', () => {
    const random = vi.spyOn(crypto, 'getRandomValues').mockImplementation((array) => {
      if (!(array instanceof Uint8Array) || array.length !== 16) throw new Error('Expected 16 random bytes');
      array.set([0, 1, 2, 3, 4, 5, 6, 7, 128, 129, 130, 131, 252, 253, 254, 255]);
      return array;
    });
    try {
      expect(generateTrackingCode('Express Delivery', new Date('2026-12-14T12:00:00Z')))
        .toBe('CPC-EXP-2612-000102030405060780818283FCFDFEFF');
      expect(random).toHaveBeenCalledTimes(1);
    } finally {
      random.mockRestore();
    }
  });
  it('rejects guessable codes for new shipments while preserving existing lookup until approved', () => {
    expect(newTrackingNumber.safeParse('CPC-EXP-2612-8492017').success).toBe(false);
    expect(newTrackingNumber.safeParse('CPC-EXP-2612-0123456789ABCDEF0123456789ABCDEF').success).toBe(true);
    expect(trackingNumber.safeParse('CPC-EXP-2612-8492017').success).toBe(true);
    expect(shipmentInput.safeParse({
      number: 'CPC-EXP-2612-8492017', service: 'Express Delivery', origin: 'London', destination: 'New York', eta: '',
      senderName: 'Sender Name', senderContact: 'sender@example.test', receiverName: 'Receiver Name', receiverContact: 'receiver@example.test',
    }).success).toBe(false);
  });
});

describe('geo tracking helpers', () => {
  it('matches built-in logistics hubs and computes distance & bearing', () => {
    const london = matchPresetHub('Port of London, UK');
    const ny = matchPresetHub('New York, USA');
    expect(london).not.toBeNull();
    expect(ny).not.toBeNull();
    const km = haversineKm(london!, ny!);
    expect(km).toBeGreaterThan(5000);
    expect(km).toBeLessThan(6000);
    const bearing = computeBearing(london!, ny!);
    expect(compassLabel(bearing)).toBe('W');
  });
  it('builds OpenStreetMap embed and Google Street View 360 URLs', () => {
    const osm = buildOsmEmbedUrl(51.5074, -0.1278, 0.2);
    expect(osm).toContain('openstreetmap.org/export/embed.html');
    expect(osm).toContain('marker=51.50740%2C-0.12780');
    const sv = buildStreetViewUrl(51.5074, -0.1278);
    expect(sv).toBe('https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=51.507400,-0.127800');
  });
  it('auto-calculates route km and progress from location to destination', async () => {
    const metrics = await calculateRouteMetrics('London, UK', 'New York, USA', 'Dublin, Ireland');
    // Even if offline, London & New York resolve via preset hubs
    const presetMetrics = await calculateRouteMetrics('London, UK', 'New York, USA', 'London, UK');
    expect(presetMetrics).not.toBeNull();
    expect(presetMetrics!.totalKm).toBeGreaterThan(5000);
    expect(presetMetrics!.leftKm).toBe(presetMetrics!.totalKm);
    expect(presetMetrics!.progress).toBe(0);
    if (metrics) {
      expect(metrics.totalKm).toBeGreaterThan(5000);
      expect(metrics.leftKm).toBeLessThanOrEqual(metrics.totalKm);
    }
  });
});
