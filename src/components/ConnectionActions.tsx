import { useCallback, useEffect, useState } from 'react';
import { UserCheck, UserPlus, Users } from 'lucide-react';
import {
  acceptFriendRequest,
  followMember,
  loadRelationship,
  removeFriendship,
  sendFriendRequest,
  unfollowMember,
  type Relationship,
} from '@/lib/connections';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';

type ConnectionActionsProps = {
  meId: string;
  otherId: string;
};

export function ConnectionActions({ meId, otherId }: ConnectionActionsProps) {
  const { toast } = useToast();
  const [relationship, setRelationship] = useState<Relationship | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setRelationship(await loadRelationship(meId, otherId));
      setLoadFailed(false);
    } catch {
      setLoadFailed(true);
    }
  }, [meId, otherId]);

  useEffect(() => {
    setRelationship(null);
    void refresh();
  }, [refresh]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
      await refresh();
    } catch {
      toast({ title: 'Something went wrong', description: 'That action could not be completed. Please try again.', variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  }

  if (loadFailed) {
    return <p className="text-xs text-muted-foreground">Connections are unavailable right now.</p>;
  }
  if (!relationship) return null;

  const { following, followsMe, friendship } = relationship;
  const buttonBase = 'uppercase font-bold tracking-wider border-2';
  const isFriend = friendship?.status === 'accepted';

  return (
    <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
      {isFriend && (
        <span
          title="Only you can see this"
          className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-widest border border-primary bg-primary text-secondary"
        >
          Your Friend
        </span>
      )}
      {followsMe && (
        <span
          title="Only you can see this"
          className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-widest border border-secondary bg-secondary text-primary"
        >
          Follows You
        </span>
      )}
      <Button
        type="button"
        disabled={busy}
        onClick={() => run(() => (following ? unfollowMember(meId, otherId) : followMember(meId, otherId)))}
        className={`${buttonBase} ${following ? 'border-primary bg-white text-primary hover:bg-primary/5' : 'border-primary bg-primary text-secondary hover:bg-primary/90'}`}
      >
        {following ? <UserCheck className="mr-2 h-4 w-4" /> : <Users className="mr-2 h-4 w-4" />}
        {following ? 'Following' : 'Follow'}
      </Button>

      {!friendship && (
        <Button
          type="button"
          disabled={busy}
          variant="outline"
          onClick={() => run(() => sendFriendRequest(meId, otherId))}
          className={`${buttonBase} border-primary text-primary hover:bg-primary/5`}
        >
          <UserPlus className="mr-2 h-4 w-4" /> Add Friend
        </Button>
      )}

      {friendship?.status === 'pending' && friendship.requestedByMe && (
        <Button
          type="button"
          disabled={busy}
          variant="outline"
          onClick={() => run(() => removeFriendship(meId, otherId))}
          className={`${buttonBase} border-border text-muted-foreground hover:bg-muted`}
        >
          Request Sent (Cancel)
        </Button>
      )}

      {friendship?.status === 'pending' && !friendship.requestedByMe && (
        <>
          <Button
            type="button"
            disabled={busy}
            onClick={() => run(() => acceptFriendRequest(meId, otherId))}
            className={`${buttonBase} border-primary bg-primary text-secondary hover:bg-primary/90`}
          >
            Accept Request
          </Button>
          <Button
            type="button"
            disabled={busy}
            variant="outline"
            onClick={() => run(() => removeFriendship(meId, otherId))}
            className={`${buttonBase} border-border text-muted-foreground hover:bg-muted`}
          >
            Decline
          </Button>
        </>
      )}

      {friendship?.status === 'accepted' && (
        <Button
          type="button"
          disabled={busy}
          variant="outline"
          onClick={() => run(() => removeFriendship(meId, otherId))}
          className={`${buttonBase} border-primary text-primary hover:bg-primary/5`}
        >
          Friends (Remove)
        </Button>
      )}
    </div>
  );
}
