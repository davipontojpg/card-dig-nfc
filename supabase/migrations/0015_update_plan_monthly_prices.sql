-- ============================================================================
-- Migration 0015: Update commercial monthly prices for intermediate & top plans
-- - Cardápio + NFC (menu_nfc): R$ 49,90 -> R$ 39,90
-- - Cardápio + NFC + Promoções (menu_nfc_promotions): R$ 59,90 -> R$ 49,90
-- Não altera snapshots (monthly_price_snapshot) de assinaturas existentes.
-- ============================================================================

update public.plans
set monthly_price = 39.90
where code = 'menu_nfc';

update public.plans
set monthly_price = 49.90
where code = 'menu_nfc_promotions';
