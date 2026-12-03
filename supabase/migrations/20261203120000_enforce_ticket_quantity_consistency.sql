-- Migration: 20261203120000_enforce_ticket_quantity_consistency
-- Enforce positive quantities on tickets and ticket_options inventory consistency.
-- Safe: 0 rows in both tables at application time.
-- Rollback:
-- ALTER TABLE public.tickets DROP CONSTRAINT IF EXISTS tickets_quantity_positive;
-- ALTER TABLE public.ticket_options DROP CONSTRAINT IF EXISTS ticket_options_quantity_total_positive;
-- ALTER TABLE public.ticket_options DROP CONSTRAINT IF EXISTS ticket_options_quantity_sold_non_negative;
-- ALTER TABLE public.ticket_options DROP CONSTRAINT IF EXISTS ticket_options_sold_lte_total;

ALTER TABLE public.tickets
  ADD CONSTRAINT tickets_quantity_positive CHECK (quantity > 0);

ALTER TABLE public.ticket_options
  ADD CONSTRAINT ticket_options_quantity_total_positive CHECK (quantity_total IS NULL OR quantity_total > 0),
  ADD CONSTRAINT ticket_options_quantity_sold_non_negative CHECK (quantity_sold >= 0),
  ADD CONSTRAINT ticket_options_sold_lte_total CHECK (quantity_total IS NULL OR quantity_sold <= quantity_total);
