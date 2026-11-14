/*
# Add chat channels

1. New Tables
- `chat_channels`
- `id` (uuid, primary key)
- `slug` (text, unique): stable identifier such as "chat" or "serious".
- `name` (text): the label members see.
- `display_order` (integer): controls the order of channel tabs.
- `created_at` (timestamptz)

2. Modified Tables
- `chat_messages` gains a `channel_id` column that points to the channel a message belongs to.
- Existing messages are moved into the "chat" channel so no history is lost.
- The column is required for new messages.

3. Security
- Row-level security is enabled on `chat_channels`.
- Only authenticated, non-banned members can read channels.
- Members may choose a channel when sending a message, but still cannot set the author.

4. Important Notes
- Two channels are created: "chat" and "Serious".
- Re-running this migration is safe: existing channels are not duplicated and existing messages keep their channel.
*/

CREATE TABLE IF NOT EXISTS public.chat_channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.chat_channels ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.chat_channels FROM anon;
REVOKE ALL ON TABLE public.chat_channels FROM authenticated;
GRANT SELECT ON TABLE public.chat_channels TO authenticated;

DROP POLICY IF EXISTS "channels_select_member" ON public.chat_channels;
CREATE POLICY "channels_select_member"
  ON public.chat_channels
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

INSERT INTO public.chat_channels (slug, name, display_order)
VALUES ('chat', 'chat', 1), ('serious', 'Serious', 2)
ON CONFLICT (slug) DO NOTHING;

ALTER TABLE public.chat_messages
  ADD COLUMN IF NOT EXISTS channel_id uuid REFERENCES public.chat_channels(id);

UPDATE public.chat_messages
SET channel_id = (SELECT id FROM public.chat_channels WHERE slug = 'chat')
WHERE channel_id IS NULL;

ALTER TABLE public.chat_messages ALTER COLUMN channel_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS chat_messages_channel_created_idx
  ON public.chat_messages (channel_id, created_at DESC);

GRANT INSERT (content, channel_id) ON TABLE public.chat_messages TO authenticated;
