import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TrackingMapPanel } from '../components/TrackingMapPanel';

vi.stubGlobal(
  'fetch',
  vi.fn(() => Promise.resolve(new Response(JSON.stringify([]), { status: 200 }))),
);

const sampleShipment = {
  number: 'CPC-EXP-2612-8492017',
  service: 'Express Delivery',
  origin: 'London, UK',
  destination: 'New York, USA',
  status: 'In transit',
  eta: '2026-12-20',
  progress: 60,
  distance_km: 5570,
  distance_left_km: 2228,
  current_location: 'Port of Rotterdam, Berth 4',
  updated_at: '2026-12-14T12:00:00Z',
  events: [
    {
      date: '2026-12-14T12:00:00Z',
      status: 'In transit',
      location: 'Port of Rotterdam, Berth 4',
      note: 'Departed terminal',
    },
    {
      date: '2026-12-13T09:00:00Z',
      status: 'Collected',
      location: 'London, UK',
      note: 'Collected from shipper',
    },
  ],
};

describe('TrackingMapPanel', () => {
  it('displays the bold current address, route corridor, and moving arrow indicator', () => {
    render(<TrackingMapPanel shipment={sampleShipment} />);

    expect(screen.getByText('Live Current Address')).toBeInTheDocument();
    expect(screen.getAllByText('Port of Rotterdam, Berth 4').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '60');
    expect(screen.getByTitle('Moving toward New York, USA')).toBeInTheDocument();
    expect(screen.getByTitle('Live location map for Port of Rotterdam, Berth 4')).toBeInTheDocument();
  });

  it('switches cleanly between Live Location Map and City View without 360° view', () => {
    render(<TrackingMapPanel shipment={sampleShipment} />);

    expect(screen.queryByRole('tab', { name: /360/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /City View/i }));
    expect(screen.getByTitle('City view map of Port of Rotterdam, Berth 4')).toBeInTheDocument();
    expect(screen.getByText('City Telemetry')).toBeInTheDocument();
  });
});
