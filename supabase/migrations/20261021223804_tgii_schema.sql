/*
# TGII Schema — Members, Announcements, Laws

## Overview
Sets up the core data tables for The Great Imperium of the Internet:
members, announcements, and laws. All tables use Supabase auth with
username/password (no email required from the user's perspective).

## New Tables

### members
- `user_id` (uuid, primary key, references auth.users) — the Supabase auth user
- `username` (text, unique, not null) — display name chosen at sign-up
- `avatar_url` (text, nullable) — optional avatar image URL
- `rank` (text, not null, default 'Group Recruit') — member rank
- `is_admin` (boolean, default false) — derived from rank being Executive+
- `is_head_admin` (boolean, default false) — derived from rank being High Command
- `is_banned` (boolean, default false) — banned members can't access the hub
- `joined_at` (timestamptz, default now()) — when the member pledged

### announcements
- `id` (uuid, primary key)
- `title` (text, not null)
- `content` (text, not null)
- `author_user_id` (uuid, references auth.users) — who posted it
- `author_username` (text) — denormalized for display
- `created_at` (timestamptz, default now())

### laws
- `id` (uuid, primary key)
- `numeral` (text, not null) — Roman numeral label
- `content` (text, not null) — the law text
- `display_order` (int, default 1) — sort order
- `created_at` (timestamptz, default now())

## Security (RLS)
- members: anyone authenticated can read the roster; users can insert their
  own row on join; only admins can update (rank/ban) non-head-admin rows;
  the Imperator (owner) can update anyone. No deletes.
- announcements: anyone authenticated can read; only head admins/owner can
  insert and delete.
- laws: anyone authenticated can read; only head admins/owner can insert,
  update, and delete.

## Notes
- `is_admin` and `is_head_admin` are kept as denormalized boolean columns
  for fast filtering/display, kept in sync with `rank` by the app layer.
- Email is not surfaced to users — Supabase auth is configured so email
  confirmation is OFF and the app uses a synthetic email internally.
*/

-- Enable the pgcrypto extension for gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============ MEMBERS TABLE ============
CREATE TABLE IF NOT EXISTS members (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL,
  avatar_url text,
  rank text NOT NULL DEFAULT 'Group Recruit',
  is_admin boolean NOT NULL DEFAULT false,
  is_head_admin boolean NOT NULL DEFAULT false,
  is_banned boolean NOT NULL DEFAULT false,
  joined_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE members ENABLE ROW LEVEL SECURITY;

-- Everyone signed in can view the roster
DROP POLICY IF EXISTS "members_select_authenticated" ON members;
CREATE POLICY "members_select_authenticated" ON members FOR SELECT
  TO authenticated USING (true);

-- A user can create their own member row when joining
DROP POLICY IF EXISTS "members_insert_own" ON members;
CREATE POLICY "members_insert_own" ON members FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

-- Admins and head admins can update ranks/bans for non-head-admin members.
-- The owner (Imperator) can update anyone. We enforce via a check that the
-- updater is an admin (is_admin or is_head_admin) and either the target is
-- not a head admin, or the updater is the Imperator.
-- Note: this policy is a first line of defense; the app layer also enforces.
DROP POLICY IF EXISTS "members_update_by_admins" ON members;
CREATE POLICY "members_update_by_admins" ON members FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM members AS me
      WHERE me.user_id = auth.uid()
        AND me.is_admin = true
        AND me.is_banned = false
        AND (
          -- target is not a head admin, OR updater is the Imperator (owner)
          (SELECT is_head_admin FROM members AS tgt WHERE tgt.user_id = members.user_id) = false
          OR me.rank = 'Imperator'
        )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM members AS me
      WHERE me.user_id = auth.uid()
        AND me.is_admin = true
        AND me.is_banned = false
        AND (
          (SELECT is_head_admin FROM members AS tgt WHERE tgt.user_id = members.user_id) = false
          OR me.rank = 'Imperator'
        )
    )
  );

-- ============ ANNOUNCEMENTS TABLE ============
CREATE TABLE IF NOT EXISTS announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL,
  author_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  author_username text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "announcements_select_authenticated" ON announcements;
CREATE POLICY "announcements_select_authenticated" ON announcements FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "announcements_insert_head_admin" ON announcements;
CREATE POLICY "announcements_insert_head_admin" ON announcements FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM members
      WHERE members.user_id = auth.uid()
        AND members.is_head_admin = true
        AND members.is_banned = false
    )
  );

DROP POLICY IF EXISTS "announcements_delete_head_admin" ON announcements;
CREATE POLICY "announcements_delete_head_admin" ON announcements FOR DELETE
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM members
      WHERE members.user_id = auth.uid()
        AND members.is_head_admin = true
        AND members.is_banned = false
    )
  );

-- ============ LAWS TABLE ============
CREATE TABLE IF NOT EXISTS laws (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  numeral text NOT NULL,
  content text NOT NULL,
  display_order integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE laws ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "laws_select_authenticated" ON laws;
CREATE POLICY "laws_select_authenticated" ON laws FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "laws_insert_head_admin" ON laws;
CREATE POLICY "laws_insert_head_admin" ON laws FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM members
      WHERE members.user_id = auth.uid()
        AND members.is_head_admin = true
        AND members.is_banned = false
    )
  );

DROP POLICY IF EXISTS "laws_update_head_admin" ON laws;
CREATE POLICY "laws_update_head_admin" ON laws FOR UPDATE
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM members
      WHERE members.user_id = auth.uid()
        AND members.is_head_admin = true
        AND members.is_banned = false
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM members
      WHERE members.user_id = auth.uid()
        AND members.is_head_admin = true
        AND members.is_banned = false
    )
  );

DROP POLICY IF EXISTS "laws_delete_head_admin" ON laws;
CREATE POLICY "laws_delete_head_admin" ON laws FOR DELETE
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM members
      WHERE members.user_id = auth.uid()
        AND members.is_head_admin = true
        AND members.is_banned = false
    )
  );
