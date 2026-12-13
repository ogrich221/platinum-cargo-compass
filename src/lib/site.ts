export const BRAND = "Chartered Platinum Cargo";

export const SERVICES = [
  { title: "Domestic Courier Delivery", text: "Fast, dependable parcel delivery from one city to the next." },
  { title: "International Shipping", text: "Documents, parcels and commercial shipments — beyond borders." },
  { title: "Express Delivery", text: "Priority handling for the deliveries that simply cannot wait." },
  { title: "Corporate Logistics", text: "Flexible logistics that work as hard as your business does." },
  { title: "Freight & Cargo Services", text: "Dependable solutions for larger goods and bulk consignments." },
  { title: "Document Delivery", text: "Important paperwork. Secure handling. Complete peace of mind." },
];

export type TrackingEvent = { date: string; location: string; status: string };
export type Shipment = {
  number: string;
  service: string;
  origin: string;
  destination: string;
  status: string;
  progress: number;
  eta: string;
  events: TrackingEvent[];
};

const SHIPMENTS: Shipment[] = [
  {
    number: "CPC-EXP-772910",
    service: "Express Delivery",
    origin: "London, United Kingdom",
    destination: "New York, United States",
    status: "In transit",
    progress: 60,
    eta: "Dec 16, 2026",
    events: [
      { date: "Dec 13, 2026 · 08:40", location: "JFK Air Cargo Hub", status: "Arrived at destination country" },
      { date: "Dec 12, 2026 · 22:15", location: "London Heathrow", status: "Departed on flight" },
      { date: "Dec 12, 2026 · 14:02", location: "London Heathrow", status: "Customs export cleared" },
      { date: "Dec 11, 2026 · 10:30", location: "London, UK", status: "Shipment collected" },
    ],
  },
  {
    number: "CPC-PRI-482015",
    service: "Freight & Cargo Services",
    origin: "Rotterdam, Netherlands",
    destination: "Dubai, UAE",
    status: "Delivered",
    progress: 100,
    eta: "Delivered Dec 9, 2026",
    events: [
      { date: "Dec 9, 2026 · 11:20", location: "Dubai, UAE", status: "Delivered — signed by recipient" },
      { date: "Dec 8, 2026 · 07:45", location: "Jebel Ali Port", status: "Out for delivery" },
      { date: "Nov 28, 2026 · 16:00", location: "Port of Rotterdam", status: "Loaded on vessel" },
      { date: "Nov 26, 2026 · 09:10", location: "Rotterdam, NL", status: "Shipment collected" },
    ],
  },
];

export const SAMPLE_NUMBERS = SHIPMENTS.map((s) => s.number);

export function findShipment(query: string): Shipment | undefined {
  const q = query.trim().toUpperCase();
  return SHIPMENTS.find((s) => s.number === q);
}
