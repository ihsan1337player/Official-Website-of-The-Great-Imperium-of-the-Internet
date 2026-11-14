/*
# Expand name styles: more fonts and custom gradients

1. Modified Tables
- `members.name_font` now accepts 16 fonts (adds lora, montserrat, bebas, pacifico, caveat, orbitron, abril, cormorant, righteous, permanent).
- `members.name_style` now also accepts "custom", which uses the member's own two colors.
- `members.name_gradient_from` and `members.name_gradient_to` (text, default brand colors) store the custom gradient colors.

2. Security
- Gradient colors are restricted by a check constraint to 6-digit hex values (for example #7a4e00), so no other text can be stored.
- Constraints are replaced rather than duplicated on re-run.
*/

ALTER TABLE public.members
  ADD COLUMN IF NOT EXISTS name_gradient_from text NOT NULL DEFAULT '#7a4e00';

ALTER TABLE public.members
  ADD COLUMN IF NOT EXISTS name_gradient_to text NOT NULL DEFAULT '#1f7a8c';

ALTER TABLE public.members DROP CONSTRAINT IF EXISTS members_name_font_check;
ALTER TABLE public.members
  ADD CONSTRAINT members_name_font_check
  CHECK (name_font IN (
    'default', 'imperial', 'classic', 'mono', 'script', 'bold',
    'lora', 'montserrat', 'bebas', 'pacifico', 'caveat', 'orbitron',
    'abril', 'cormorant', 'righteous', 'permanent'
  ));

ALTER TABLE public.members DROP CONSTRAINT IF EXISTS members_name_style_check;
ALTER TABLE public.members
  ADD CONSTRAINT members_name_style_check
  CHECK (name_style IN ('plain', 'gold', 'crimson', 'ocean', 'aurora', 'custom'));

ALTER TABLE public.members DROP CONSTRAINT IF EXISTS members_name_gradient_from_check;
ALTER TABLE public.members
  ADD CONSTRAINT members_name_gradient_from_check
  CHECK (name_gradient_from ~ '^#[0-9a-fA-F]{6}$');

ALTER TABLE public.members DROP CONSTRAINT IF EXISTS members_name_gradient_to_check;
ALTER TABLE public.members
  ADD CONSTRAINT members_name_gradient_to_check
  CHECK (name_gradient_to ~ '^#[0-9a-fA-F]{6}$');
