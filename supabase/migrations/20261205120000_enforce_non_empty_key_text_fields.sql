-- Enforce non-empty key text fields (trim) for consistency with comments/reports/options.
-- Safe: all target tables currently have 0 rows with empty values.

ALTER TABLE public.events
  ADD CONSTRAINT events_title_not_empty
  CHECK (length(trim(title)) > 0);

ALTER TABLE public.event_questions
  ADD CONSTRAINT event_questions_question_not_empty
  CHECK (length(trim(question)) > 0);

ALTER TABLE public.event_questions
  ADD CONSTRAINT event_questions_answer_not_empty_if_present
  CHECK (answer IS NULL OR length(trim(answer)) > 0);

ALTER TABLE public.notifications
  ADD CONSTRAINT notifications_title_not_empty
  CHECK (length(trim(title)) > 0);

ALTER TABLE public.artists
  ADD CONSTRAINT artists_name_not_empty
  CHECK (length(trim(name)) > 0);

ALTER TABLE public.organizations
  ADD CONSTRAINT organizations_name_not_empty
  CHECK (length(trim(name)) > 0);

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_name_not_empty
  CHECK (length(trim(name)) > 0);

-- Rollback:
-- ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_title_not_empty;
-- ALTER TABLE public.event_questions DROP CONSTRAINT IF EXISTS event_questions_question_not_empty;
-- ALTER TABLE public.event_questions DROP CONSTRAINT IF EXISTS event_questions_answer_not_empty_if_present;
-- ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_title_not_empty;
-- ALTER TABLE public.artists DROP CONSTRAINT IF EXISTS artists_name_not_empty;
-- ALTER TABLE public.organizations DROP CONSTRAINT IF EXISTS organizations_name_not_empty;
-- ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_name_not_empty;
