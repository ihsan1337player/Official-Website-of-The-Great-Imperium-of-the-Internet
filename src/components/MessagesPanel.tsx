import { useCallback, useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/lib/supabase';
import { loadConversations, type Conversation } from '@/lib/conversations';
import { ConversationList } from '@/components/ConversationList';
import { ConversationThread } from '@/components/ConversationThread';
import { StartConversationDialog } from '@/components/StartConversationDialog';

type MessagesPanelProps = {
  meId: string;
};

export function MessagesPanel({ meId }: MessagesPanelProps) {
  const { toast } = useToast();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setConversations(await loadConversations(meId));
    } catch {
      toast({ title: 'Messages unavailable', description: 'Your conversations could not be loaded.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [meId, toast]);

  useEffect(() => {
    void refresh();

    const channel = supabase
      .channel(`chat-memberships-${meId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_conversation_members' }, () => {
        void refresh();
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [meId, refresh]);

  const selected = conversations.find((conversation) => conversation.id === selectedId) ?? null;

  async function handleStarted(conversationId: string) {
    setSelectedId(conversationId);
    await refresh();
  }

  function handleLeft() {
    setSelectedId(null);
    void refresh();
  }

  return (
    <section className="flex h-[70vh] min-h-[32rem] flex-col overflow-hidden rounded-xl border-2 border-primary bg-white shadow-md md:flex-row">
      <ConversationList
        conversations={conversations}
        meId={meId}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onStart={() => setDialogOpen(true)}
      />

      {selected ? (
        <ConversationThread
          key={selected.id}
          conversation={selected}
          meId={meId}
          onChanged={() => void refresh()}
          onLeft={handleLeft}
        />
      ) : (
        <div className="flex flex-1 items-center justify-center p-6 text-center text-muted-foreground">
          {loading ? (
            <p className="text-sm font-semibold">Loading your conversations...</p>
          ) : (
            <div>
              <MessageCircle className="mx-auto mb-3 h-10 w-10 text-primary/20" />
              <p className="font-serif text-lg text-primary">Choose a conversation.</p>
              <p className="mt-1 text-sm">Direct messages and groups with your friends appear here.</p>
            </div>
          )}
        </div>
      )}

      <StartConversationDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        meId={meId}
        onStarted={handleStarted}
      />
    </section>
  );
}
