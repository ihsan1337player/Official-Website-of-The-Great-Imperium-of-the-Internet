/*
# Add site stats: registered member count and online presence

1. Purpose
- The public landing page needs to show two numbers to every visitor
  (including signed-out visitors): total registered members and how many
  members are currently online. The members table itself is only readable
  by signed-in users, so the raw table must NOT be exposed publicly.
  Instead, a tiny SECURITY DEFINER function exposes ONLY the two numbers.

2. Modified Tables
- `members`
  - New column `last_seen_at` (timestamptz, nullable). Signed-in members
    periodically write the current time here ("heartbeat"). A member counts
    as "online" when this is within the last 5 minutes.

3. New Functions
- `get_site_stats()` returns `total_members` (bigint) and `online_members`
  (bigint). SECURITY DEFINER so it can read `members` on behalf of callers;
  it exposes only aggregate counts, never member rows.

4. Security Changes
- Column-restricted grant: signed-in users may UPDATE only the
  `last_seen_at` column of their own row (GRANT UPDATE (last_seen_at)).
  All other columns remain protected by the existing policies.
- New RLS policy `members_update_own_last_seen` so a member can heartbeat
  their own row; the existing admin-only update policy is unchanged.
- `get_site_stats()` is revocated from PUBLIC and granted to `anon` and
  `authenticated` so the landing page can call it signed-out.

5. Notes
- Adding a nullable column does not touch any existing data.
- The 5-minute online window matches the frontend heartbeat interval
  (every 2 minutes).
*/

ALTER TABLE members ADD COLUMN IF NOT EXISTS last_seen_at timestamptz;

GRANT UPDATE (last_seen_at) ON members TO authenticated;

DROP POLICY IF EXISTS "members_update_own_last_seen" ON members;
CREATE POLICY "members_update_own_last_seen" ON members
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION get_site_stats()
RETURNS TABLE (total_members bigint, online_members bigint)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    (SELECT count(*) FROM members WHERE is_banned = false),
    (SELECT count(*) FROM members WHERE is_banned = false AND last_seen_at > now() - interval '5 minutes')
$$;

REVOKE EXECUTE ON FUNCTION get_site_stats() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_site_stats() TO anon, authenticated;
