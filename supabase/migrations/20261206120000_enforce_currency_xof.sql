-- Enforce currency is always XOF (app zone Togo/Bénin/Afrique de l'Ouest francophone)
-- All existing rows already comply (0 non-XOF).

ALTER TABLE public.events
  ADD CONSTRAINT events_currency_xof CHECK (currency = 'XOF');

ALTER TABLE public.tickets
  ADD CONSTRAINT tickets_currency_xof CHECK (currency = 'XOF');

ALTER TABLE public.payments
  ADD CONSTRAINT payments_currency_xof CHECK (currency = 'XOF');

ALTER TABLE public.ticket_refunds
  ADD CONSTRAINT ticket_refunds_currency_xof CHECK (currency = 'XOF');

-- Rollback:
-- ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_currency_xof;
-- ALTER TABLE public.tickets DROP CONSTRAINT IF EXISTS tickets_currency_xof;
-- ALTER TABLE public.payments DROP CONSTRAINT IF EXISTS payments_currency_xof;
-- ALTER TABLE public.ticket_refunds DROP CONSTRAINT IF EXISTS ticket_refunds_currency_xof;
