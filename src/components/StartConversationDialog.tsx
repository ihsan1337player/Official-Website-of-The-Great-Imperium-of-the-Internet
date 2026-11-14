import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { loadProfileConnections, type ConnectionMember } from '@/lib/connections';
import {
  createGroupConversation,
  GROUP_NAME_MAX_LENGTH,
  MAX_GROUP_INVITES,
  MIN_GROUP_INVITES,
  openDirectConversation,
} from '@/lib/conversations';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { MemberAvatar } from '@/components/MemberAvatar';
import { StyledName } from '@/components/StyledName';
import { VeteranMedal } from '@/components/VeteranMedal';

type StartConversationDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  meId: string;
  onStarted: (conversationId: string) => void;
};

export function StartConversationDialog({ open, onOpenChange, meId, onStarted }: StartConversationDialogProps) {
  const { toast } = useToast();
  const [friends, setFriends] = useState<ConnectionMember[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [groupName, setGroupName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    let mounted = true;
    setFriends(null);
    setLoadFailed(false);
    setSelectedIds([]);
    setGroupName('');

    loadProfileConnections(meId)
      .then((connections) => {
        if (mounted) setFriends(connections.friends);
      })
      .catch(() => {
        if (mounted) setLoadFailed(true);
      });

    return () => {
      mounted = false;
    };
  }, [open, meId]);

  function toggleFriend(friendId: string) {
    setSelectedIds((current) =>
      current.includes(friendId) ? current.filter((id) => id !== friendId) : [...current, friendId],
    );
  }

  const trimmedName = groupName.trim();
  const canMessage = selectedIds.length === 1 && !submitting;
  const canCreateGroup =
    trimmedName.length >= 1 &&
    trimmedName.length <= GROUP_NAME_MAX_LENGTH &&
    selectedIds.length >= MIN_GROUP_INVITES &&
    selectedIds.length <= MAX_GROUP_INVITES &&
    !submitting;

  async function startDirectMessage() {
    setSubmitting(true);
    try {
      const conversationId = await openDirectConversation(selectedIds[0]);
      onStarted(conversationId);
      onOpenChange(false);
    } catch {
      toast({ title: 'Conversation not started', description: 'Check that you are still friends and try again.', variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  }

  async function startGroup() {
    setSubmitting(true);
    try {
      const conversationId = await createGroupConversation(trimmedName, selectedIds);
      onStarted(conversationId);
      onOpenChange(false);
    } catch {
      toast({ title: 'Group not created', description: 'Check that everyone you picked is still your friend and try again.', variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md border-2 border-primary">
        <DialogHeader>
          <DialogTitle className="font-serif uppercase tracking-widest text-primary">Start a Conversation</DialogTitle>
          <DialogDescription>
            Pick one friend to send a direct message, or two or more friends to start a group.
          </DialogDescription>
        </DialogHeader>

        {loadFailed ? (
          <p className="text-sm text-muted-foreground">Your friends could not be loaded right now.</p>
        ) : friends === null ? (
          <p className="text-sm text-muted-foreground">Loading your friends...</p>
        ) : friends.length === 0 ? (
          <p className="text-sm text-muted-foreground">You have no friends yet. Add friends from their profile pages to chat with them here.</p>
        ) : (
          <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
            {friends.map((friend) => {
              const isSelected = selectedIds.includes(friend.user_id);
              return (
                <button
                  key={friend.user_id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggleFriend(friend.user_id)}
                  className={`flex w-full items-center gap-3 rounded-md border-2 px-3 py-2 text-left transition-colors ${
                    isSelected ? 'border-primary bg-primary/5' : 'border-border bg-white hover:border-primary/40'
                  }`}
                >
                  <MemberAvatar url={friend.avatar_url} label={friend.username} />
                  <span className="min-w-0 flex-1 truncate font-bold">
                    <StyledName name={friend.username} font={friend.name_font} style={friend.name_style} gradientFrom={friend.name_gradient_from} gradientTo={friend.name_gradient_to} />
                    <VeteranMedal member={friend} />
                  </span>
                  {isSelected && <Check className="h-4 w-4 shrink-0 text-primary" />}
                </button>
              );
            })}
          </div>
        )}

        {friends && friends.length > 0 && (
          <div className="space-y-2">
            <label htmlFor="group-name" className="text-xs font-bold uppercase tracking-widest text-primary">
              Group name (for groups only)
            </label>
            <Input
              id="group-name"
              value={groupName}
              maxLength={GROUP_NAME_MAX_LENGTH}
              onChange={(event) => setGroupName(event.target.value)}
              placeholder="Name your group"
            />
          </div>
        )}

        <DialogFooter className="gap-2 sm:justify-between">
          <Button
            type="button"
            variant="outline"
            disabled={!canMessage}
            onClick={startDirectMessage}
            className="border-2 border-primary font-bold uppercase tracking-wider text-primary hover:bg-primary/5"
          >
            Message
          </Button>
          <Button
            type="button"
            disabled={!canCreateGroup}
            onClick={startGroup}
            className="border-2 border-primary bg-primary font-bold uppercase tracking-wider text-secondary hover:bg-primary/90"
          >
            Create Group
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
