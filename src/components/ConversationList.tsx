import { MessageCircle, Plus, Users } from 'lucide-react';
import { StyledName } from '@/components/StyledName';
import { VeteranMedal } from '@/components/VeteranMedal';
import { getDirectPartner, type Conversation } from '@/lib/conversations';

type ConversationListProps = {
  conversations: Conversation[];
  meId: string;
  selectedId: string | null;
  onSelect: (conversationId: string) => void;
  onStart: () => void;
};

export function ConversationList({ conversations, meId, selectedId, onSelect, onStart }: ConversationListProps) {
  return (
    <aside className="flex shrink-0 flex-col bg-primary text-primary-foreground md:w-64">
      <div className="flex items-center justify-between gap-2 border-b-4 border-secondary px-4 py-4">
        <div>
          <h2 className="font-serif text-lg font-bold tracking-wider">Messages</h2>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary-foreground/70">Friends and groups</p>
        </div>
        <button
          type="button"
          onClick={onStart}
          title="Start a conversation"
          className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-secondary text-primary transition-colors hover:bg-white"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      <div role="tablist" aria-label="Conversations" className="flex gap-1 overflow-x-auto p-2 md:flex-col md:overflow-y-auto md:overflow-x-visible">
        {conversations.length === 0 ? (
          <p className="px-3 py-2 text-xs text-primary-foreground/70">No conversations yet. Use the plus button to message a friend or start a group.</p>
        ) : (
          conversations.map((conversation) => {
            const isActive = conversation.id === selectedId;
            const partner = conversation.kind === 'direct' ? getDirectPartner(conversation, meId) : undefined;
            return (
              <button
                key={conversation.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelect(conversation.id)}
                className={`flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-left text-sm font-bold tracking-wider transition-colors ${
                  isActive ? 'bg-white text-primary' : 'text-primary-foreground/80 hover:bg-white/10 hover:text-secondary'
                }`}
              >
                {conversation.kind === 'group' ? (
                  <Users className="h-4 w-4 shrink-0" />
                ) : (
                  <MessageCircle className="h-4 w-4 shrink-0" />
                )}
                <span className="truncate">
                  {conversation.kind === 'group' ? (
                    conversation.name
                  ) : partner ? (
                    <>
                      <StyledName name={partner.username} font={partner.name_font} style={partner.name_style} gradientFrom={partner.name_gradient_from} gradientTo={partner.name_gradient_to} />
                      <VeteranMedal member={partner} />
                    </>
                  ) : (
                    'Direct message'
                  )}
                </span>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
