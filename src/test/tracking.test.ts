import { describe, expect, it } from 'vitest';
import { shipmentInput, trackingNumber, updateInput, shipmentProgress } from '../lib/shipments';
describe('shipment tracking rules', () => {
  it('normalizes tracking numbers for exact customer lookup', () => { expect(trackingNumber.parse('  cpc-exp-772910 ')).toBe('CPC-EXP-772910'); });
  it('requires a sufficiently long tracking number', () => { expect(trackingNumber.safeParse('CPC').success).toBe(false); });
  it('requires origin and destination for shipment creation', () => { expect(shipmentInput.safeParse({ number: 'CPC-EXP-772910', service: 'Express Delivery', origin: '', destination: 'New York', eta: '' }).success).toBe(false); });
  it('requires a location for tracking updates', () => { expect(updateInput.safeParse({ id: '67c2a6d7-6d62-4a33-a732-0f158a9b0101', status: 'Delivered', location: '', note: '' }).success).toBe(false); });
  it('rejects unsupported tracking statuses', () => { expect(updateInput.safeParse({ id: '67c2a6d7-6d62-4a33-a732-0f158a9b0101', status: 'Unknown', location: 'London', note: '' }).success).toBe(false); });
  it('rejects a progress percentage above 100', () => { expect(updateInput.safeParse({ id: '67c2a6d7-6d62-4a33-a732-0f158a9b0101', status: 'In transit', location: 'London', note: '', progress: '120' }).success).toBe(false); });
  it('rejects more distance left than total distance', () => { expect(updateInput.safeParse({ id: '67c2a6d7-6d62-4a33-a732-0f158a9b0101', status: 'In transit', location: 'London', note: '', distance: '100', distanceLeft: '150' }).success).toBe(false); });
  it('shows delivered shipments as complete', () => { expect(shipmentProgress('Delivered')).toBe(100); });
});
