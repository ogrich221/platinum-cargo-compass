ALTER TABLE public.shipments ADD COLUMN progress integer CHECK (progress BETWEEN 0 AND 100), ADD COLUMN distance_km numeric CHECK (distance_km >= 0), ADD COLUMN distance_left_km numeric CHECK (distance_left_km >= 0), ADD COLUMN current_location text NOT NULL DEFAULT '';
CREATE OR REPLACE FUNCTION public.save_tracking(_id uuid, _status text, _location text, _note text, _progress integer, _distance numeric, _distance_left numeric, _eta date, _occurred_at timestamptz)
RETURNS void LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Administrator access required'; END IF;
  IF length(trim(_location)) = 0 OR length(_location) > 200 OR length(_note) > 500 THEN RAISE EXCEPTION 'Invalid tracking update'; END IF;
  UPDATE public.shipments SET status=_status, current_location=trim(_location), progress=_progress, distance_km=_distance, distance_left_km=_distance_left, eta=_eta, updated_at=now() WHERE id=_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Shipment not found'; END IF;
  INSERT INTO public.tracking_events(shipment_id,status,location,note,occurred_at) VALUES(_id,_status,trim(_location),trim(_note),coalesce(_occurred_at, now()));
END; $$;
REVOKE EXECUTE ON FUNCTION public.save_tracking(uuid,text,text,text,integer,numeric,numeric,date,timestamptz) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.save_tracking(uuid,text,text,text,integer,numeric,numeric,date,timestamptz) TO authenticated;
CREATE OR REPLACE FUNCTION public.track_shipment(_number text) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
SELECT jsonb_build_object('number',s.number,'service',s.service,'origin',s.origin,'destination',s.destination,'status',s.status,'eta',s.eta,'progress',s.progress,'distance_km',s.distance_km,'distance_left_km',s.distance_left_km,'current_location',s.current_location,'updated_at',s.updated_at,'events',coalesce((SELECT jsonb_agg(jsonb_build_object('date',e.occurred_at,'location',e.location,'status',e.status,'note',e.note) ORDER BY e.occurred_at DESC) FROM public.tracking_events e WHERE e.shipment_id=s.id),'[]'::jsonb)) FROM public.shipments s WHERE s.number=upper(trim(_number)) AND length(trim(_number)) BETWEEN 12 AND 64 LIMIT 1; $$;