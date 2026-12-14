import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';

const mockNavigate = vi.fn();
const mockGetDashboard = vi.fn();
const mockCreateShipment = vi.fn();
const mockUpdateTracking = vi.fn();
const mockUpdateShipmentDetails = vi.fn();
const mockDeleteShipment = vi.fn();

vi.mock('@tanstack/react-router', async () => {
  const actual = await vi.importActual<typeof import('@tanstack/react-router')>('@tanstack/react-router');
  return {
    ...actual,
    createFileRoute: () => (opts: Record<string, unknown>) => ({ ...opts }),
    useNavigate: () => mockNavigate,
    useRouter: () => ({ invalidate: vi.fn() }),
    Link: ({ children, to, search, ...rest }: { children: React.ReactNode; to?: string; search?: Record<string, string>; [k: string]: unknown }) => (
      <a href={`${to ?? ''}${search?.['n'] ? `?n=${search['n']}` : ''}`} {...rest}>
        {children}
      </a>
    ),
  };
});

vi.mock('@tanstack/react-start', () => ({
  useServerFn: (fn: unknown) => fn,
  createServerFn: () => ({
    middleware: () => ({
      inputValidator: () => ({ handler: () => vi.fn() }),
      handler: () => vi.fn(),
    }),
    inputValidator: () => ({ handler: () => vi.fn() }),
  }),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: {
      signOut: vi.fn(() => Promise.resolve()),
    },
  },
}));

vi.mock('@/lib/shipments.functions', () => ({
  getDashboard: (...args: unknown[]) => mockGetDashboard(...args),
  createShipment: (...args: unknown[]) => mockCreateShipment(...args),
  updateTracking: (...args: unknown[]) => mockUpdateTracking(...args),
  updateShipmentDetails: (...args: unknown[]) => mockUpdateShipmentDetails(...args),
  deleteShipment: (...args: unknown[]) => mockDeleteShipment(...args),
  lookupShipment: vi.fn(),
}));

import { Route as AdminRoute } from '../routes/_authenticated/admin';
import { TrackForm } from '../components/TrackForm';
import { TrackingMapPanel } from '../components/TrackingMapPanel';

const initialShipments = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    number: 'CPC-EXP-2612-8492017',
    service: 'Express Delivery',
    origin: 'London, UK',
    destination: 'New York, USA',
    status: 'In transit',
    eta: '2026-12-20',
    progress: 45,
    distance_km: 5570,
    distance_left_km: 3060,
    current_location: 'Port of Rotterdam',
    created_at: '2026-12-10T10:00:00Z',
    updated_at: '2026-12-14T08:00:00Z',
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    number: 'CPC-FRT-2612-5510293',
    service: 'Freight & Cargo Services',
    origin: 'Singapore',
    destination: 'Dubai, UAE',
    status: 'Delivered',
    eta: '2026-12-12',
    progress: 100,
    distance_km: 5840,
    distance_left_km: 0,
    current_location: 'Dubai, UAE',
    created_at: '2026-12-05T10:00:00Z',
    updated_at: '2026-12-12T15:00:00Z',
  },
];

const initialEvents = [
  {
    id: 'ev-1',
    shipment_id: '11111111-1111-4111-8111-111111111111',
    status: 'In transit',
    location: 'Port of Rotterdam',
    note: 'Cleared terminal',
    occurred_at: '2026-12-14T08:00:00Z',
  },
];

function renderAdmin() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const AdminComponent = (AdminRoute as unknown as { component: React.ComponentType }).component;
  return render(
    <QueryClientProvider client={queryClient}>
      <React.Suspense fallback={<p>Loading…</p>}>
        <AdminComponent />
      </React.Suspense>
    </QueryClientProvider>,
  );
}

