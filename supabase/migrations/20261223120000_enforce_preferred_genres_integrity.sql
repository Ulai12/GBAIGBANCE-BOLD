-- Enforce non-empty trimmed genre strings in profiles.preferred_genres
-- Applied 2026-12-23

CREATE OR REPLACE FUNCTION public.is_non_empty_trimmed_text_array(arr text[])
RETURNS boolean
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT arr IS NULL OR NOT EXISTS (
    SELECT 1 FROM unnest(arr) AS g WHERE length(TRIM(BOTH FROM g)) = 0
  );
$$;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_preferred_genres_elements_not_empty
  CHECK (public.is_non_empty_trimmed_text_array(preferred_genres));

COMMENT ON CONSTRAINT profiles_preferred_genres_elements_not_empty ON public.profiles IS 'Ensures all genre strings in preferred_genres are non-empty after trim if the array is present';

-- Rollback:
-- ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_preferred_genres_elements_not_empty;
-- DROP FUNCTION IF EXISTS public.is_non_empty_trimmed_text_array(text[]);
