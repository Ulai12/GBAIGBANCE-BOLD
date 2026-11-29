-- Enforce integer XOF amounts (no fractional CFA francs)
-- Applied after verification: 0 fractional or negative values in existing data.
-- Retrocompatible: only adds CHECK constraints on already-valid data.
-- Rollback:
--   ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_price_min_integer_xof;
--   ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_price_max_integer_xof;
--   ALTER TABLE public.ticket_options DROP CONSTRAINT IF EXISTS ticket_options_price_integer_xof;
--   ALTER TABLE public.tickets DROP CONSTRAINT IF EXISTS tickets_price_paid_integer_xof;

ALTER TABLE public.events
  ADD CONSTRAINT events_price_min_integer_xof
  CHECK (price_min IS NULL OR (price_min = floor(price_min) AND price_min >= 0));

ALTER TABLE public.events
  ADD CONSTRAINT events_price_max_integer_xof
  CHECK (price_max IS NULL OR (price_max = floor(price_max) AND price_max >= 0));

ALTER TABLE public.ticket_options
  ADD CONSTRAINT ticket_options_price_integer_xof
  CHECK (price IS NULL OR (price = floor(price) AND price >= 0));

ALTER TABLE public.tickets
  ADD CONSTRAINT tickets_price_paid_integer_xof
  CHECK (price_paid IS NULL OR (price_paid = floor(price_paid) AND price_paid >= 0));

COMMENT ON CONSTRAINT events_price_min_integer_xof ON public.events IS 'XOF amounts must be non-negative integers';
COMMENT ON CONSTRAINT events_price_max_integer_xof ON public.events IS 'XOF amounts must be non-negative integers';
COMMENT ON CONSTRAINT ticket_options_price_integer_xof ON public.ticket_options IS 'XOF amounts must be non-negative integers';
COMMENT ON CONSTRAINT tickets_price_paid_integer_xof ON public.tickets IS 'XOF amounts must be non-negative integers';
