import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Send, Settings, Users, MessageCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/hooks/use-toast';
import { StyledName } from '@/components/StyledName';
import { VeteranMedal } from '@/components/VeteranMedal';
import { MemberAvatar } from '@/components/MemberAvatar';
import { ManageGroupDialog } from '@/components/ManageGroupDialog';
import { getDirectPartner, loadDirectMessages, sendDirectMessage, type Conversation, type DirectMessage } from '@/lib/conversations';

type ConversationThreadProps = {
  conversation: Conversation;
  meId: string;
  onChanged: () => void;
  onLeft: () => void;
};

function formatMessageTime(value: string) {
  return new Date(value).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function ConversationThread({ conversation, meId, onChanged, onLeft }: ConversationThreadProps) {
  const { toast } = useToast();
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);

  const memberById = useMemo(
    () => new Map(conversation.members.map((member) => [member.user_id, member])),
    [conversation.members],
  );
  const partner = conversation.kind === 'direct' ? getDirectPartner(conversation, meId) : undefined;
  const title = conversation.kind === 'group' ? conversation.name ?? 'Group' : partner?.username ?? 'Direct message';

  useEffect(() => {
    let mounted = true;
    setMessages([]);
    setLoading(true);

    loadDirectMessages(conversation.id)
      .then((data) => {
        if (mounted) setMessages(data);
      })
      .catch(() => {
        if (mounted) toast({ title: 'Messages unavailable', description: 'This conversation could not be loaded.', variant: 'destructive' });
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    const channel = supabase
      .channel(`direct-messages-${conversation.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'direct_messages',
          filter: `conversation_id=eq.${conversation.id}`,
        },
        (payload) => {
          const incoming = payload.new as DirectMessage;
          setMessages((current) => {
            if (current.some((message) => message.id === incoming.id)) return current;
            return [...current, incoming];
          });
        },
      )
      .subscribe();

    return () => {
      mounted = false;
      void supabase.removeChannel(channel);
    };
  }, [conversation.id, toast]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || sending) return;

    setSending(true);
    try {
      await sendDirectMessage(conversation.id, content);
      setDraft('');
    } catch {
      toast({ title: 'Message not sent', description: 'Please try again.', variant: 'destructive' });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <header className="flex items-center gap-3 border-b-2 border-primary/10 bg-white px-5 py-4">
        {conversation.kind === 'group' ? (
          <Users className="h-5 w-5 text-primary" />
        ) : (
          <MemberAvatar url={partner?.avatar_url} label={partner?.username} />
        )}
        <div className="min-w-0">
          <h3 className="truncate font-serif text-lg font-bold tracking-wider text-primary">
            {conversation.kind === 'direct' && partner ? (
              <>
                <StyledName name={partner.username} font={partner.name_font} style={partner.name_style} gradientFrom={partner.name_gradient_from} gradientTo={partner.name_gradient_to} />
                <VeteranMedal member={partner} />
              </>
            ) : (
              title
            )}
          </h3>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
            {conversation.kind === 'group' ? `Group - ${conversation.members.length} members` : 'Direct message'}
          </p>
        </div>
        {conversation.kind === 'group' && (
          <button
            type="button"
            onClick={() => setManageOpen(true)}
            className="ml-auto inline-flex items-center gap-2 rounded-md border-2 border-primary px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-primary transition-colors hover:bg-primary/5"
          >
            <Settings className="h-3.5 w-3.5" /> Manage
          </button>
        )}
      </header>

      <div className="flex-1 overflow-y-auto bg-gradient-to-b from-[#fbfaf6] to-white p-4 md:p-6">
        {loading ? (
          <div className="flex h-full items-center justify-center text-sm font-semibold text-muted-foreground">Loading conversation...</div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center text-muted-foreground">
            <MessageCircle className="mb-3 h-10 w-10 text-primary/20" />
            <p className="font-serif text-lg text-primary">No messages yet.</p>
            <p className="mt-1 text-sm">Say something to start the conversation.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((message) => {
              const author = memberById.get(message.author_id);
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
          placeholder={`Message ${title}`}
          disabled={sending}
          className="min-w-0 flex-1 rounded-lg border-2 border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary disabled:cursor-not-allowed disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={sending || !draft.trim()}
          className="inline-flex items-center gap-2 rounded-lg border-2 border-primary bg-primary px-4 py-3 text-sm font-bold uppercase tracking-wider text-secondary transition-all hover:bg-secondary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>

      {conversation.kind === 'group' && (
        <ManageGroupDialog
          open={manageOpen}
          onOpenChange={setManageOpen}
          conversation={conversation}
          meId={meId}
          onChanged={onChanged}
          onLeft={onLeft}
        />
      )}
    </div>
  );
}
