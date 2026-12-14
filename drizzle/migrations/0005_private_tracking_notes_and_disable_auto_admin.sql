CREATE OR REPLACE FUNCTION public.track_shipment(_number text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
SELECT jsonb_build_object(
 'number',s.number,'service',s.service,'origin',s.origin,'destination',s.destination,
 'status',s.status,'eta',s.eta,'progress',s.progress,'distance_km',s.distance_km,
 'distance_left_km',s.distance_left_km,'current_location',s.current_location,'updated_at',s.updated_at,
 'events',coalesce((SELECT jsonb_agg(jsonb_build_object('date',e.occurred_at,'location',e.location,'status',e.status,'note','') ORDER BY e.occurred_at DESC) FROM public.tracking_events e WHERE e.shipment_id=s.id),'[]'::jsonb))
FROM public.shipments s WHERE s.number=upper(trim(_number)) AND trim(_number) ~ '^[A-Za-z0-9-]{12,64}$' LIMIT 1;
$$;
COMMENT ON FUNCTION public.track_shipment(text) IS 'Public exact-number tracking projection. Free-text notes and contact details are private and never returned.';
CREATE OR REPLACE FUNCTION public.claim_first_admin()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path TO 'public' AS $$
BEGIN
 RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.claim_first_admin() FROM public, anon, authenticated;
COMMENT ON FUNCTION public.claim_first_admin() IS 'DEPRECATED: automatic administrator assignment is disabled. Administrator roles require explicit trusted provisioning.';