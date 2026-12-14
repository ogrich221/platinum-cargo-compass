import { z } from 'zod';

export const STATUSES = ['Shipment created', 'Collected', 'In transit', 'Out for delivery', 'Delivered', 'On hold'] as const;

export const trackingNumber = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9-]{12,64}$/, 'Use 12–64 letters, numbers or hyphens.');

const SERVICE_CODES: Record<string, string> = {
  'Domestic Courier Delivery': 'DOM',
  'International Shipping': 'INT',
  'Express Delivery': 'EXP',
  'Corporate Logistics': 'COR',
  'Freight & Cargo Services': 'FRT',
  'Document Delivery': 'DOC',
};

export function generateTrackingCode(service?: string, now = new Date()): string {
  const code = (service && SERVICE_CODES[service]) || 'CGO';
  const yy = String(now.getUTCFullYear()).slice(-2);
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  const sixDigits = String((buf[0]! % 900000) + 100000);
  // Mod-10 check digit over the 6-digit serial for an authentic waybill format
  let sum = 0;
  for (let i = 0; i < sixDigits.length; i++) {
    sum += Number(sixDigits[i]) * (i + 1);
  }
  const checkDigit = sum % 10;
  return `CPC-${code}-${yy}${mm}-${sixDigits}${checkDigit}`;
}

const optNum = (max: number) =>
  z
    .union([z.literal(''), z.coerce.number().min(0).max(max)])
    .optional()
    .transform((v) => (v === '' || v === undefined ? null : v));

export const shipmentInput = z
  .object({
    number: trackingNumber,
    service: z.string().trim().min(1).max(100),
    origin: z.string().trim().min(1, 'Origin is required.').max(200),
    destination: z.string().trim().min(1, 'Destination is required.').max(200),
    eta: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal('')),
    currentLocation: z.string().trim().max(200).optional(),
    distance: optNum(100000),
    senderName: z.string().trim().min(2, 'Sender full name is required.').max(120),
    senderContact: z.string().trim().min(5, 'Sender phone or email is required.').max(120),
    receiverName: z.string().trim().min(2, 'Receiver full name is required.').max(120),
    receiverContact: z.string().trim().min(5, 'Receiver phone or email is required.').max(120),
  });

export const shipmentDetailsInput = z
  .object({
    id: z.uuid(),
    service: z.string().trim().min(1).max(100),
    origin: z.string().trim().min(1).max(200),
    destination: z.string().trim().min(1).max(200),
    eta: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .or(z.literal(''))
      .optional()
      .transform((v) => v || null),
    currentLocation: z.string().trim().max(200).optional().transform((v) => v ?? ''),
    distance: optNum(100000),
    distanceLeft: optNum(100000),
  })
  .refine((v) => v.distance === null || v.distanceLeft === null || v.distanceLeft <= v.distance, {
    message: 'Distance remaining cannot be more than the total distance.',
  });

export const updateInput = z
  .object({
    id: z.uuid(),
    status: z.enum(STATUSES),
    location: z.string().trim().min(1).max(200),
    note: z.string().trim().max(500),
    progress: optNum(100).refine((v) => v === null || Number.isInteger(v), 'Percentage must be a whole number.'),
    distance: optNum(100000),
    distanceLeft: optNum(100000),
    eta: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .or(z.literal(''))
      .optional()
      .transform((v) => v || null),
    occurredAt: z
      .string()
      .optional()
      .transform((v, ctx) => {
        if (!v) return null;
        const d = new Date(v);
        if (Number.isNaN(d.getTime())) {
          ctx.addIssue({ code: 'custom', message: 'Enter a valid date and time.' });
          return z.NEVER;
        }
        return d.toISOString();
      }),
  })
  .refine((v) => v.distance === null || v.distanceLeft === null || v.distanceLeft <= v.distance, {
    message: 'Distance remaining cannot be more than the total distance.',
  });

export const publicShipment = z.object({
  number: z.string(),
  service: z.string(),
  origin: z.string(),
  destination: z.string(),
  status: z.string(),
  eta: z.string().nullable(),
  progress: z.number().nullable().optional(),
  distance_km: z.number().nullable().optional(),
  distance_left_km: z.number().nullable().optional(),
  current_location: z.string().optional(),
  updated_at: z.string().optional(),
  // Defense in depth: even a legacy RPC response cannot expose private notes.
  events: z.array(z.object({ date: z.string(), status: z.string(), location: z.string(), note: z.unknown().transform(() => '') })),
});

export function displayProgress(s: { status: string; progress?: number | null | undefined }) {
  return s.progress ?? shipmentProgress(s.status);
}

export function shipmentProgress(status: string) {
  return (
    (
      {
        'Shipment created': 5,
        Collected: 20,
        'In transit': 60,
        'Out for delivery': 85,
        Delivered: 100,
        'On hold': 40,
      } as Record<string, number>
    )[status] ?? 0
  );
}

export function isShipmentOverdue(s: { eta: string | null; status: string }, todayIso = new Date().toISOString().slice(0, 10)): boolean {
  if (!s.eta || s.status === 'Delivered') return false;
  return s.eta < todayIso;
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = value == null ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replaceAll('"', '""')}"`;
  }
  return safe;
}

export function shipmentsToCsv(
  shipments: Array<{
    number: string;
    service: string;
    origin: string;
    destination: string;
    status: string;
    progress?: number | null;
    current_location?: string;
    distance_km?: number | null;
    distance_left_km?: number | null;
    eta: string | null;
    updated_at: string;
  }>,
): string {
  const headers = [
    'Tracking Number',
    'Service',
    'Origin',
    'Destination',
    'Status',
    'Progress (%)',
    'Current Location',
    'Total Distance (km)',
    'Distance Left (km)',
    'ETA',
    'Last Updated',
  ];
  const rows = shipments.map((s) =>
    [
      s.number,
      s.service,
      s.origin,
      s.destination,
      s.status,
      displayProgress(s),
      s.current_location ?? '',
      s.distance_km ?? '',
      s.distance_left_km ?? '',
      s.eta ?? '',
      s.updated_at,
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  return [headers.join(','), ...rows].join('\r\n');
}
