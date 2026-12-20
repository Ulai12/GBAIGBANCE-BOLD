-- Enforce non-empty optional text fields and valid role on public_profiles.
-- Aligns public face of profiles with the same integrity rules as profiles.
-- Table was empty at application time (0 rows) — no data violations possible.
-- Rollback:
-- ALTER TABLE public.public_profiles DROP CONSTRAINT IF EXISTS public_profiles_name_not_empty_if_present;
-- ALTER TABLE public.public_profiles DROP CONSTRAINT IF EXISTS public_profiles_avatar_url_not_empty_if_present;
-- ALTER TABLE public.public_profiles DROP CONSTRAINT IF EXISTS public_profiles_cover_url_not_empty_if_present;
-- ALTER TABLE public.public_profiles DROP CONSTRAINT IF EXISTS public_profiles_role_not_empty_if_present;
-- ALTER TABLE public.public_profiles DROP CONSTRAINT IF EXISTS public_profiles_city_not_empty_if_present;
-- ALTER TABLE public.public_profiles DROP CONSTRAINT IF EXISTS public_profiles_country_not_empty_if_present;
-- ALTER TABLE public.public_profiles DROP CONSTRAINT IF EXISTS public_profiles_bio_not_empty_if_present;
-- ALTER TABLE public.public_profiles DROP CONSTRAINT IF EXISTS public_profiles_role_check;

ALTER TABLE public.public_profiles
  ADD CONSTRAINT public_profiles_name_not_empty_if_present
    CHECK (name IS NULL OR length(trim(name)) > 0),
  ADD CONSTRAINT public_profiles_avatar_url_not_empty_if_present
    CHECK (avatar_url IS NULL OR length(trim(avatar_url)) > 0),
  ADD CONSTRAINT public_profiles_cover_url_not_empty_if_present
    CHECK (cover_url IS NULL OR length(trim(cover_url)) > 0),
  ADD CONSTRAINT public_profiles_role_not_empty_if_present
    CHECK (role IS NULL OR length(trim(role)) > 0),
  ADD CONSTRAINT public_profiles_city_not_empty_if_present
    CHECK (city IS NULL OR length(trim(city)) > 0),
  ADD CONSTRAINT public_profiles_country_not_empty_if_present
    CHECK (country IS NULL OR length(trim(country)) > 0),
  ADD CONSTRAINT public_profiles_bio_not_empty_if_present
    CHECK (bio IS NULL OR length(trim(bio)) > 0),
  ADD CONSTRAINT public_profiles_role_check
    CHECK (role IS NULL OR role = ANY (ARRAY['participant'::text, 'organizer'::text, 'artist'::text, 'admin'::text]));
