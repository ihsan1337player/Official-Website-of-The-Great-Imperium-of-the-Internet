/*
# Add direct messages and group chats between friends

1. New Tables
- `chat_conversations`: one row per direct message thread or group chat.
  - `kind` is either 'direct' or 'group'.
  - `name` is required for groups (1-60 characters) and must be empty for direct messages.
  - `created_by` records who started the conversation.
- `chat_conversation_members`: who belongs to each conversation (composite primary key, so a person appears once per conversation).
- `direct_messages`: messages posted inside a conversation. The author is always the signed-in user.

2. Functions
- `is_active_member()`: true when the signed-in user is a non-banned member.
- `is_conversation_member(conversation)`: true when the signed-in user belongs to a conversation. Used by the access rules so they can check membership without looping through their own table.
- `are_accepted_friends(a, b)`: true only when both people have an accepted friendship. Internal helper; not callable by app users directly.
- `open_direct_conversation(other_user_id)`: returns the existing direct message thread with a friend, or creates one.
- `create_group_conversation(group_name, friend_ids)`: creates a named group with the signed-in user and 2 to 49 accepted friends.

3. Security
- Row-level security is enabled on all three tables.
- Members can read only conversations they belong to, their memberships, and messages in those conversations.
- Members can post messages only to conversations they belong to, and only as themselves, and only when not banned.
- Conversations and memberships cannot be created or edited directly; they are created only through the functions above, which enforce the friendship rule.
- Anonymous visitors have no access to any of these tables.

4. Realtime
- `direct_messages` is added to the realtime feed so new messages appear live for members.

5. Important Notes
- Re-running this migration is safe: tables, policies, and functions are created only if missing or replaced.
*/

CREATE TABLE IF NOT EXISTS public.chat_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('direct', 'group')),
  name text,
  created_by uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chat_conversations_name_matches_kind CHECK (
    (kind = 'direct' AND name IS NULL)
    OR (kind = 'group' AND name IS NOT NULL AND char_length(name) BETWEEN 1 AND 60)
  )
);

CREATE TABLE IF NOT EXISTS public.chat_conversation_members (
  conversation_id uuid NOT NULL REFERENCES public.chat_conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (conversation_id, user_id)
);

CREATE INDEX IF NOT EXISTS chat_conversation_members_user_idx
  ON public.chat_conversation_members (user_id);

CREATE TABLE IF NOT EXISTS public.direct_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.chat_conversations(id) ON DELETE CASCADE,
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  content text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS direct_messages_conversation_created_idx
  ON public.direct_messages (conversation_id, created_at DESC);

ALTER TABLE public.chat_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_conversation_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.direct_messages ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_active_member()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.members m
    WHERE m.user_id = auth.uid() AND m.is_banned = false
  );
$$;

