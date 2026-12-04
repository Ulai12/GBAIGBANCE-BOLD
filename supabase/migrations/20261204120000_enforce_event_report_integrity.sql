-- Enforce non-empty reason and unique report per user per event on event_reports.
-- Safe: table currently empty (verified 0 rows before apply).
-- Applied via Supabase MCP 2026-12-04.

ALTER TABLE public.event_reports
  ADD CONSTRAINT event_reports_reason_not_empty
  CHECK (length(trim(reason)) > 0);

ALTER TABLE public.event_reports
  ADD CONSTRAINT event_reports_unique_per_user_event
  UNIQUE (event_id, reporter_id);

-- Rollback:
-- ALTER TABLE public.event_reports DROP CONSTRAINT IF EXISTS event_reports_reason_not_empty;
-- ALTER TABLE public.event_reports DROP CONSTRAINT IF EXISTS event_reports_unique_per_user_event;
