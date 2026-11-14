import { useCallback, useEffect, useState } from 'react';
import { Link } from 'wouter';
import {
  acceptFriendRequest,
  loadProfileConnections,
  removeFriendship,
  type ConnectionMember,
  type ProfileConnections,
} from '@/lib/connections';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { MemberAvatar } from '@/components/MemberAvatar';
import { StyledName } from '@/components/StyledName';
import { VeteranMedal } from '@/components/VeteranMedal';

type ConnectionListsProps = {
  userId: string;
  isOwnProfile: boolean;
};

function MemberRow({ member }: { member: ConnectionMember }) {
  return (
    <Link href={`/u/${member.username}`} className="flex items-center gap-3 rounded-md px-2 py-2 transition-colors hover:bg-primary/5">
      <MemberAvatar url={member.avatar_url} label={member.username} />
      <StyledName
        name={member.username}
        font={member.name_font}
        style={member.name_style}
        gradientFrom={member.name_gradient_from}
        gradientTo={member.name_gradient_to}
        className="truncate font-bold text-primary"
      />
      <VeteranMedal member={member} />
    </Link>
  );
}

function ConnectionColumn({ title, members }: { title: string; members: ConnectionMember[] }) {
  return (
    <div>
      <h4 className="mb-3 flex items-center justify-between border-b-2 border-primary/10 pb-2 text-xs font-bold uppercase tracking-widest text-primary">
        {title}
        <span className="font-mono text-muted-foreground">{members.length}</span>
      </h4>
      {members.length === 0 ? (
        <p className="px-2 text-sm italic text-muted-foreground">None yet.</p>
      ) : (
        <div className="space-y-1">
          {members.map((member) => (
            <MemberRow key={member.user_id} member={member} />
          ))}
        </div>
      )}
    </div>
  );
}

export function ConnectionLists({ userId, isOwnProfile }: ConnectionListsProps) {
  const { toast } = useToast();
  const [connections, setConnections] = useState<ProfileConnections | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setConnections(await loadProfileConnections(userId));
      setLoadFailed(false);
    } catch {
      setLoadFailed(true);
    }
  }, [userId]);

  useEffect(() => {
    setConnections(null);
    void refresh();
  }, [refresh]);

  async function respondToRequest(requesterId: string, accept: boolean) {
    setBusyId(requesterId);
    try {
      if (accept) {
        await acceptFriendRequest(userId, requesterId);
      } else {
        await removeFriendship(userId, requesterId);
      }
      await refresh();
    } catch {
      toast({ title: 'Something went wrong', description: 'That request could not be updated. Please try again.', variant: 'destructive' });
    } finally {
      setBusyId(null);
    }
  }

  if (loadFailed) {
    return (
      <section className="mt-6 border-2 border-primary bg-white p-6 shadow-md">
        <p className="text-sm text-muted-foreground">Connections could not be loaded right now.</p>
      </section>
    );
  }

  if (!connections) {
    return (
      <section className="mt-6 flex justify-center border-2 border-primary bg-white p-8 shadow-md">
        <div className="h-6 w-6 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </section>
    );
  }

  return (
    <section className="mt-6 space-y-6 border-2 border-primary bg-white p-6 shadow-md md:p-8">
      <h3 className="text-xs font-bold uppercase tracking-widest text-primary">Connections</h3>

      {isOwnProfile && connections.incomingRequests.length > 0 && (
        <div className="space-y-2 border-2 border-secondary bg-secondary/10 p-4">
          <p className="text-xs font-bold uppercase tracking-widest text-primary">Friend Requests</p>
          {connections.incomingRequests.map((member) => (
            <div key={member.user_id} className="flex flex-wrap items-center justify-between gap-3">
              <MemberRow member={member} />
              <div className="flex gap-2">
                <Button
                  type="button"
                  disabled={busyId === member.user_id}
                  onClick={() => respondToRequest(member.user_id, true)}
                  className="border-2 border-primary bg-primary font-bold uppercase tracking-wider text-secondary hover:bg-primary/90"
                >
                  Accept
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busyId === member.user_id}
                  onClick={() => respondToRequest(member.user_id, false)}
                  className="border-2 border-border font-bold uppercase tracking-wider text-muted-foreground"
                >
                  Decline
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-3">
        <ConnectionColumn title="Friends" members={connections.friends} />
        <ConnectionColumn title="Following" members={connections.following} />
        <ConnectionColumn title="Followers" members={connections.followers} />
      </div>
    </section>
  );
}