CREATE OR REPLACE FUNCTION public.is_conversation_member(conversation uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.chat_conversation_members m
    WHERE m.conversation_id = conversation AND m.user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.are_accepted_friends(a uuid, b uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.friendships f
    WHERE f.status = 'accepted'
      AND ((f.requester_id = a AND f.addressee_id = b) OR (f.requester_id = b AND f.addressee_id = a))
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_active_member() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_active_member() TO authenticated;
REVOKE EXECUTE ON FUNCTION public.is_conversation_member(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_conversation_member(uuid) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.are_accepted_friends(uuid, uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.open_direct_conversation(other_user_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  me uuid := auth.uid();
  existing_id uuid;
  new_id uuid;
BEGIN
  IF me IS NULL OR NOT public.is_active_member() THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;
  IF other_user_id IS NULL OR other_user_id = me THEN
    RAISE EXCEPTION 'Invalid recipient';
  END IF;
  IF NOT public.are_accepted_friends(me, other_user_id) THEN
    RAISE EXCEPTION 'You can only message accepted friends';
  END IF;

  SELECT c.id INTO existing_id
  FROM public.chat_conversations c
  WHERE c.kind = 'direct'
    AND EXISTS (SELECT 1 FROM public.chat_conversation_members a WHERE a.conversation_id = c.id AND a.user_id = me)
    AND EXISTS (SELECT 1 FROM public.chat_conversation_members b WHERE b.conversation_id = c.id AND b.user_id = other_user_id)
  LIMIT 1;

  IF existing_id IS NOT NULL THEN
    RETURN existing_id;
  END IF;

  INSERT INTO public.chat_conversations (kind, created_by)
  VALUES ('direct', me)
  RETURNING id INTO new_id;

  INSERT INTO public.chat_conversation_members (conversation_id, user_id)
  VALUES (new_id, me), (new_id, other_user_id);

  RETURN new_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_group_conversation(group_name text, friend_ids uuid[])
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  me uuid := auth.uid();
  clean_name text := btrim(group_name);
  friend_id uuid;
  new_id uuid;
BEGIN
  IF me IS NULL OR NOT public.is_active_member() THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;
  IF char_length(clean_name) < 1 OR char_length(clean_name) > 60 THEN
    RAISE EXCEPTION 'Group name must be 1 to 60 characters';
  END IF;
  IF friend_ids IS NULL OR cardinality(friend_ids) < 2 OR cardinality(friend_ids) > 49 THEN
    RAISE EXCEPTION 'Choose between 2 and 49 friends';
  END IF;

  FOREACH friend_id IN ARRAY friend_ids LOOP
    IF friend_id = me OR NOT public.are_accepted_friends(me, friend_id) THEN
      RAISE EXCEPTION 'You can only add accepted friends to a group';
    END IF;
  END LOOP;

  INSERT INTO public.chat_conversations (kind, name, created_by)
  VALUES ('group', clean_name, me)
  RETURNING id INTO new_id;

  INSERT INTO public.chat_conversation_members (conversation_id, user_id)
  SELECT new_id, member_id
  FROM (SELECT me AS member_id UNION SELECT unnest(friend_ids)) AS members_to_add;

  RETURN new_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.open_direct_conversation(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.open_direct_conversation(uuid) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.create_group_conversation(text, uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_group_conversation(text, uuid[]) TO authenticated;

REVOKE ALL ON TABLE public.chat_conversations FROM anon;
REVOKE ALL ON TABLE public.chat_conversation_members FROM anon;
REVOKE ALL ON TABLE public.direct_messages FROM anon;
REVOKE ALL ON TABLE public.chat_conversations FROM authenticated;
REVOKE ALL ON TABLE public.chat_conversation_members FROM authenticated;
REVOKE ALL ON TABLE public.direct_messages FROM authenticated;
GRANT SELECT ON TABLE public.chat_conversations TO authenticated;
GRANT SELECT ON TABLE public.chat_conversation_members TO authenticated;
GRANT SELECT ON TABLE public.direct_messages TO authenticated;
GRANT INSERT (conversation_id, content) ON TABLE public.direct_messages TO authenticated;

DROP POLICY IF EXISTS "conversations_select_member" ON public.chat_conversations;
CREATE POLICY "conversations_select_member"
  ON public.chat_conversations
  FOR SELECT
  TO authenticated
  USING (public.is_conversation_member(id));

DROP POLICY IF EXISTS "conversation_members_select_member" ON public.chat_conversation_members;
CREATE POLICY "conversation_members_select_member"
  ON public.chat_conversation_members
  FOR SELECT
  TO authenticated
  USING (public.is_conversation_member(conversation_id));

DROP POLICY IF EXISTS "direct_messages_select_member" ON public.direct_messages;
CREATE POLICY "direct_messages_select_member"
  ON public.direct_messages
  FOR SELECT
  TO authenticated
  USING (public.is_conversation_member(conversation_id));

DROP POLICY IF EXISTS "direct_messages_insert_member" ON public.direct_messages;
CREATE POLICY "direct_messages_insert_member"
  ON public.direct_messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    author_id = auth.uid()
    AND public.is_conversation_member(conversation_id)
    AND public.is_active_member()
  );

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'direct_messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.direct_messages;
  END IF;
END
$$;
