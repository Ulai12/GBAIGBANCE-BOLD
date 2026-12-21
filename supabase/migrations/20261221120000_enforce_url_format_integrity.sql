-- Migration: enforce HTTP/HTTPS format on URL fields when present
-- Applied: 2026-12-21
-- Rollback:
-- ALTER TABLE public.artists DROP CONSTRAINT IF EXISTS artists_cover_url_http_if_present, DROP CONSTRAINT IF EXISTS artists_photo_url_http_if_present, DROP CONSTRAINT IF EXISTS artists_instagram_url_http_if_present, DROP CONSTRAINT IF EXISTS artists_spotify_url_http_if_present, DROP CONSTRAINT IF EXISTS artists_twitter_url_http_if_present, DROP CONSTRAINT IF EXISTS artists_youtube_url_http_if_present;
-- ALTER TABLE public.event_live_links DROP CONSTRAINT IF EXISTS event_live_links_url_http;
-- ALTER TABLE public.event_sponsors DROP CONSTRAINT IF EXISTS event_sponsors_logo_url_http_if_present, DROP CONSTRAINT IF EXISTS event_sponsors_website_url_http_if_present;
-- ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_cover_url_http_if_present, DROP CONSTRAINT IF EXISTS events_external_ticket_url_http_if_present, DROP CONSTRAINT IF EXISTS events_video_url_http_if_present;
-- ALTER TABLE public.organizations DROP CONSTRAINT IF EXISTS organizations_cover_url_http_if_present, DROP CONSTRAINT IF EXISTS organizations_logo_url_http_if_present, DROP CONSTRAINT IF EXISTS organizations_website_http_if_present;
-- ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_avatar_url_http_if_present, DROP CONSTRAINT IF EXISTS profiles_cover_url_http_if_present;
-- ALTER TABLE public.public_profiles DROP CONSTRAINT IF EXISTS public_profiles_avatar_url_http_if_present, DROP CONSTRAINT IF EXISTS public_profiles_cover_url_http_if_present;

ALTER TABLE public.artists
  ADD CONSTRAINT artists_cover_url_http_if_present CHECK (cover_url IS NULL OR cover_url ~ '^https?://'),
  ADD CONSTRAINT artists_photo_url_http_if_present CHECK (photo_url IS NULL OR photo_url ~ '^https?://'),
  ADD CONSTRAINT artists_instagram_url_http_if_present CHECK (instagram_url IS NULL OR instagram_url ~ '^https?://'),
  ADD CONSTRAINT artists_spotify_url_http_if_present CHECK (spotify_url IS NULL OR spotify_url ~ '^https?://'),
  ADD CONSTRAINT artists_twitter_url_http_if_present CHECK (twitter_url IS NULL OR twitter_url ~ '^https?://'),
  ADD CONSTRAINT artists_youtube_url_http_if_present CHECK (youtube_url IS NULL OR youtube_url ~ '^https?://');

ALTER TABLE public.event_live_links
  ADD CONSTRAINT event_live_links_url_http CHECK (url ~ '^https?://');

ALTER TABLE public.event_sponsors
  ADD CONSTRAINT event_sponsors_logo_url_http_if_present CHECK (logo_url IS NULL OR logo_url ~ '^https?://'),
  ADD CONSTRAINT event_sponsors_website_url_http_if_present CHECK (website_url IS NULL OR website_url ~ '^https?://');

ALTER TABLE public.events
  ADD CONSTRAINT events_cover_url_http_if_present CHECK (cover_url IS NULL OR cover_url ~ '^https?://'),
  ADD CONSTRAINT events_external_ticket_url_http_if_present CHECK (external_ticket_url IS NULL OR external_ticket_url ~ '^https?://'),
  ADD CONSTRAINT events_video_url_http_if_present CHECK (video_url IS NULL OR video_url ~ '^https?://');

ALTER TABLE public.organizations
  ADD CONSTRAINT organizations_cover_url_http_if_present CHECK (cover_url IS NULL OR cover_url ~ '^https?://'),
  ADD CONSTRAINT organizations_logo_url_http_if_present CHECK (logo_url IS NULL OR logo_url ~ '^https?://'),
  ADD CONSTRAINT organizations_website_http_if_present CHECK (website IS NULL OR website ~ '^https?://');

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_avatar_url_http_if_present CHECK (avatar_url IS NULL OR avatar_url ~ '^https?://'),
  ADD CONSTRAINT profiles_cover_url_http_if_present CHECK (cover_url IS NULL OR cover_url ~ '^https?://');

ALTER TABLE public.public_profiles
  ADD CONSTRAINT public_profiles_avatar_url_http_if_present CHECK (avatar_url IS NULL OR avatar_url ~ '^https?://'),
  ADD CONSTRAINT public_profiles_cover_url_http_if_present CHECK (cover_url IS NULL OR cover_url ~ '^https?://');
