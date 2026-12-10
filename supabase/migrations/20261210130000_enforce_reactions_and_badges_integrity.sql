-- Integrity: non-empty emoji on reactions + non-empty badge fields
-- Rollback:
--   ALTER TABLE public.event_reactions DROP CONSTRAINT IF EXISTS event_reactions_emoji_not_empty;
--   ALTER TABLE public.comment_reactions DROP CONSTRAINT IF EXISTS comment_reactions_emoji_not_empty;
--   ALTER TABLE public.event_presence_badges DROP CONSTRAINT IF EXISTS event_presence_badges_badge_name_not_empty;
--   ALTER TABLE public.event_presence_badges DROP CONSTRAINT IF EXISTS event_presence_badges_badge_icon_not_empty;
--   ALTER TABLE public.event_presence_badges DROP CONSTRAINT IF EXISTS event_presence_badges_challenge_type_not_empty;

-- event_reactions.emoji non-empty
ALTER TABLE public.event_reactions
  ADD CONSTRAINT event_reactions_emoji_not_empty
  CHECK (length(TRIM(BOTH FROM emoji)) > 0);

-- comment_reactions.emoji non-empty
ALTER TABLE public.comment_reactions
  ADD CONSTRAINT comment_reactions_emoji_not_empty
  CHECK (length(TRIM(BOTH FROM emoji)) > 0);

-- event_presence_badges non-empty fields
ALTER TABLE public.event_presence_badges
  ADD CONSTRAINT event_presence_badges_badge_name_not_empty
  CHECK (length(TRIM(BOTH FROM badge_name)) > 0);

ALTER TABLE public.event_presence_badges
  ADD CONSTRAINT event_presence_badges_badge_icon_not_empty
  CHECK (length(TRIM(BOTH FROM badge_icon)) > 0);

ALTER TABLE public.event_presence_badges
  ADD CONSTRAINT event_presence_badges_challenge_type_not_empty
  CHECK (length(TRIM(BOTH FROM challenge_type)) > 0);
