-- Enforce consistency for event lifecycle statuses
-- cancelled requires cancellation_reason
-- suspended requires suspension_reason
-- postponed requires postponed_to

ALTER TABLE public.events
  ADD CONSTRAINT events_cancelled_requires_reason
  CHECK (status <> 'cancelled' OR cancellation_reason IS NOT NULL);

ALTER TABLE public.events
  ADD CONSTRAINT events_suspended_requires_reason
  CHECK (status <> 'suspended' OR suspension_reason IS NOT NULL);

ALTER TABLE public.events
  ADD CONSTRAINT events_postponed_requires_postponed_to
  CHECK (status <> 'postponed' OR postponed_to IS NOT NULL);

-- Rollback:
-- ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_cancelled_requires_reason;
-- ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_suspended_requires_reason;
-- ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_postponed_requires_postponed_to;
