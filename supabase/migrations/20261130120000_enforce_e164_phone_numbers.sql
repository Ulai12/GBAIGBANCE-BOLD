-- Enforce E.164-like phone numbers (starts with +, 8-15 digits)
-- Aligns with "numéros normalisés (+228, +229…)".
-- Tables are empty of user data at application time → safe.
-- Rollback:
--   ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_phone_e164_check;
--   ALTER TABLE public.organizations DROP CONSTRAINT IF EXISTS organizations_phone_e164_check;
--   ALTER TABLE public.payments DROP CONSTRAINT IF EXISTS payments_payment_phone_e164_check;
--   ALTER TABLE public.tickets DROP CONSTRAINT IF EXISTS tickets_recipient_phone_e164_check;
--   ALTER TABLE public.ticket_refunds DROP CONSTRAINT IF EXISTS ticket_refunds_refund_phone_e164_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_phone_e164_check
  CHECK (phone IS NULL OR phone ~ '^\+[0-9]{8,15}$');

ALTER TABLE public.organizations
  ADD CONSTRAINT organizations_phone_e164_check
  CHECK (phone IS NULL OR phone ~ '^\+[0-9]{8,15}$');

ALTER TABLE public.payments
  ADD CONSTRAINT payments_payment_phone_e164_check
  CHECK (payment_phone IS NULL OR payment_phone ~ '^\+[0-9]{8,15}$');

ALTER TABLE public.tickets
  ADD CONSTRAINT tickets_recipient_phone_e164_check
  CHECK (recipient_phone IS NULL OR recipient_phone ~ '^\+[0-9]{8,15}$');

ALTER TABLE public.ticket_refunds
  ADD CONSTRAINT ticket_refunds_refund_phone_e164_check
  CHECK (refund_phone IS NULL OR refund_phone ~ '^\+[0-9]{8,15}$');
