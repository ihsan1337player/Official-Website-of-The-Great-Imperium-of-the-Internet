import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Hash, Lock, Send, Wifi, MessageCircle } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { supabase, type Member } from '@/lib/supabase';
import { useToast } from '@/hooks/use-toast';
import { StyledName } from '@/components/StyledName';
import { MemberAvatar } from '@/components/MemberAvatar';
import { VeteranMedal } from '@/components/VeteranMedal';

type ChatChannel = {
  id: string;
  slug: string;
  name: string;
  display_order: number;
  high_command_only: boolean;
};

type ChatMessage = {
  id: string;
  author_id: string;
  content: string;
  created_at: string;
};

type MemberName = Pick<
  Member,
  | 'user_id'
  | 'username'
  | 'avatar_url'
  | 'name_font'
  | 'name_style'
  | 'name_gradient_from'
  | 'name_gradient_to'
  | 'joined_at'
  | 'rank'
  | 'is_head_admin'
>;

const MESSAGE_LIMIT = 100;

function formatMessageTime(value: string) {
  return new Date(value).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function MemberChat() {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [channels, setChannels] = useState<ChatChannel[]>([]);
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [members, setMembers] = useState<MemberName[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const activeChannel = channels.find((channel) => channel.id === selectedChannelId) ?? channels[0] ?? null;
  const activeChannelId = activeChannel?.id ?? null;

  const memberById = useMemo(
    () => new Map(members.map((member) => [member.user_id, member])),
    [members],
  );

  useEffect(() => {
    if (!user) return;

    let mounted = true;

    async function loadChannelsAndMembers() {
      const [{ data: channelData, error: channelError }, { data: memberData, error: memberError }] = await Promise.all([
        supabase
          .from('chat_channels')
          .select('id, slug, name, display_order, high_command_only')
          .order('display_order', { ascending: true }),
        supabase
          .from('members')
          .select('user_id, username, avatar_url, name_font, name_style, name_gradient_from, name_gradient_to, joined_at, rank, is_head_admin'),
      ]);

      if (!mounted) return;

      if (channelError || memberError) {
        toast({ title: 'Chat unavailable', description: 'The member chat could not be loaded.', variant: 'destructive' });
      } else {
        setChannels((channelData as ChatChannel[]) ?? []);
        setMembers((memberData as MemberName[]) ?? []);
      }
      setLoading(false);
    }

    void loadChannelsAndMembers();

    return () => {
      mounted = false;
    };
  }, [toast, user]);

  useEffect(() => {
    if (!user || !activeChannelId) return;

    let mounted = true;
    setMessages([]);
    setLoading(true);

    async function loadMessages() {
      const { data, error } = await supabase
        .from('chat_messages')
        .select('id, author_id, content, created_at')
        .eq('channel_id', activeChannelId)
        .order('created_at', { ascending: false })
        .limit(MESSAGE_LIMIT);

      if (!mounted) return;

      if (error) {
        toast({ title: 'Chat unavailable', description: 'Messages could not be loaded.', variant: 'destructive' });
      } else {
        setMessages(((data as ChatMessage[]) ?? []).reverse());
      }
      setLoading(false);
    }

    void loadMessages();

    const channel = supabase
      .channel(`member-chat-${activeChannelId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `channel_id=eq.${activeChannelId}`,
        },
        (payload) => {
          const incoming = payload.new as ChatMessage;
          setMessages((current) => {
            if (current.some((message) => message.id === incoming.id)) return current;
            return [...current, incoming].slice(-MESSAGE_LIMIT);
          });
        },
      )
      .subscribe();

    return () => {
      mounted = false;
      void supabase.removeChannel(channel);
    };
  }, [toast, user, activeChannelId]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || sending || !profile || !activeChannelId) return;

    setSending(true);
    const { error } = await supabase
      .from('chat_messages')
      .insert({ content, channel_id: activeChannelId });
    setSending(false);

    if (error) {
      toast({ title: 'Message not sent', description: 'Please try again.', variant: 'destructive' });
      return;
    }

    setDraft('');
  }

  return (
    <section className="flex h-[70vh] min-h-[32rem] flex-col overflow-hidden rounded-xl border-2 border-primary bg-white shadow-md md:flex-row">
      <aside className="flex shrink-0 flex-col bg-primary text-primary-foreground md:w-60">
        <div className="flex items-center justify-between border-b-4 border-secondary px-4 py-4">
          <div>
            <h2 className="font-serif text-lg font-bold tracking-wider">Imperial Chat</h2>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary-foreground/70">Member channels</p>
          </div>
          <span className="hidden items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-secondary md:flex">
            <Wifi className="h-3.5 w-3.5" /> Live
          </span>
        </div>

        <div role="tablist" aria-label="Chat channels" className="flex gap-1 overflow-x-auto p-2 md:flex-col md:overflow-y-auto md:overflow-x-visible">
          {channels.map((channel) => {
            const isActive = channel.id === activeChannelId;
            return (
              <button
                key={channel.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedChannelId(channel.id)}
                className={`flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-left text-sm font-bold uppercase tracking-wider transition-colors ${
                  isActive
                    ? 'bg-white text-primary'
                    : 'text-primary-foreground/80 hover:bg-white/10 hover:text-secondary'
                }`}
              >
                <Hash className="h-4 w-4 shrink-0" />
                <span className="truncate">{channel.name}</span>
                {channel.high_command_only && <Lock className="ml-auto h-3.5 w-3.5 shrink-0 opacity-70" />}
              </button>
            );
          })}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2 border-b-2 border-primary/10 bg-white px-5 py-4">
          <Hash className="h-5 w-5 text-primary" />
          <h3 className="font-serif text-lg font-bold tracking-wider text-primary">{activeChannel?.name ?? 'Chat'}</h3>
        </header>

        <div className="flex-1 overflow-y-auto bg-gradient-to-b from-[#fbfaf6] to-white p-4 md:p-6">
          {loading ? (
            <div className="flex h-full items-center justify-center text-sm font-semibold text-muted-foreground">Loading conversation...</div>
          ) : !activeChannel ? (
            <div className="flex h-full items-center justify-center text-center text-sm text-muted-foreground">No channels are available yet.</div>
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center text-muted-foreground">
              <MessageCircle className="mb-3 h-10 w-10 text-primary/20" />
              <p className="font-serif text-lg text-primary">#{activeChannel.name} is quiet.</p>
              <p className="mt-1 text-sm">Start the first conversation in this channel.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((message) => {
                const isOwnMessage = message.author_id === user?.id;
                const author = memberById.get(message.author_id) ?? (isOwnMessage ? profile : undefined);
                return (
                  <div key={message.id} className="flex gap-3 rounded-md px-2 py-1 transition-colors hover:bg-primary/5">
                    <MemberAvatar url={author?.avatar_url} label={author?.username} />
                    <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="text-sm font-bold text-primary">
                        {author ? (
                          <>
                            <StyledName name={author.username} font={author.name_font} style={author.name_style} gradientFrom={author.name_gradient_from} gradientTo={author.name_gradient_to} />
                            <VeteranMedal member={author} />
                          </>
                        ) : (
                          'Member'
                        )}
                      </span>
                      <span className="text-[10px] text-muted-foreground">{formatMessageTime(message.created_at)}</span>
                    </div>
                    <p className="mt-0.5 whitespace-pre-wrap break-words text-sm leading-6 text-foreground">{message.content}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="flex gap-3 border-t border-border bg-white p-4">
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={2000}
            placeholder={activeChannel ? `Message #${activeChannel.name}` : 'Select a channel'}
            disabled={sending || !profile || !activeChannel}
            className="min-w-0 flex-1 rounded-lg border-2 border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary disabled:cursor-not-allowed disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim() || !profile || !activeChannel}
            className="inline-flex items-center gap-2 rounded-lg border-2 border-primary bg-primary px-4 py-3 text-sm font-bold uppercase tracking-wider text-secondary transition-all hover:bg-secondary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </section>
  );
}
