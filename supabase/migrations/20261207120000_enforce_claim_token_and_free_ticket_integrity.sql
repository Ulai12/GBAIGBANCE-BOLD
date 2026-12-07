-- Migration: enforce claim_token uniqueness + non-empty, and free tickets price_paid = 0
-- Safe: tables empty at application time (verified 0 rows)
-- Applied via Supabase MCP 2026-12-07

-- Unique partial index on claim_token (prevents collisions for gift claims)
CREATE UNIQUE INDEX IF NOT EXISTS tickets_claim_token_uidx
  ON public.tickets (claim_token)
  WHERE claim_token IS NOT NULL;

-- Non-empty claim_token when present
ALTER TABLE public.tickets
  ADD CONSTRAINT tickets_claim_token_not_empty
  CHECK (claim_token IS NULL OR length(TRIM(BOTH FROM claim_token)) > 0);

-- Free tickets must have price_paid = 0 (aligns with ticket_options free rule)
ALTER TABLE public.tickets
  ADD CONSTRAINT tickets_free_price_zero
  CHECK (ticket_type <> 'free' OR price_paid = 0);

-- Rollback:
-- DROP INDEX IF EXISTS public.tickets_claim_token_uidx;
-- ALTER TABLE public.tickets DROP CONSTRAINT IF EXISTS tickets_claim_token_not_empty;
-- ALTER TABLE public.tickets DROP CONSTRAINT IF EXISTS tickets_free_price_zero;
