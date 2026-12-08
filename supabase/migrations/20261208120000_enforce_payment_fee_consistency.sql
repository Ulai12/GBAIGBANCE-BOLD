-- Enforce consistency between fee_payer, amount_charged_xof and organizer_payout_xof.
-- Buyer pays face + platform fee; organizer receives face - platform fee (min 0).
-- Applied after verifying 0 rows in payments (empty table).

ALTER TABLE public.payments
ADD CONSTRAINT payments_fee_consistency_check
CHECK (
  (
    fee_payer = 'buyer'
    AND amount_charged_xof = amount_face_xof + platform_fee_xof
  )
  OR
  (
    fee_payer = 'organizer'
    AND amount_charged_xof = amount_face_xof
    AND organizer_payout_xof = GREATEST(amount_face_xof - platform_fee_xof, 0)
  )
);

COMMENT ON CONSTRAINT payments_fee_consistency_check ON public.payments IS
'Ensures amount_charged and organizer_payout are consistent with fee_payer and platform_fee. Buyer pays face + platform; organizer receives face - platform (floored at 0).';

-- Rollback:
-- ALTER TABLE public.payments DROP CONSTRAINT IF EXISTS payments_fee_consistency_check;
