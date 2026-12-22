-- Enforce email format integrity on optional email fields
-- Rollback:
-- ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_email_format_if_present;
-- ALTER TABLE public.organizations DROP CONSTRAINT IF EXISTS organizations_email_format_if_present;
-- ALTER TABLE public.tickets DROP CONSTRAINT IF EXISTS tickets_recipient_email_format_if_present;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_email_format_if_present
  CHECK (email IS NULL OR email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$');

ALTER TABLE public.organizations
  ADD CONSTRAINT organizations_email_format_if_present
  CHECK (email IS NULL OR email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$');

ALTER TABLE public.tickets
  ADD CONSTRAINT tickets_recipient_email_format_if_present
  CHECK (recipient_email IS NULL OR recipient_email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$');
