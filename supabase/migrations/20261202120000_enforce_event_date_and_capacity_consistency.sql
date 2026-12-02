-- Enforce logical consistency on events: ends_at >= starts_at, sales_end >= sales_start, capacity > 0 if limited.
-- 0 violations confirmed beforehand (tables empty of real events).
-- Rollback:
-- ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_ends_at_after_starts_at;
-- ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_sales_end_after_start;
-- ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_capacity_positive_if_limited;

ALTER TABLE public.events
  ADD CONSTRAINT events_ends_at_after_starts_at
  CHECK (ends_at IS NULL OR ends_at >= starts_at);

ALTER TABLE public.events
  ADD CONSTRAINT events_sales_end_after_start
  CHECK (sales_end_at IS NULL OR sales_start_at IS NULL OR sales_end_at >= sales_start_at);

ALTER TABLE public.events
  ADD CONSTRAINT events_capacity_positive_if_limited
  CHECK (unlimited_capacity = true OR capacity IS NULL OR capacity > 0);
