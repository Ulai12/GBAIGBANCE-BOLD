-- Migration: 20261213120000_enforce_non_negative_counters
-- Applied on Supabase project lwwiolbofrqakvrdvbbj
-- Ensures social and engagement counters cannot go negative.
-- Safe: 0 violating rows at application time (tables empty or verified).

ALTER TABLE public.events
  ADD CONSTRAINT events_likes_count_non_negative CHECK (likes_count >= 0),
  ADD CONSTRAINT events_views_count_non_negative CHECK (views_count >= 0),
  ADD CONSTRAINT events_attendees_count_non_negative CHECK (attendees_count >= 0);

ALTER TABLE public.artists
  ADD CONSTRAINT artists_followers_count_non_negative CHECK (followers_count >= 0),
  ADD CONSTRAINT artists_events_count_non_negative CHECK (events_count >= 0);

ALTER TABLE public.organizations
  ADD CONSTRAINT organizations_followers_count_non_negative CHECK (followers_count >= 0),
  ADD CONSTRAINT organizations_events_count_non_negative CHECK (events_count >= 0);

ALTER TABLE public.tickets
  ADD CONSTRAINT tickets_challenge_attempts_non_negative CHECK (challenge_attempts >= 0);

-- Rollback:
-- ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_likes_count_non_negative;
-- ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_views_count_non_negative;
-- ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_attendees_count_non_negative;
-- ALTER TABLE public.artists DROP CONSTRAINT IF EXISTS artists_followers_count_non_negative;
-- ALTER TABLE public.artists DROP CONSTRAINT IF EXISTS artists_events_count_non_negative;
-- ALTER TABLE public.organizations DROP CONSTRAINT IF EXISTS organizations_followers_count_non_negative;
-- ALTER TABLE public.organizations DROP CONSTRAINT IF EXISTS organizations_events_count_non_negative;
-- ALTER TABLE public.tickets DROP CONSTRAINT IF EXISTS tickets_challenge_attempts_non_negative;
