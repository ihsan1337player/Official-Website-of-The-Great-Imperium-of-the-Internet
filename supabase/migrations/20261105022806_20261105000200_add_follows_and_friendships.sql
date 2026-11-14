/*
# Add follows and friendships

Adds two ways for members to connect: following (one-way) and friendship (mutual, requires acceptance).

## 1. New Tables

### `follows`
- `follower_id` (uuid, references the signed-in user who follows)
- `followee_id` (uuid, references the user being followed)
- `created_at` (timestamp, defaults to now)
- Primary key is the pair, so a person can follow another only once. A person cannot follow themselves.

### `friendships`
- `requester_id` (uuid, the user who sent the friend request)
- `addressee_id` (uuid, the user who received it)
- `status` (text, either `pending` or `accepted`)
- `created_at` and `updated_at` (timestamps)
- Primary key is the pair. A unique index also stops a friendship being created twice in opposite directions. A person cannot befriend themselves.

## 2. Security

- Row level security is enabled on both tables.
- Only signed-in members can access these tables. Anonymous visitors have no access.
- Everyone signed in can read follows and friendships so counts and lists show on profiles.
- A member can only create a follow as themselves, and only remove follows they created.
- A member can only send a friend request as themselves, with status pending.
- Only the person who received a friend request can accept it (change status to accepted). That is the only column they can update.
- Either person in a friendship can remove it (unfriend, cancel a request, or decline).

## 3. Important Notes

1. Nothing existing is changed or removed.
2. Removing a member's account cascades and removes their follows and friendships.
*/

CREATE TABLE IF NOT EXISTS follows (
  follower_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  followee_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, followee_id),
  CONSTRAINT follows_no_self_follow CHECK (follower_id <> followee_id)
);

CREATE INDEX IF NOT EXISTS follows_followee_id_idx ON follows (followee_id);

ALTER TABLE follows ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON follows TO authenticated;

DROP POLICY IF EXISTS "follows_select_authenticated" ON follows;
CREATE POLICY "follows_select_authenticated" ON follows FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "follows_insert_own" ON follows;
CREATE POLICY "follows_insert_own" ON follows FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = follower_id);

DROP POLICY IF EXISTS "follows_delete_own" ON follows;
CREATE POLICY "follows_delete_own" ON follows FOR DELETE
  TO authenticated USING (auth.uid() = follower_id);

CREATE TABLE IF NOT EXISTS friendships (
  requester_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  addressee_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (requester_id, addressee_id),
  CONSTRAINT friendships_no_self_request CHECK (requester_id <> addressee_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS friendships_pair_unique_idx
  ON friendships (LEAST(requester_id, addressee_id), GREATEST(requester_id, addressee_id));

CREATE INDEX IF NOT EXISTS friendships_addressee_id_idx ON friendships (addressee_id);

ALTER TABLE friendships ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON friendships TO authenticated;
GRANT UPDATE (status, updated_at) ON friendships TO authenticated;

DROP POLICY IF EXISTS "friendships_select_participant" ON friendships;
CREATE POLICY "friendships_select_participant" ON friendships FOR SELECT
  TO authenticated USING (auth.uid() = requester_id OR auth.uid() = addressee_id);

DROP POLICY IF EXISTS "friendships_insert_requester" ON friendships;
CREATE POLICY "friendships_insert_requester" ON friendships FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = requester_id AND status = 'pending');

DROP POLICY IF EXISTS "friendships_accept_addressee" ON friendships;
CREATE POLICY "friendships_accept_addressee" ON friendships FOR UPDATE
  TO authenticated
  USING (auth.uid() = addressee_id)
  WITH CHECK (auth.uid() = addressee_id AND status = 'accepted');

DROP POLICY IF EXISTS "friendships_delete_participant" ON friendships;
CREATE POLICY "friendships_delete_participant" ON friendships FOR DELETE
  TO authenticated USING (auth.uid() = requester_id OR auth.uid() = addressee_id);
