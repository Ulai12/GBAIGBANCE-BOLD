-- Migration: 20261203160000_enforce_price_range_labels_and_comment_body
-- Enforce price_min <= price_max on events, non-empty ticket option labels, non-empty comment bodies.
-- Safe: 0 violating rows at application time.
-- Rollback:
-- ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_price_min_lte_max;
-- ALTER TABLE public.ticket_options DROP CONSTRAINT IF EXISTS ticket_options_label_not_empty;
-- ALTER TABLE public.event_comments DROP CONSTRAINT IF EXISTS event_comments_body_not_empty;

ALTER TABLE public.events
  ADD CONSTRAINT events_price_min_lte_max
  CHECK (price_min IS NULL OR price_max IS NULL OR price_min <= price_max);

ALTER TABLE public.ticket_options
  ADD CONSTRAINT ticket_options_label_not_empty
  CHECK (length(trim(label)) > 0);

ALTER TABLE public.event_comments
  ADD CONSTRAINT event_comments_body_not_empty
  CHECK (length(trim(body)) > 0);
