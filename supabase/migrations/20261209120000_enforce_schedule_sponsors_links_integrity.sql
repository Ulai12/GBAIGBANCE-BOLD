-- Enforce non-empty text fields and date coherence on schedule, sponsors and live links.
-- Safe: tables currently empty (0 rows verified).

ALTER TABLE public.event_schedule
  ADD CONSTRAINT event_schedule_title_not_empty CHECK (length(trim(title)) > 0),
  ADD CONSTRAINT event_schedule_day_label_not_empty CHECK (length(trim(day_label)) > 0),
  ADD CONSTRAINT event_schedule_stage_name_not_empty CHECK (length(trim(stage_name)) > 0),
  ADD CONSTRAINT event_schedule_end_after_start CHECK (end_time IS NULL OR end_time >= start_time);

ALTER TABLE public.event_sponsors
  ADD CONSTRAINT event_sponsors_name_not_empty CHECK (length(trim(name)) > 0);

ALTER TABLE public.event_live_links
  ADD CONSTRAINT event_live_links_url_not_empty CHECK (length(trim(url)) > 0),
  ADD CONSTRAINT event_live_links_platform_not_empty CHECK (length(trim(platform)) > 0);

-- Rollback:
-- ALTER TABLE public.event_schedule DROP CONSTRAINT IF EXISTS event_schedule_title_not_empty,
--   DROP CONSTRAINT IF EXISTS event_schedule_day_label_not_empty,
--   DROP CONSTRAINT IF EXISTS event_schedule_stage_name_not_empty,
--   DROP CONSTRAINT IF EXISTS event_schedule_end_after_start;
-- ALTER TABLE public.event_sponsors DROP CONSTRAINT IF EXISTS event_sponsors_name_not_empty;
-- ALTER TABLE public.event_live_links DROP CONSTRAINT IF EXISTS event_live_links_url_not_empty,
--   DROP CONSTRAINT IF EXISTS event_live_links_platform_not_empty;
