/*
# Add High Command chat channels

1. Modified Tables
- `chat_channels` gains a `high_command_only` flag. When true, the channel is visible and writable only to high command.

2. New Channels
- "High Command Meeting" (restricted)
- "High Command Chat" (restricted)

3. Security
- High command means members whose head admin flag is set, or whose rank is Imperator.
- Banned members are excluded from every channel, as before.
- Channel listing: restricted channels are returned only to high command.
- Message reading: messages in restricted channels are returned only to high command.
- Message sending: messages can be posted to restricted channels only by high command, and the author is still forced to the signed-in member.

4. Important Notes
- Re-running this migration is safe: channels are not duplicated and existing channels keep their settings.
*/

ALTER TABLE public.chat_channels
  ADD COLUMN IF NOT EXISTS high_command_only boolean NOT NULL DEFAULT false;

INSERT INTO public.chat_channels (slug, name, display_order, high_command_only)
VALUES
  ('high-command-meeting', 'High Command Meeting', 3, true),
  ('high-command-chat', 'High Command Chat', 4, true)
ON CONFLICT (slug) DO NOTHING;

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
        AND (
          chat_channels.high_command_only = false
          OR members.is_head_admin = true
          OR members.rank = 'Imperator'
        )
    )
  );

DROP POLICY IF EXISTS "chat_select_member_messages" ON public.chat_messages;
CREATE POLICY "chat_select_member_messages"
  ON public.chat_messages
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.members
      JOIN public.chat_channels ON chat_channels.id = chat_messages.channel_id
      WHERE members.user_id = auth.uid()
        AND members.is_banned = false
        AND (
          chat_channels.high_command_only = false
          OR members.is_head_admin = true
          OR members.rank = 'Imperator'
        )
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
      JOIN public.chat_channels ON chat_channels.id = chat_messages.channel_id
      WHERE members.user_id = auth.uid()
        AND members.is_banned = false
        AND (
          chat_channels.high_command_only = false
          OR members.is_head_admin = true
          OR members.rank = 'Imperator'
        )
    )
  );
