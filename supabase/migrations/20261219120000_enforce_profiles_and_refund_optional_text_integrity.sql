-- Migration: enforce non-empty optional text fields on profiles, ticket_refunds and events categories
-- Applied: 2026-12-19
-- Rollback:
-- ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_city_not_empty_if_present;
-- ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_country_not_empty_if_present;
-- ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_cover_url_not_empty_if_present;
-- ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_email_not_empty_if_present;
-- ALTER TABLE public.ticket_refunds DROP CONSTRAINT IF EXISTS ticket_refunds_operator_reference_not_empty_if_present;
-- ALTER TABLE public.ticket_refunds DROP CONSTRAINT IF EXISTS ticket_refunds_payment_provider_not_empty_if_present;
-- ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_main_category_not_empty_if_present;
-- ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_subcategory_not_empty_if_present;
-- ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_created_by_role_not_empty_if_present;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_city_not_empty_if_present
  CHECK (city IS NULL OR length(trim(city)) > 0),
  ADD CONSTRAINT profiles_country_not_empty_if_present
  CHECK (country IS NULL OR length(trim(country)) > 0),
  ADD CONSTRAINT profiles_cover_url_not_empty_if_present
  CHECK (cover_url IS NULL OR length(trim(cover_url)) > 0),
  ADD CONSTRAINT profiles_email_not_empty_if_present
  CHECK (email IS NULL OR length(trim(email)) > 0);

ALTER TABLE public.ticket_refunds
  ADD CONSTRAINT ticket_refunds_operator_reference_not_empty_if_present
  CHECK (operator_reference IS NULL OR length(trim(operator_reference)) > 0),
  ADD CONSTRAINT ticket_refunds_payment_provider_not_empty_if_present
  CHECK (payment_provider IS NULL OR length(trim(payment_provider)) > 0);

ALTER TABLE public.events
  ADD CONSTRAINT events_main_category_not_empty_if_present
  CHECK (main_category IS NULL OR length(trim(main_category)) > 0),
  ADD CONSTRAINT events_subcategory_not_empty_if_present
  CHECK (subcategory IS NULL OR length(trim(subcategory)) > 0),
  ADD CONSTRAINT events_created_by_role_not_empty_if_present
  CHECK (created_by_role IS NULL OR length(trim(created_by_role)) > 0);
