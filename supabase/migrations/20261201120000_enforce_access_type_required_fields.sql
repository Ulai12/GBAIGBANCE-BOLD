-- Enforce consistency for event access types (tables empty, no violation)
-- External events must have a non-empty external_ticket_url
ALTER TABLE public.events
  ADD CONSTRAINT events_external_requires_url
  CHECK (access_type <> 'external' OR (external_ticket_url IS NOT NULL AND length(trim(external_ticket_url)) > 0));

-- WhatsApp events must have a valid E.164 whatsapp_number
ALTER TABLE public.events
  ADD CONSTRAINT events_whatsapp_requires_number
  CHECK (access_type <> 'whatsapp' OR (whatsapp_number IS NOT NULL AND whatsapp_number ~ '^\\+[0-9]{8,15}$'));

COMMENT ON CONSTRAINT events_external_requires_url ON public.events IS 'External access requires a non-empty external_ticket_url';
COMMENT ON CONSTRAINT events_whatsapp_requires_number ON public.events IS 'WhatsApp access requires a valid E.164 whatsapp_number';

-- Rollback:
-- ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_external_requires_url;
-- ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_whatsapp_requires_number;