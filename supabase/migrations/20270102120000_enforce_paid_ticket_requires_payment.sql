-- Enforce that paid tickets (price_paid > 0) must reference a payment.
-- Free tickets (price_paid = 0) may have payment_id NULL.
-- Strengthens front/back linkage and Mobile Money reconciliation.
-- Rollback: ALTER TABLE public.tickets DROP CONSTRAINT IF EXISTS tickets_paid_requires_payment_id;

ALTER TABLE public.tickets
  ADD CONSTRAINT tickets_paid_requires_payment_id
  CHECK (
    (price_paid = 0) OR (payment_id IS NOT NULL)
  );

COMMENT ON CONSTRAINT tickets_paid_requires_payment_id ON public.tickets IS
  'Paid tickets (price_paid > 0) must reference a payment for auditability and reconciliation with Mobile Money.';
