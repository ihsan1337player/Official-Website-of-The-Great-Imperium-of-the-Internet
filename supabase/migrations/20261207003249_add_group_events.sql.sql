/*
# Group Events (Roblox-style)

1. New Table
- `group_events` — events posted inside a group, similar to Roblox group events.
  - `id` (uuid, primary key, auto-generated)
  - `group_id` (uuid, not null, references `groups`, cascade-deleted with the group)
  - `author_id` (uuid, references `auth.users`, defaults to the signed-in user)
  - `author_username` (text, not null, display name captured at post time)
  - `title` (text, not null, event title)
  - `description` (text, not null, event details)
  - `event_at` (timestamptz, not null, when the event takes place)
  - `created_at` (timestamptz, defaults to now)

2. Modified Tables
- `group_ranks`: new column `can_post_events` (boolean, not null, default false) —
  controls which ranks may post events, mirroring `can_post_announcements`.
  Owner always bypasses.

3. Indexes
- `idx_group_events_group_id` on (`group_id`, `event_at`) for listing events per group.

4. Security
- RLS enabled on `group_events`.
- SELECT: public read (`anon` + `authenticated`, `USING (true)`) — events are visible
  to anyone who can view the group, matching announcements.
- INSERT: only the group owner, or a member whose rank has `can_post_events` = true.
- DELETE: only the event's author or the group owner.
- Column references inside policy subqueries are fully qualified to avoid ambiguity.
- Grants: SELECT to `anon` + `authenticated`; INSERT + DELETE to `authenticated` only.
*/

CREATE TABLE IF NOT EXISTS group_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  author_username text NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  event_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_group_events_group_id ON group_events (group_id, event_at);

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'group_ranks' AND column_name = 'can_post_events'
  ) THEN
    ALTER TABLE public.group_ranks ADD COLUMN can_post_events boolean NOT NULL DEFAULT false;
  END IF;
END $$;

ALTER TABLE group_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view group events" ON group_events;
CREATE POLICY "Anyone can view group events"
ON group_events FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Authorized members can post group events" ON group_events;
CREATE POLICY "Authorized members can post group events"
ON group_events FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = author_id
  AND (
    EXISTS (
      SELECT 1 FROM public.groups
      WHERE public.groups.id = group_events.group_id
      AND public.groups.owner_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1
      FROM public.group_members
      JOIN public.group_ranks ON group_ranks.id = group_members.rank_id
      WHERE group_members.group_id = group_events.group_id
      AND group_members.user_id = auth.uid()
      AND group_ranks.can_post_events = true
    )
  )
);

DROP POLICY IF EXISTS "Authors or owner can delete group events" ON group_events;
CREATE POLICY "Authors or owner can delete group events"
ON group_events FOR DELETE
TO authenticated
USING (
  auth.uid() = author_id
  OR EXISTS (
    SELECT 1 FROM public.groups
    WHERE public.groups.id = group_events.group_id
    AND public.groups.owner_id = auth.uid()
  )
);

GRANT SELECT ON group_events TO anon, authenticated;
GRANT INSERT, DELETE ON group_events TO authenticated;
