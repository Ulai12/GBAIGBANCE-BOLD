-- Enforce non-empty body on notifications if the field is present.
-- Prevents accidental empty-string bodies while allowing NULL (optional body).
-- Rollback: ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_body_not_empty;

ALTER TABLE public.notifications
  ADD CONSTRAINT notifications_body_not_empty
  CHECK (body IS NULL OR length(TRIM(BOTH FROM body)) > 0);
