CREATE OR REPLACE FUNCTION public.delete_shipment(_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Administrator access required'; END IF;
  DELETE FROM public.tracking_events WHERE shipment_id = _id;
  DELETE FROM public.shipments WHERE id = _id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Shipment not found'; END IF;
END; $$;
REVOKE EXECUTE ON FUNCTION public.delete_shipment(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.delete_shipment(uuid) TO authenticated;