describe('Admin-to-User end-to-end workflow', () => {
  beforeAll(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(JSON.stringify([]), { status: 200 }))),
    );
    if (!HTMLDialogElement.prototype.showModal) {
      HTMLDialogElement.prototype.showModal = function showModal() {
        this.setAttribute('open', '');
      };
    }
    if (!HTMLDialogElement.prototype.close) {
      HTMLDialogElement.prototype.close = function close() {
        this.removeAttribute('open');
      };
    }
    if (!URL.createObjectURL) {
      URL.createObjectURL = vi.fn(() => 'blob:mock-csv');
    }
    if (!URL.revokeObjectURL) {
      URL.revokeObjectURL = vi.fn();
    }
  });

  beforeEach(() => {
    vi.clearAllMocks();
    mockGetDashboard.mockResolvedValue({
      admin: true,
      name: 'Operations Lead',
      shipments: initialShipments,
      events: initialEvents,
    });
    mockCreateShipment.mockResolvedValue({ id: '33333333-3333-4333-8333-333333333333' });
    mockUpdateTracking.mockResolvedValue({ saved: true });
    mockUpdateShipmentDetails.mockResolvedValue({ updated: true });
    mockDeleteShipment.mockResolvedValue({ deleted: true });
  });

  it('supports KPI filtering, CSV export, creating shipments with contacts & auto-km, updating tracking, and user lookup', async () => {
    renderAdmin();

    // Dashboard loads with KPI strip and table
    expect(await screen.findByText('Welcome, Operations Lead')).toBeInTheDocument();
    const table = screen.getByRole('table');
    expect(within(table).getByText('CPC-EXP-2612-8492017')).toBeInTheDocument();
    expect(within(table).getByText('CPC-FRT-2612-5510293')).toBeInTheDocument();

    // Filter by Active KPI card
    fireEvent.click(screen.getByRole('button', { name: /Active/i }));
    expect(within(table).getByText('CPC-EXP-2612-8492017')).toBeInTheDocument();
    expect(within(table).queryByText('CPC-FRT-2612-5510293')).not.toBeInTheDocument();

    // Reset via Total KPI card
    fireEvent.click(screen.getByRole('button', { name: /All shipments/i }));
    expect(within(table).getByText('CPC-FRT-2612-5510293')).toBeInTheDocument();

    // Export CSV works
    fireEvent.click(screen.getByRole('button', { name: /Export CSV/i }));
    expect(await screen.findByText(/Exported 2 shipments to CSV/i)).toBeInTheDocument();

    // Open New Shipment modal & verify realistic tracking code + sender/receiver requirement + auto-distance
    fireEvent.click(screen.getByRole('button', { name: /New shipment/i }));
    const trackingInput = screen.getByLabelText('Tracking number') as HTMLInputElement;
    expect(trackingInput.value).toMatch(/^CPC-DOM-\d{4}-[A-F0-9]{32}$/);

    const createDialog = trackingInput.closest('dialog')!;
    fireEvent.change(within(createDialog).getByLabelText(/Service/i), {
      target: { value: 'Express Delivery' },
    });
    expect(trackingInput.value).toMatch(/^CPC-EXP-\d{4}-[A-F0-9]{32}$/);

    fireEvent.change(within(createDialog).getByLabelText(/Origin city \/ country/i), {
      target: { value: 'London, UK' },
    });
    fireEvent.change(within(createDialog).getByLabelText(/Destination city \/ country/i), {
      target: { value: 'New York, USA' },
    });

    // Wait for debounced auto-distance calculation
    const distInput = within(createDialog).getByLabelText(/Total distance \(km\)/i) as HTMLInputElement;
    await waitFor(() => expect(Number(distInput.value)).toBeGreaterThan(5000), { timeout: 2000 });

    // Fill required Sender & Receiver contact details
    fireEvent.change(within(createDialog).getByLabelText(/Sender full name/i), {
      target: { value: 'Alice Vance' },
    });
    fireEvent.change(within(createDialog).getByLabelText(/Sender phone or email/i), {
      target: { value: '+44 20 7946 0192' },
    });
    fireEvent.change(within(createDialog).getByLabelText(/Receiver full name/i), {
      target: { value: 'Marcus Chen' },
    });
    fireEvent.change(within(createDialog).getByLabelText(/Receiver phone or email/i), {
      target: { value: '+1 212 555 0148' },
    });

    fireEvent.click(within(createDialog).getByRole('button', { name: /Create shipment/i }));
    await waitFor(() => expect(mockCreateShipment).toHaveBeenCalledTimes(1));
    expect(mockCreateShipment.mock.calls[0]?.[0]).toEqual({
      data: expect.objectContaining({
        service: 'Express Delivery',
        origin: 'London, UK',
        destination: 'New York, USA',
        senderName: 'Alice Vance',
        senderContact: '+44 20 7946 0192',
        receiverName: 'Marcus Chen',
        receiverContact: '+1 212 555 0148',
      }),
    });

    // Select an existing shipment and post a tracking update
    fireEvent.click(within(table).getByText('CPC-EXP-2612-8492017'));
    expect(await screen.findByText('Selected Shipment')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Out for delivery' }));
    fireEvent.click(screen.getByRole('button', { name: /Save tracking update/i }));
    await waitFor(() => expect(mockUpdateTracking).toHaveBeenCalledTimes(1));
    expect(mockUpdateTracking.mock.calls[0]?.[0]).toEqual({
      data: expect.objectContaining({
        id: '11111111-1111-4111-8111-111111111111',
        status: 'Out for delivery',
        progress: 85,
      }),
    });

    // Edit metadata in Details tab
    fireEvent.click(screen.getByRole('tab', { name: /Details/i }));
    fireEvent.click(screen.getByRole('button', { name: /Save shipment details/i }));
    await waitFor(() => expect(mockUpdateShipmentDetails).toHaveBeenCalledTimes(1));

    // Preview Map & Log tab
    fireEvent.click(screen.getByRole('tab', { name: /Map & Log/i }));
    expect(screen.getByText('Live Current Address')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Tracking History/i })).toBeInTheDocument();

    // Delete shipment with confirmation modal
    fireEvent.click(screen.getByRole('button', { name: /Delete shipment CPC-EXP-2612-8492017/i }));
    expect(screen.getByText('Delete shipment?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Delete shipment' }));
    await waitFor(() => expect(mockDeleteShipment).toHaveBeenCalledTimes(1));
    expect(mockDeleteShipment.mock.calls[0]?.[0]).toEqual({
      data: { id: '11111111-1111-4111-8111-111111111111' },
    });
  }, 15000);

  it('lets a customer enter the tracking code and view live map, city view, bold address, and moving route arrow', () => {
    render(
      <>
        <TrackForm />
        <TrackingMapPanel
          shipment={{
            number: 'CPC-EXP-2612-8492017',
            service: 'Express Delivery',
            origin: 'London, UK',
            destination: 'New York, USA',
            status: 'Out for delivery',
            eta: '2026-12-20',
            progress: 85,
            distance_km: 5570,
            distance_left_km: 835,
            current_location: 'JFK Cargo Terminal, New York',
            updated_at: '2026-12-14T10:00:00Z',
            events: [
              {
                date: '2026-12-14T10:00:00Z',
                status: 'Out for delivery',
                location: 'JFK Cargo Terminal, New York',
                note: 'Dispatched for final delivery',
              },
            ],
          }}
        />
      </>,
    );

    const input = screen.getByLabelText('Tracking number');
    fireEvent.change(input, { target: { value: 'CPC-EXP-2612-8492017' } });
    fireEvent.click(screen.getByRole('button', { name: /Track Shipment/i }));
    expect(mockNavigate).toHaveBeenCalledWith({ to: '/track', search: { n: 'CPC-EXP-2612-8492017' } });

    expect(screen.getAllByText('JFK Cargo Terminal, New York').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByTitle('Moving toward New York, USA')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /City View/i }));
    expect(screen.getByTitle('City view map of JFK Cargo Terminal, New York')).toBeInTheDocument();
  });
});
