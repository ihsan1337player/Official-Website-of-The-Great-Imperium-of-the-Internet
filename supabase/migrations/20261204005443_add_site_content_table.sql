/*
# Editable front-page content (High Command only)

1. Purpose
- Makes the landing page's text sections ("Who are we?", "How do i join?",
  "What if there isnt a group?", and the closing quote) editable through the
  app instead of hard-coded. Only members with High Command permissions
  (head admins, including the owner/Imperator) may change the text.
- Every visitor, including signed-out ones, can READ the text, so the
  SELECT policy is intentionally public. Only aggregate content strings are
  exposed — no member data lives in this table.

2. New Tables
- `site_content`
  - `section` (text, primary key) — stable identifier, e.g. 'who_are_we'.
  - `content` (text, not null) — the section text; paragraphs separated
    by blank lines.
  - `updated_at` (timestamptz, not null, default now()).

3. Security Changes
- RLS enabled on `site_content`.
- SELECT: public (anon + authenticated) — the front page is public.
- INSERT / UPDATE: authenticated users who are unbanned head admins
  (same check as announcements), enforced by policy.
- Grants: SELECT to anon + authenticated; INSERT + UPDATE to authenticated.
  No DELETE grant — sections are fixed keys, content is only ever edited.

4. Notes
- Seeded with the current hard-coded front-page text so nothing changes
  visually after this migration. Stable section keys are used, never
  generated ids.
*/

CREATE TABLE IF NOT EXISTS site_content (
  section text PRIMARY KEY,
  content text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE site_content ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON site_content TO anon, authenticated;
GRANT INSERT, UPDATE ON site_content TO authenticated;

DROP POLICY IF EXISTS "site_content_select_public" ON site_content;
CREATE POLICY "site_content_select_public" ON site_content
FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "site_content_insert_head_admin" ON site_content;
CREATE POLICY "site_content_insert_head_admin" ON site_content
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM members
    WHERE members.user_id = auth.uid()
      AND members.is_head_admin = true
      AND members.is_banned = false
  )
);

DROP POLICY IF EXISTS "site_content_update_head_admin" ON site_content;
CREATE POLICY "site_content_update_head_admin" ON site_content
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM members
    WHERE members.user_id = auth.uid()
      AND members.is_head_admin = true
      AND members.is_banned = false
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM members
    WHERE members.user_id = auth.uid()
      AND members.is_head_admin = true
      AND members.is_banned = false
  )
);

INSERT INTO site_content (section, content) VALUES
  ('who_are_we', 'We are an internet clan/organization whose purpose is to govern and keep the internet in check. We are especially against furries and woke content directed toward minors.'),
  ('how_do_i_join', E'To join and climb the ranks in TGII, you simply just need to join the main hub on the website and then search for a group within your game/platform that has the official TGII seal in its title or anywhere inside the group.\n\nOnce you joined, its required to check the site daily for announcements. You do not need discord or any social media to join, all you need is the game.'),
  ('what_if_no_group', E'If there isnt any kind of organized group in your game, you will need to create your own. If you make a group, you will automatically be appointed Group Director.\n\nFor your group to be officially recognized, You need to insert the seal: [TGII]. Any member of any rank can make a new group. Every official group must follow TGIIs beliefs and in group rank structure.\n\nGroups can make special units like special forces or other non standard units.'),
  ('closing_quote', '"so ye gl to ur journey and uh have fun ig trolling furries or smth"')
ON CONFLICT (section) DO NOTHING;
