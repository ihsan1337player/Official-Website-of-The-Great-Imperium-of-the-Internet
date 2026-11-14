/*
# Add customizable member name styles

1. Modified Tables
- `members` gains two cosmetic columns used to display a member's username:
  - `name_font` (text, default "default"): one of default, imperial, classic, mono, script, bold.
  - `name_style` (text, default "plain"): one of plain, gold, crimson, ocean, aurora. Gradient styles animate.

2. Security
- Each column is restricted by a check constraint to the approved choices, so arbitrary values cannot be stored.
- Members can change only their own row under the existing self-update policy, so no new policy is needed.

3. Important Notes
- Existing members automatically keep the default plain name.
- Re-running this migration is safe: constraints are replaced rather than duplicated.
*/

ALTER TABLE public.members
  ADD COLUMN IF NOT EXISTS name_font text NOT NULL DEFAULT 'default';

ALTER TABLE public.members
  ADD COLUMN IF NOT EXISTS name_style text NOT NULL DEFAULT 'plain';

ALTER TABLE public.members DROP CONSTRAINT IF EXISTS members_name_font_check;
ALTER TABLE public.members
  ADD CONSTRAINT members_name_font_check
  CHECK (name_font IN ('default', 'imperial', 'classic', 'mono', 'script', 'bold'));

ALTER TABLE public.members DROP CONSTRAINT IF EXISTS members_name_style_check;
ALTER TABLE public.members
  ADD CONSTRAINT members_name_style_check
  CHECK (name_style IN ('plain', 'gold', 'crimson', 'ocean', 'aurora'));
