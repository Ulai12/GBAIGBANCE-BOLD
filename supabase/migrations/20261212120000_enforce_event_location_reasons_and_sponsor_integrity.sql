-- Migration: enforce non-empty on key text fields for events, reports, live links, sponsors, platform settings
-- Rollback:
-- ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_location_name_not_empty;
-- ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_cancellation_reason_not_empty_if_present;
-- ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_suspension_reason_not_empty_if_present;
-- ALTER TABLE public.event_reports DROP CONSTRAINT IF EXISTS event_reports_comment_not_empty_if_present;
-- ALTER TABLE public.event_live_links DROP CONSTRAINT IF EXISTS event_live_links_title_not_empty_if_present;
-- ALTER TABLE public.event_sponsors DROP CONSTRAINT IF EXISTS event_sponsors_tier_not_empty;
-- ALTER TABLE public.event_sponsors DROP CONSTRAINT IF EXISTS event_sponsors_logo_source_not_empty;
-- ALTER TABLE public.platform_settings DROP CONSTRAINT IF EXISTS platform_settings_key_not_empty;

-- events.location_name is NOT NULL: enforce non-empty after trim
ALTER TABLE public.events
  ADD CONSTRAINT events_location_name_not_empty
  CHECK (length(TRIM(BOTH FROM location_name)) > 0);

-- Optional reasons: non-empty if present
ALTER TABLE public.events
  ADD CONSTRAINT events_cancellation_reason_not_empty_if_present
  CHECK (cancellation_reason IS NULL OR length(TRIM(BOTH FROM cancellation_reason)) > 0);

ALTER TABLE public.events
  ADD CONSTRAINT events_suspension_reason_not_empty_if_present
  CHECK (suspension_reason IS NULL OR length(TRIM(BOTH FROM suspension_reason)) > 0);

-- event_reports.comment: non-empty if present
ALTER TABLE public.event_reports
  ADD CONSTRAINT event_reports_comment_not_empty_if_present
  CHECK (comment IS NULL OR length(TRIM(BOTH FROM comment)) > 0);

-- event_live_links.title: non-empty if present
ALTER TABLE public.event_live_links
  ADD CONSTRAINT event_live_links_title_not_empty_if_present
  CHECK (title IS NULL OR length(TRIM(BOTH FROM title)) > 0);

-- event_sponsors: tier and logo_source are NOT NULL, enforce non-empty
ALTER TABLE public.event_sponsors
  ADD CONSTRAINT event_sponsors_tier_not_empty
  CHECK (length(TRIM(BOTH FROM tier)) > 0);

ALTER TABLE public.event_sponsors
  ADD CONSTRAINT event_sponsors_logo_source_not_empty
  CHECK (length(TRIM(BOTH FROM logo_source)) > 0);

-- platform_settings.key is NOT NULL: non-empty
ALTER TABLE public.platform_settings
  ADD CONSTRAINT platform_settings_key_not_empty
  CHECK (length(TRIM(BOTH FROM key)) > 0);
