-- Migration: enforce not-empty-if-present on optional text fields for artists and organizations
-- Date: 2026-12-18
-- Rollback:
-- ALTER TABLE public.artists DROP CONSTRAINT IF EXISTS artists_bio_not_empty_if_present;
-- ALTER TABLE public.artists DROP CONSTRAINT IF EXISTS artists_photo_url_not_empty_if_present;
-- ... (repeat for all)

-- Artists
ALTER TABLE public.artists
  ADD CONSTRAINT artists_bio_not_empty_if_present
  CHECK (bio IS NULL OR length(TRIM(bio)) > 0);

ALTER TABLE public.artists
  ADD CONSTRAINT artists_photo_url_not_empty_if_present
  CHECK (photo_url IS NULL OR length(TRIM(photo_url)) > 0);

ALTER TABLE public.artists
  ADD CONSTRAINT artists_cover_url_not_empty_if_present
  CHECK (cover_url IS NULL OR length(TRIM(cover_url)) > 0);

ALTER TABLE public.artists
  ADD CONSTRAINT artists_city_not_empty_if_present
  CHECK (city IS NULL OR length(TRIM(city)) > 0);

ALTER TABLE public.artists
  ADD CONSTRAINT artists_country_not_empty_if_present
  CHECK (country IS NULL OR length(TRIM(country)) > 0);

ALTER TABLE public.artists
  ADD CONSTRAINT artists_instagram_url_not_empty_if_present
  CHECK (instagram_url IS NULL OR length(TRIM(instagram_url)) > 0);

ALTER TABLE public.artists
  ADD CONSTRAINT artists_twitter_url_not_empty_if_present
  CHECK (twitter_url IS NULL OR length(TRIM(twitter_url)) > 0);

ALTER TABLE public.artists
  ADD CONSTRAINT artists_youtube_url_not_empty_if_present
  CHECK (youtube_url IS NULL OR length(TRIM(youtube_url)) > 0);

ALTER TABLE public.artists
  ADD CONSTRAINT artists_spotify_url_not_empty_if_present
  CHECK (spotify_url IS NULL OR length(TRIM(spotify_url)) > 0);

-- Organizations
ALTER TABLE public.organizations
  ADD CONSTRAINT organizations_description_not_empty_if_present
  CHECK (description IS NULL OR length(TRIM(description)) > 0);

ALTER TABLE public.organizations
  ADD CONSTRAINT organizations_logo_url_not_empty_if_present
  CHECK (logo_url IS NULL OR length(TRIM(logo_url)) > 0);

ALTER TABLE public.organizations
  ADD CONSTRAINT organizations_cover_url_not_empty_if_present
  CHECK (cover_url IS NULL OR length(TRIM(cover_url)) > 0);

ALTER TABLE public.organizations
  ADD CONSTRAINT organizations_website_not_empty_if_present
  CHECK (website IS NULL OR length(TRIM(website)) > 0);

ALTER TABLE public.organizations
  ADD CONSTRAINT organizations_email_not_empty_if_present
  CHECK (email IS NULL OR length(TRIM(email)) > 0);

ALTER TABLE public.organizations
  ADD CONSTRAINT organizations_city_not_empty_if_present
  CHECK (city IS NULL OR length(TRIM(city)) > 0);

ALTER TABLE public.organizations
  ADD CONSTRAINT organizations_country_not_empty_if_present
  CHECK (country IS NULL OR length(TRIM(country)) > 0);

-- Profiles (avatar)
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_avatar_url_not_empty_if_present
  CHECK (avatar_url IS NULL OR length(TRIM(avatar_url)) > 0);

-- Event sponsors (optional URLs)
ALTER TABLE public.event_sponsors
  ADD CONSTRAINT event_sponsors_logo_url_not_empty_if_present
  CHECK (logo_url IS NULL OR length(TRIM(logo_url)) > 0);

ALTER TABLE public.event_sponsors
  ADD CONSTRAINT event_sponsors_website_url_not_empty_if_present
  CHECK (website_url IS NULL OR length(TRIM(website_url)) > 0);

-- Notifications entity_type
ALTER TABLE public.notifications
  ADD CONSTRAINT notifications_entity_type_not_empty_if_present
  CHECK (entity_type IS NULL OR length(TRIM(entity_type)) > 0);

-- Tickets recipient_email
ALTER TABLE public.tickets
  ADD CONSTRAINT tickets_recipient_email_not_empty_if_present
  CHECK (recipient_email IS NULL OR length(TRIM(recipient_email)) > 0);
