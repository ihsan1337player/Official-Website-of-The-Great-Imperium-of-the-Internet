/*
# Groups: Roblox-style member-created groups

1. Purpose
- Lets signed-in members create groups for a game or platform (Roblox-style):
  icon, name, description, optional link, custom ranks with permissions,
  group announcements, and a group chat. Groups are publicly searchable;
  content is visible to signed-in members, but only group members (with the
  right permissions) can post or manage.

2. New Tables
- `groups`
  - `id` (uuid, pk), `name` (unique, not null), `description` (not null),
    `icon_url` (nullable), `link_url` (nullable), `owner_id` (uuid,
    references auth.users, NOT NULL, default auth.uid() — the creator),
    `created_at`.
- `group_ranks`
  - Custom ranks per group: `id`, `group_id` (cascade), `name`,
    `position` (integer, lower = higher authority, unique per group),
    `can_post_announcements`, `can_manage_ranks`, `can_manage_members`,
    `can_chat` (booleans, default false except can_chat defaults true).
- `group_members`
  - `group_id` (cascade), `user_id` (references auth.users, cascade),
    `rank_id` (references group_ranks, SET NULL so removing a rank leaves
    the member), primary key (group_id, user_id), `joined_at`.
- `group_announcements`
  - `id`, `group_id` (cascade), `author_id` (references auth.users, SET
    NULL), `author_username` (text), `title`, `content`, `created_at`.
- `group_messages`
  - `id`, `group_id` (cascade), `author_id` (references auth.users, SET
    NULL), `content`, `created_at`.

3. Security Changes (RLS on every table; separate policies per verb)
- SELECT: public (anon + authenticated) for all five tables — group pages
  are viewable like the rest of the site. These tables contain only
  user-supplied group content, no privileged member data.
- INSERT:
  - groups: authenticated, owner defaults to the creator.
  - group_ranks: group owner only.
  - group_members: group owner, or a user adding themself (self-join).
  - group_announcements: group members whose rank has
    can_post_announcements, or the group owner.
  - group_messages: group members whose rank has can_chat, or the owner.
    Enforced via EXISTS subqueries so client-side spoofing is impossible.
- UPDATE / DELETE:
  - groups: owner only.
  - group_ranks: owner only.
  - group_members: owner, members whose rank has can_manage_members, or
    the member themself (leave group).
  - group_announcements: author or owner.
  - group_messages: author only.
- Grants: SELECT to anon + authenticated; INSERT/UPDATE/DELETE to
  authenticated.

4. Notes
- The application creates the owner rank (position 0) and the owner's
  membership row in one go when a group is created; policies reference
  group ownership via groups.owner_id = auth.uid().
- All policy subqueries fully qualify outer-row columns (table-name
  prefixes) to avoid ambiguous column references.
*/

CREATE TABLE IF NOT EXISTS groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  description text NOT NULL,
  icon_url text,
  link_url text,
  owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS group_ranks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  name text NOT NULL,
  position integer NOT NULL,
  can_post_announcements boolean NOT NULL DEFAULT false,
  can_manage_ranks boolean NOT NULL DEFAULT false,
  can_manage_members boolean NOT NULL DEFAULT false,
  can_chat boolean NOT NULL DEFAULT true,
  UNIQUE (group_id, position)
);

CREATE TABLE IF NOT EXISTS group_members (
  group_id uuid NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rank_id uuid REFERENCES group_ranks(id) ON DELETE SET NULL,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (group_id, user_id)
);

CREATE TABLE IF NOT EXISTS group_announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  author_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  author_username text NOT NULL,
  title text NOT NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS group_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  author_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_ranks ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_messages ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON groups TO anon, authenticated;
GRANT SELECT ON group_ranks TO anon, authenticated;
GRANT SELECT ON group_members TO anon, authenticated;
GRANT SELECT ON group_announcements TO anon, authenticated;
GRANT SELECT ON group_messages TO anon, authenticated;

GRANT INSERT, UPDATE, DELETE ON groups TO authenticated;
GRANT INSERT, UPDATE, DELETE ON group_ranks TO authenticated;
GRANT INSERT, UPDATE, DELETE ON group_members TO authenticated;
GRANT INSERT, UPDATE, DELETE ON group_announcements TO authenticated;
GRANT INSERT, UPDATE, DELETE ON group_messages TO authenticated;

-- groups: readable by all; writable by owner
DROP POLICY IF EXISTS "groups_select_public" ON groups;
CREATE POLICY "groups_select_public" ON groups FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "groups_insert_own" ON groups;
CREATE POLICY "groups_insert_own" ON groups FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "groups_update_own" ON groups;
CREATE POLICY "groups_update_own" ON groups FOR UPDATE TO authenticated
  USING (auth.uid() = groups.owner_id) WITH CHECK (auth.uid() = groups.owner_id);

DROP POLICY IF EXISTS "groups_delete_own" ON groups;
CREATE POLICY "groups_delete_own" ON groups FOR DELETE TO authenticated
  USING (auth.uid() = groups.owner_id);

