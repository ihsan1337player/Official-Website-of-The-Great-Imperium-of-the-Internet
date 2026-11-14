/*
# Add profile customization columns + profile assets storage bucket

## Overview
Extends the `members` table so each member can customize their profile page
with a bio, banner image, and a profile song. Adds a storage bucket for
uploading profile images and audio files.

## Changes to `members`
- `bio` (text, nullable) — member-written biography shown on profile page
- `banner_url` (text, nullable) — background banner image URL
- `profile_song_url` (text, nullable) — URL to an audio file (mp3/jr/wav) that
  auto-plays when someone views the profile
- `profile_song_name` (text, nullable) — display name for the song

## Storage
- New bucket `profile-assets` (public) for member-uploaded images and audio.
- Policies: authenticated users can read all assets; authenticated users can
  upload/update/delete only objects in their own folder (`<user_id>/...`).

## Security
- RLS update policy on `members` extended so users can update their own bio,
  banner_url, profile_song_url, profile_song_name (self-edit only). Admins
  keep their existing ability to update rank/ban fields on others.
*/

-- ============ ADD PROFILE COLUMNS ============
ALTER TABLE members ADD COLUMN IF NOT EXISTS bio text;
ALTER TABLE members ADD COLUMN IF NOT EXISTS banner_url text;
ALTER TABLE members ADD COLUMN IF NOT EXISTS profile_song_url text;
ALTER TABLE members ADD COLUMN IF NOT EXISTS profile_song_name text;

-- ============ STORAGE BUCKET ============
INSERT INTO storage.buckets (id, name, public)
VALUES ('profile-assets', 'profile-assets', true)
ON CONFLICT (id) DO NOTHING;

-- Read: anyone authenticated can view profile assets
DROP POLICY IF EXISTS "profile_assets_read" ON storage.objects;
CREATE POLICY "profile_assets_read" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'profile-assets');

-- Insert: authenticated users can upload to their own folder
DROP POLICY IF EXISTS "profile_assets_insert_own" ON storage.objects;
CREATE POLICY "profile_assets_insert_own" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'profile-assets'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Update: users can update only their own folder's objects
DROP POLICY IF EXISTS "profile_assets_update_own" ON storage.objects;
CREATE POLICY "profile_assets_update_own" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'profile-assets'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'profile-assets'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Delete: users can delete only their own folder's objects
DROP POLICY IF EXISTS "profile_assets_delete_own" ON storage.objects;
CREATE POLICY "profile_assets_delete_own" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'profile-assets'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ============ MEMBERS UPDATE POLICY ============
-- Replace the existing update policy so users can also edit their own
-- profile fields (bio, banner, song), while admins keep rank/ban powers.
-- We add a self-update policy alongside the existing admin policy.

DROP POLICY IF EXISTS "members_update_self_profile" ON members;
CREATE POLICY "members_update_self_profile" ON members FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
