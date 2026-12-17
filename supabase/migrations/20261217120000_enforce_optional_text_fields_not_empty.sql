-- Migration: enforce non-empty optional text fields when present
-- Prevents empty strings (whitespace only) on key descriptive and identity fields

ALTER TABLE public.events
  ADD CONSTRAINT events_description_not_empty_if_present
  CHECK (description IS NULL OR length(TRIM(BOTH FROM description)) > 0),
  ADD CONSTRAINT events_location_address_not_empty_if_present
  CHECK (location_address IS NULL OR length(TRIM(BOTH FROM location_address)) > 0),
  ADD CONSTRAINT events_city_not_empty_if_present
  CHECK (city IS NULL OR length(TRIM(BOTH FROM city)) > 0),
  ADD CONSTRAINT events_country_not_empty_if_present
  CHECK (country IS NULL OR length(TRIM(BOTH FROM country)) > 0),
  ADD CONSTRAINT events_cover_url_not_empty_if_present
  CHECK (cover_url IS NULL OR length(TRIM(BOTH FROM cover_url)) > 0),
  ADD CONSTRAINT events_video_url_not_empty_if_present
  CHECK (video_url IS NULL OR length(TRIM(BOTH FROM video_url)) > 0),
  ADD CONSTRAINT events_whatsapp_message_not_empty_if_present
  CHECK (whatsapp_message IS NULL OR length(TRIM(BOTH FROM whatsapp_message)) > 0);

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_bio_not_empty_if_present
  CHECK (bio IS NULL OR length(TRIM(BOTH FROM bio)) > 0);

ALTER TABLE public.ticket_options
  ADD CONSTRAINT ticket_options_description_not_empty_if_present
  CHECK (description IS NULL OR length(TRIM(BOTH FROM description)) > 0);

ALTER TABLE public.tickets
  ADD CONSTRAINT tickets_buyer_name_not_empty_if_present
  CHECK (buyer_name IS NULL OR length(TRIM(BOTH FROM buyer_name)) > 0),
  ADD CONSTRAINT tickets_recipient_name_not_empty_if_present
  CHECK (recipient_name IS NULL OR length(TRIM(BOTH FROM recipient_name)) > 0),
  ADD CONSTRAINT tickets_seat_info_not_empty_if_present
  CHECK (seat_info IS NULL OR length(TRIM(BOTH FROM seat_info)) > 0);

-- Rollback:
-- ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_description_not_empty_if_present;
-- ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_location_address_not_empty_if_present;
-- ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_city_not_empty_if_present;
-- ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_country_not_empty_if_present;
-- ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_cover_url_not_empty_if_present;
-- ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_video_url_not_empty_if_present;
-- ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_whatsapp_message_not_empty_if_present;
-- ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_bio_not_empty_if_present;
-- ALTER TABLE public.ticket_options DROP CONSTRAINT IF EXISTS ticket_options_description_not_empty_if_present;
-- ALTER TABLE public.tickets DROP CONSTRAINT IF EXISTS tickets_buyer_name_not_empty_if_present;
-- ALTER TABLE public.tickets DROP CONSTRAINT IF EXISTS tickets_recipient_name_not_empty_if_present;
-- ALTER TABLE public.tickets DROP CONSTRAINT IF EXISTS tickets_seat_info_not_empty_if_present;
