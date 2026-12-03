-- Migration: 20261203150000_enforce_ticket_option_sales_and_free_price
-- Enforce sales window consistency and free ticket price = 0 on ticket_options.
-- Enforce non-negative refund amounts on ticket_refunds.
-- Safe: 0 rows in ticket_options and ticket_refunds at application time.
-- Rollback:
-- ALTER TABLE public.ticket_options DROP CONSTRAINT IF EXISTS ticket_options_sales_end_after_start;
-- ALTER TABLE public.ticket_options DROP CONSTRAINT IF EXISTS ticket_options_free_price_zero;
-- ALTER TABLE public.ticket_refunds DROP CONSTRAINT IF EXISTS ticket_refunds_amount_xof_non_negative;

ALTER TABLE public.ticket_options
  ADD CONSTRAINT ticket_options_sales_end_after_start
  CHECK (sales_end_at IS NULL OR sales_start_at IS NULL OR sales_end_at >= sales_start_at);

ALTER TABLE public.ticket_options
  ADD CONSTRAINT ticket_options_free_price_zero
  CHECK (ticket_type <> 'free' OR price = 0);

ALTER TABLE public.ticket_refunds
  ADD CONSTRAINT ticket_refunds_amount_xof_non_negative
  CHECK (amount_xof >= 0);
