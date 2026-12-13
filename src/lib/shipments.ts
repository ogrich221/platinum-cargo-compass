import { z } from 'zod';
export const STATUSES = ['Shipment created', 'Collected', 'In transit', 'Out for delivery', 'Delivered', 'On hold'] as const;
export const trackingNumber = z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{12,64}$/, 'Use 12–64 letters, numbers or hyphens.');
export const shipmentInput = z.object({ number: trackingNumber, service: z.string().trim().min(1).max(100), origin: z.string().trim().min(1).max(200), destination: z.string().trim().min(1).max(200), eta: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal('')) });
export const updateInput = z.object({ id: z.uuid(), status: z.enum(STATUSES), location: z.string().trim().min(1).max(200), note: z.string().trim().max(500) });
export const publicShipment = z.object({ number: z.string(), service: z.string(), origin: z.string(), destination: z.string(), status: z.string(), eta: z.string().nullable(), events: z.array(z.object({ date: z.string(), status: z.string(), location: z.string(), note: z.string() })) });
export function shipmentProgress(status: string) { return ({ 'Shipment created': 5, Collected: 20, 'In transit': 60, 'Out for delivery': 85, Delivered: 100, 'On hold': 40 } as Record<string, number>)[status] ?? 0; }
