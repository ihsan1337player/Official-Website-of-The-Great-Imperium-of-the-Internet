/*
# Add group membership management

1. New Functions
- `add_group_members(target_conversation_id, friend_ids)`: any member of a group can add their accepted friends to it. Groups are capped at 50 members. People already in the group are skipped.
- `leave_group_conversation(target_conversation_id)`: a member removes themselves from a group. If the last member leaves, the group and its messages are removed.

2. Realtime
- `chat_conversation_members` is added to the realtime feed so that when someone adds you to a group, your conversation list updates live. Members only receive changes for conversations they belong to.

3. Security
- Both functions require a signed-in, non-banned member of the group.
- Only accepted friends of the person adding them can be added.
- Direct message threads cannot be added to or left through these functions.
- Anonymous visitors cannot call either function.

4. Important Notes
- Re-running this migration is safe: functions are replaced and the realtime step only runs when needed.
*/

CREATE OR REPLACE FUNCTION public.add_group_members(target_conversation_id uuid, friend_ids uuid[])
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  me uuid := auth.uid();
  conv_kind text;
  friend_uid uuid;
  new_count integer;
  current_count integer;
BEGIN
  IF me IS NULL OR NOT public.is_active_member() THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;
  IF NOT public.is_conversation_member(target_conversation_id) THEN
    RAISE EXCEPTION 'Not a member of this conversation';
  END IF;

  SELECT c.kind INTO conv_kind FROM public.chat_conversations c WHERE c.id = target_conversation_id;
  IF conv_kind IS DISTINCT FROM 'group' THEN
    RAISE EXCEPTION 'Only groups can have members added';
  END IF;

  IF friend_ids IS NULL OR cardinality(friend_ids) = 0 THEN
    RAISE EXCEPTION 'Choose at least one friend';
  END IF;

  FOREACH friend_uid IN ARRAY friend_ids LOOP
    IF friend_uid = me OR NOT public.are_accepted_friends(me, friend_uid) THEN
      RAISE EXCEPTION 'You can only add accepted friends to a group';
    END IF;
  END LOOP;

  SELECT count(*) INTO current_count
  FROM public.chat_conversation_members m
  WHERE m.conversation_id = target_conversation_id;

  SELECT count(*) INTO new_count
  FROM (SELECT DISTINCT unnest(friend_ids) AS uid) s
  WHERE NOT EXISTS (
    SELECT 1 FROM public.chat_conversation_members m
    WHERE m.conversation_id = target_conversation_id AND m.user_id = s.uid
  );

  IF current_count + new_count > 50 THEN
    RAISE EXCEPTION 'Groups can have at most 50 members';
  END IF;

  INSERT INTO public.chat_conversation_members (conversation_id, user_id)
  SELECT target_conversation_id, s.uid
  FROM (SELECT DISTINCT unnest(friend_ids) AS uid) s
  ON CONFLICT DO NOTHING;
END;
$$;

CREATE OR REPLACE FUNCTION public.leave_group_conversation(target_conversation_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  me uuid := auth.uid();
  conv_kind text;
  remaining integer;
BEGIN
  IF me IS NULL OR NOT public.is_active_member() THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;
  IF NOT public.is_conversation_member(target_conversation_id) THEN
    RAISE EXCEPTION 'Not a member of this conversation';
  END IF;

  SELECT c.kind INTO conv_kind FROM public.chat_conversations c WHERE c.id = target_conversation_id;
  IF conv_kind IS DISTINCT FROM 'group' THEN
    RAISE EXCEPTION 'Only groups can be left';
  END IF;

  DELETE FROM public.chat_conversation_members m
  WHERE m.conversation_id = target_conversation_id AND m.user_id = me;

  SELECT count(*) INTO remaining
  FROM public.chat_conversation_members m
  WHERE m.conversation_id = target_conversation_id;

  IF remaining = 0 THEN
    DELETE FROM public.chat_conversations c WHERE c.id = target_conversation_id;
  END IF;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.add_group_members(uuid, uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.add_group_members(uuid, uuid[]) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.leave_group_conversation(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.leave_group_conversation(uuid) TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'chat_conversation_members'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_conversation_members;
  END IF;
END
$$;