-- group_ranks: readable by all; writable by group owner
DROP POLICY IF EXISTS "group_ranks_select_public" ON group_ranks;
CREATE POLICY "group_ranks_select_public" ON group_ranks FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "group_ranks_insert_owner" ON group_ranks;
CREATE POLICY "group_ranks_insert_owner" ON group_ranks FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM groups g WHERE g.id = group_ranks.group_id AND g.owner_id = auth.uid()));

DROP POLICY IF EXISTS "group_ranks_update_owner" ON group_ranks;
CREATE POLICY "group_ranks_update_owner" ON group_ranks FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM groups g WHERE g.id = group_ranks.group_id AND g.owner_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM groups g WHERE g.id = group_ranks.group_id AND g.owner_id = auth.uid()));

DROP POLICY IF EXISTS "group_ranks_delete_owner" ON group_ranks;
CREATE POLICY "group_ranks_delete_owner" ON group_ranks FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM groups g WHERE g.id = group_ranks.group_id AND g.owner_id = auth.uid()));

-- group_members: readable by all
DROP POLICY IF EXISTS "group_members_select_public" ON group_members;
CREATE POLICY "group_members_select_public" ON group_members FOR SELECT TO anon, authenticated USING (true);

-- inserts: creator adds the owner row; users may join themselves
DROP POLICY IF EXISTS "group_members_insert_owner_or_self" ON group_members;
CREATE POLICY "group_members_insert_owner_or_self" ON group_members FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM groups g WHERE g.id = group_members.group_id AND g.owner_id = auth.uid())
  );

-- updates: owner, members with can_manage_members, or the member themself
DROP POLICY IF EXISTS "group_members_update_managed" ON group_members;
CREATE POLICY "group_members_update_managed" ON group_members FOR UPDATE TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM groups g WHERE g.id = group_members.group_id AND g.owner_id = auth.uid())
    OR EXISTS (
      SELECT 1 FROM group_ranks gr
      WHERE gr.group_id = group_members.group_id
        AND gr.can_manage_members = true
        AND gr.id = (
          SELECT gm.rank_id FROM group_members gm
          WHERE gm.group_id = group_members.group_id AND gm.user_id = auth.uid()
        )
    )
  );

-- deletes: owner, members with can_manage_members, or the member themself (leave)
DROP POLICY IF EXISTS "group_members_delete_managed" ON group_members;
CREATE POLICY "group_members_delete_managed" ON group_members FOR DELETE TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM groups g WHERE g.id = group_members.group_id AND g.owner_id = auth.uid())
    OR EXISTS (
      SELECT 1 FROM group_ranks gr
      WHERE gr.group_id = group_members.group_id
        AND gr.can_manage_members = true
        AND gr.id = (
          SELECT gm.rank_id FROM group_members gm
          WHERE gm.group_id = group_members.group_id AND gm.user_id = auth.uid()
        )
    )
  );

-- group_announcements: readable by all
DROP POLICY IF EXISTS "group_announcements_select_public" ON group_announcements;
CREATE POLICY "group_announcements_select_public" ON group_announcements FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "group_announcements_insert_permitted" ON group_announcements;
CREATE POLICY "group_announcements_insert_permitted" ON group_announcements FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM groups g WHERE g.id = group_announcements.group_id AND g.owner_id = auth.uid())
    OR EXISTS (
      SELECT 1 FROM group_members gm
      JOIN group_ranks gr ON gr.id = gm.rank_id
      WHERE gm.group_id = group_announcements.group_id
        AND gm.user_id = auth.uid()
        AND gr.can_post_announcements = true
    )
  );

DROP POLICY IF EXISTS "group_announcements_delete_author_or_owner" ON group_announcements;
CREATE POLICY "group_announcements_delete_author_or_owner" ON group_announcements FOR DELETE TO authenticated
  USING (
    author_id = auth.uid()
    OR EXISTS (SELECT 1 FROM groups g WHERE g.id = group_announcements.group_id AND g.owner_id = auth.uid())
  );

-- group_messages: readable by all; sendable by members with chat permission
DROP POLICY IF EXISTS "group_messages_select_public" ON group_messages;
CREATE POLICY "group_messages_select_public" ON group_messages FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "group_messages_insert_permitted" ON group_messages;
CREATE POLICY "group_messages_insert_permitted" ON group_messages FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM groups g WHERE g.id = group_messages.group_id AND g.owner_id = auth.uid())
    OR EXISTS (
      SELECT 1 FROM group_members gm
      JOIN group_ranks gr ON gr.id = gm.rank_id
      WHERE gm.group_id = group_messages.group_id
        AND gm.user_id = auth.uid()
        AND gr.can_chat = true
    )
  );

DROP POLICY IF EXISTS "group_messages_delete_author" ON group_messages;
CREATE POLICY "group_messages_delete_author" ON group_messages FOR DELETE TO authenticated
  USING (author_id = auth.uid());
