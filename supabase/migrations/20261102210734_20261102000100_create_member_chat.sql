/*
# Create basic member chat

1. New Tables
- `chat_messages`
- `id` (uuid, primary key): unique message identifier.
- `author_id` (uuid, required, defaults to the signed-in member): the member who sent the message.
- `content` (text, required): message text, limited to 2,000 characters.
- `created_at` (timestamptz, required): server-generated send time.

2. Security
- Enable row-level security on `chat_messages`.
- Allow only authenticated, non-banned members to read messages.
- Allow only authenticated, non-banned members to create messages.
- The author is assigned from the authenticated session by the database and cannot be supplied by the browser.
- Grant only SELECT and content-only INSERT access to authenticated users; anonymous users receive no access.

3. Realtime
- Add `chat_messages` to the Supabase realtime publication so new messages appear without refreshing.

4. Important Notes
- This is intentionally one shared chat feed with no channels, threads, reactions, or direct messages yet.
- Messages are retained in the database and loaded newest-first in the application, then displayed oldest-first for readable conversation flow.
*/

CREATE TABLE IF NOT EXISTS public.chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.members(user_id) ON DELETE CASCADE,
  content text NOT NULL CHECK (char_length(btrim(content)) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS chat_messages_created_at_idx
  ON public.chat_messages (created_at DESC);

REVOKE ALL ON TABLE public.chat_messages FROM anon;
REVOKE ALL ON TABLE public.chat_messages FROM authenticated;
GRANT SELECT ON TABLE public.chat_messages TO authenticated;
GRANT INSERT (content) ON TABLE public.chat_messages TO authenticated;

DROP POLICY IF EXISTS "chat_select_member_messages" ON public.chat_messages;
CREATE POLICY "chat_select_member_messages"
  ON public.chat_messages
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.members
      WHERE members.user_id = auth.uid()
        AND members.is_banned = false
    )
  );

DROP POLICY IF EXISTS "chat_insert_member_messages" ON public.chat_messages;
CREATE POLICY "chat_insert_member_messages"
  ON public.chat_messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    author_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.members
      WHERE members.user_id = auth.uid()
        AND members.is_banned = false
    )
  );

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'chat_messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;
  END IF;
END $$;