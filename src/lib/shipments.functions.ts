import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { Database } from '@/integrations/supabase/types';
import { publicShipment, shipmentDetailsInput, shipmentInput, trackingNumber, updateInput } from './shipments';

export const lookupShipment = createServerFn({ method: 'GET' })
  .inputValidator((value) => trackingNumber.parse(value))
  .handler(async ({ data }) => {
    const key = process.env['SUPABASE_PUBLISHABLE_KEY']!;
    const client = createClient<Database>(process.env['SUPABASE_URL']!, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const headers = new Headers(init?.headers);
          if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) {
            headers.delete('Authorization');
          }
          headers.set('apikey', key);
          return fetch(input, { ...init, headers });
        },
      },
    });
    const result = await client.rpc('track_shipment', { _number: data });
    if (result.error) throw new Error('Tracking is temporarily unavailable. Please try again.');
    return result.data ? publicShipment.parse(result.data) : null;
  });

export const getDashboard = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: admin, error } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    if (error) throw new Error('Unable to check administrator access.');
    const profile = await context.supabase.from('profiles').select('display_name').eq('id', context.userId).single();
    if (!admin) return { admin: false, name: profile.data?.display_name ?? '', shipments: [], events: [] };
    const shipments = await context.supabase.from('shipments').select('*').order('created_at', { ascending: false }).limit(200);
    if (shipments.error) throw new Error('Unable to load shipments.');
    const ids = shipments.data.map((s) => s.id);
    const events = ids.length
      ? await context.supabase.from('tracking_events').select('*').in('shipment_id', ids).order('occurred_at', { ascending: false }).limit(1000)
      : { data: [], error: null };
    if (events.error) throw new Error('Unable to load tracking history.');
    return { admin: true, name: profile.data?.display_name ?? '', shipments: shipments.data, events: events.data ?? [] };
  });

export const createShipment = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((value) => shipmentInput.parse(value))
  .handler(async ({ context, data }) => {
    const role = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    if (role.error || !role.data) throw new Error('Administrator access required.');
    const result = await context.supabase
      .from('shipments')
      .insert({
        number: data.number,
        service: data.service,
        origin: data.origin,
        destination: data.destination,
        eta: data.eta || null,
        current_location: data.currentLocation || data.origin,
        distance_km: data.distance,
        distance_left_km: data.distance,
      })
      .select('id')
      .single();
    if (result.error) throw new Error(result.error.code === '23505' ? 'This tracking number already exists.' : 'Unable to save shipment.');
    // Admin-only event notes; the public tracking RPC never projects this field.
    const contactNote = `Sender: ${data.senderName} (${data.senderContact}) | Receiver: ${data.receiverName} (${data.receiverContact})`.slice(0, 500);
    await context.supabase.from('tracking_events').insert({
      shipment_id: result.data.id,
      status: 'Shipment created',
      location: data.currentLocation || data.origin,
      note: contactNote,
    });
    return result.data;
  });

export const updateShipmentDetails = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((value) => shipmentDetailsInput.parse(value))
  .handler(async ({ context, data }) => {
    const role = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    if (role.error || !role.data) throw new Error('Administrator access required.');
    const result = await context.supabase
      .from('shipments')
      .update({
        service: data.service,
        origin: data.origin,
        destination: data.destination,
        eta: data.eta,
        current_location: data.currentLocation,
        distance_km: data.distance,
        distance_left_km: data.distanceLeft,
        updated_at: new Date().toISOString(),
      })
      .eq('id', data.id)
      .select('id')
      .single();
    if (result.error) throw new Error('Unable to update shipment details.');
    return { updated: true };
  });

export const updateTracking = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((value) => updateInput.parse(value))
  .handler(async ({ context, data }) => {
    const role = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    if (role.error || !role.data) throw new Error('Administrator access required.');
    const result = await context.supabase.rpc('save_tracking', {
      _id: data.id,
      _status: data.status,
      _location: data.location,
      _note: data.note,
      _progress: data.progress as number,
      _distance: data.distance as number,
      _distance_left: data.distanceLeft as number,
      _eta: data.eta as string,
      _occurred_at: data.occurredAt as string,
    });
    if (result.error) throw new Error('Unable to save tracking update.');
    return { saved: true };
  });

export const deleteShipment = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((value) => z.object({ id: z.uuid() }).parse(value))
  .handler(async ({ context, data }) => {
    const result = await context.supabase.rpc('delete_shipment', { _id: data.id });
    if (result.error) {
      throw new Error(result.error.message.includes('Administrator') ? 'Administrator access required.' : 'Unable to delete shipment.');
    }
    return { deleted: true };
  });
