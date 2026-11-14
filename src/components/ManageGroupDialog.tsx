import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { loadProfileConnections, type ConnectionMember } from '@/lib/connections';
import {
  addGroupMembers,
  leaveGroupConversation,
  MAX_GROUP_INVITES,
  type Conversation,
} from '@/lib/conversations';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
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

const MAX_GROUP_MEMBERS = MAX_GROUP_INVITES + 1;

type ManageGroupDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conversation: Conversation;
  meId: string;
  onChanged: () => void;
  onLeft: () => void;
};

function NameLabel({ member }: { member: ConnectionMember }) {
  return (
    <>
      <StyledName name={member.username} font={member.name_font} style={member.name_style} gradientFrom={member.name_gradient_from} gradientTo={member.name_gradient_to} />
      <VeteranMedal member={member} />
    </>
  );
}

export function ManageGroupDialog({ open, onOpenChange, conversation, meId, onChanged, onLeft }: ManageGroupDialogProps) {
  const { toast } = useToast();
  const [availableFriends, setAvailableFriends] = useState<ConnectionMember[] | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmingLeave, setConfirmingLeave] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const memberIds = new Set(conversation.members.map((member) => member.user_id));
  const spotsLeft = MAX_GROUP_MEMBERS - memberIds.size;

  useEffect(() => {
    if (!open) return;
    let mounted = true;
    setAvailableFriends(null);
    setSelectedIds([]);
    setConfirmingLeave(false);

    loadProfileConnections(meId)
      .then((connections) => {
        if (!mounted) return;
        setAvailableFriends(connections.friends.filter((friend) => !memberIds.has(friend.user_id)));
      })
      .catch(() => {
        if (!mounted) return;
        setAvailableFriends([]);
        toast({ title: 'Friends unavailable', description: 'Your friends could not be loaded.', variant: 'destructive' });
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

  async function addSelected() {
    setSubmitting(true);
    try {
      await addGroupMembers(conversation.id, selectedIds);
      setSelectedIds([]);
      setAvailableFriends((current) => (current ?? []).filter((friend) => !selectedIds.includes(friend.user_id)));
      onChanged();
    } catch {
      toast({ title: 'Members not added', description: 'Check that everyone you picked is still your friend and try again.', variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  }

  async function leave() {
    setSubmitting(true);
    try {
      await leaveGroupConversation(conversation.id);
      onOpenChange(false);
      onLeft();
    } catch {
      toast({ title: 'Could not leave group', description: 'Please try again.', variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  }

  const canAdd = selectedIds.length > 0 && selectedIds.length <= spotsLeft && !submitting;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md border-2 border-primary">
        <DialogHeader>
          <DialogTitle className="font-serif uppercase tracking-widest text-primary">{conversation.name}</DialogTitle>
          <DialogDescription>
            {conversation.members.length} of {MAX_GROUP_MEMBERS} members
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-widest text-primary">Members</h4>
          <ul className="max-h-40 space-y-2 overflow-y-auto pr-1">
            {conversation.members.map((member) => (
              <li key={member.user_id} className="flex items-center gap-3">
                <MemberAvatar url={member.avatar_url} label={member.username} />
                <span className="min-w-0 flex-1 truncate font-bold">
                  <NameLabel member={member} />
                  {member.user_id === meId && <span className="ml-2 text-xs text-muted-foreground">(you)</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-widest text-primary">Add friends</h4>
          {availableFriends === null ? (
            <p className="text-sm text-muted-foreground">Loading your friends...</p>
          ) : availableFriends.length === 0 ? (
            <p className="text-sm text-muted-foreground">All of your friends are already in this group.</p>
          ) : (
            <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
              {availableFriends.map((friend) => {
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
                      <NameLabel member={friend} />
                    </span>
                    {isSelected && <Check className="h-4 w-4 shrink-0 text-primary" />}
                  </button>
                );
              })}
            </div>
          )}
          {availableFriends && availableFriends.length > 0 && (
            <Button
              type="button"
              disabled={!canAdd}
              onClick={addSelected}
              className="w-full border-2 border-primary bg-primary font-bold uppercase tracking-wider text-secondary hover:bg-primary/90"
            >
              Add to group
            </Button>
          )}
        </div>

        <DialogFooter className="border-t border-border pt-4 sm:justify-between">
          {confirmingLeave ? (
            <>
              <Button type="button" variant="outline" disabled={submitting} onClick={() => setConfirmingLeave(false)} className="border-2 border-primary font-bold uppercase tracking-wider text-primary">
                Cancel
              </Button>
              <Button type="button" disabled={submitting} onClick={leave} className="border-2 border-primary bg-primary font-bold uppercase tracking-wider text-secondary hover:bg-primary/90">
                Confirm Leave
              </Button>
            </>
          ) : (
            <Button type="button" variant="outline" disabled={submitting} onClick={() => setConfirmingLeave(true)} className="border-2 border-border font-bold uppercase tracking-wider text-muted-foreground hover:bg-muted">
              Leave Group
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
