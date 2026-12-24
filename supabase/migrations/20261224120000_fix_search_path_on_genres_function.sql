-- Fix mutable search_path on is_non_empty_trimmed_text_array
-- Applied (or to apply) 2026-12-24
-- Addresses security advisor: function_search_path_mutable

CREATE OR REPLACE FUNCTION public.is_non_empty_trimmed_text_array(arr text[])
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT arr IS NULL OR NOT EXISTS (
    SELECT 1 FROM unnest(arr) AS g WHERE length(TRIM(BOTH FROM g)) = 0
  );
$$;

COMMENT ON FUNCTION public.is_non_empty_trimmed_text_array(text[]) IS 'Checks that all elements in a text array are non-empty after trim (or array is null). search_path fixed to empty.';

-- Rollback:
-- CREATE OR REPLACE FUNCTION public.is_non_empty_trimmed_text_array(arr text[])
-- RETURNS boolean
-- LANGUAGE sql
-- IMMUTABLE
-- AS $$
--   SELECT arr IS NULL OR NOT EXISTS (
--     SELECT 1 FROM unnest(arr) AS g WHERE length(TRIM(BOTH FROM g)) = 0
--   );
-- $$;
