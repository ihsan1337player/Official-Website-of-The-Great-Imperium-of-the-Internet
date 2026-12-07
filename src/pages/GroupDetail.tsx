import { useEffect, useMemo, useState } from 'react';
import { Link, useRoute } from 'wouter';
import { Users, Shield, MessageCircle, Megaphone, CalendarDays, Crown, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/lib/supabase';
import {
  createRank,
  deleteGroupAnnouncement,
  deleteRank,
  joinGroup,
  leaveGroup,
  loadGroup,
  deleteGroupEvent,
  loadGroupAnnouncements,
  loadGroupEvents,
  loadGroupMembers,
  loadGroupMessages,
  loadGroupRanks,
  loadMembersById,
  permissionsFor,
  postGroupAnnouncement,
  postGroupEvent,
  removeMember,
  sendGroupMessage,
  setMemberRank,
  type Group,
  type GroupAnnouncement,
  type GroupEvent,
  type GroupMember,
  type GroupMessage,
  type GroupPermissions,
  type GroupRank,
} from '@/lib/groups';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

function GroupIcon({ group, size = 64 }: { group: Group; size?: number }) {
  return (
    <div
      className="shrink-0 overflow-hidden rounded-lg border-2 border-secondary bg-primary/10"
      style={{ height: size, width: size }}
    >
      {group.icon_url ? (
        <img src={group.icon_url} alt="" className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <Users className="text-primary/50" style={{ height: size / 2.5, width: size / 2.5 }} />
        </div>
      )}
    </div>
  );
}

export default function GroupDetail() {
  const [match, params] = useRoute('/groups/:id');
  const groupId = match ? params?.id : undefined;
  const { user, profile } = useAuth();
  const { toast } = useToast();

  const [group, setGroup] = useState<Group | null>(null);
  const [ranks, setRanks] = useState<GroupRank[]>([]);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [announcements, setAnnouncements] = useState<GroupAnnouncement[]>([]);
  const [events, setEvents] = useState<GroupEvent[]>([]);
  const [messages, setMessages] = useState<GroupMessage[]>([]);
  const [memberNames, setMemberNames] = useState<Map<string, { username: string; avatar_url: string | null }>>(new Map());
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  const [tab, setTab] = useState<'about' | 'announcements' | 'events' | 'chat'>('about');

  const [announcementTitle, setAnnouncementTitle] = useState('');
  const [announcementBody, setAnnouncementBody] = useState('');
  const [posting, setPosting] = useState(false);

  const [eventTitle, setEventTitle] = useState('');
  const [eventBody, setEventBody] = useState('');
  const [eventAt, setEventAt] = useState('');
  const [postingEvent, setPostingEvent] = useState(false);

  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const [rankDialogOpen, setRankDialogOpen] = useState(false);
  const [newRankName, setNewRankName] = useState('');
  const [newRankPerms, setNewRankPerms] = useState({ can_chat: true, can_post_announcements: false, can_post_events: false, can_manage_members: false, can_manage_ranks: false });
  const [rankBusy, setRankBusy] = useState(false);

  const myMembership = useMemo(
    () => (user ? members.find((member) => member.user_id === user.id) : undefined),
    [members, user],
  );
  const perms: GroupPermissions | null = group && user ? permissionsFor(group.id, user.id, group.owner_id, myMembership, ranks) : null;

  async function refresh() {
    if (!groupId) return;
    try {
      const [groupData, rankData, memberData] = await Promise.all([
        loadGroup(groupId),
        loadGroupRanks(groupId),
        loadGroupMembers(groupId),
      ]);
      if (!groupData) {
        setLoadFailed(true);
        setLoading(false);
        return;
      }
      setGroup(groupData);
      setRanks(rankData);
      setMembers(memberData);
      setAnnouncements(await loadGroupAnnouncements(groupId));
      setEvents(await loadGroupEvents(groupId));
      setMessages(await loadGroupMessages(groupId));
      const names = await loadMembersById([...new Set(memberData.map((m) => m.user_id))]);
      setMemberNames(names);
      setLoadFailed(false);
    } catch {
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setLoading(true);
    setTab('about');
    void refresh();
  }, [groupId]);

  useEffect(() => {
    if (!groupId || !user) return;
    const channel = supabase
      .channel(`group-messages-${groupId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'group_messages', filter: `group_id=eq.${groupId}` },
        (payload) => {
          const incoming = payload.new as GroupMessage;
          setMessages((current) => (current.some((message) => message.id === incoming.id) ? current : [...current, incoming]));
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [groupId, user]);

  async function handleJoin() {
    if (!groupId || !group) return;
    try {
      await joinGroup(groupId, null);
      toast({ title: 'Welcome', description: `You have joined ${group.name}.` });
      await refresh();
    } catch {
      toast({ title: 'Could not join', description: 'Please try again.', variant: 'destructive' });
    }
  }

  async function handleLeave() {
    if (!groupId) return;
    try {
      await leaveGroup(groupId);
      toast({ title: 'Departed', description: 'You have left the group.' });
      await refresh();
    } catch {
      toast({ title: 'Could not leave', description: 'Please try again.', variant: 'destructive' });
    }
  }

  async function handlePostAnnouncement() {
    if (!groupId || !profile) return;
    setPosting(true);
    try {
      await postGroupAnnouncement(groupId, profile.username, announcementTitle.trim(), announcementBody.trim());
      setAnnouncementTitle('');
      setAnnouncementBody('');
      setAnnouncements(await loadGroupAnnouncements(groupId));
      toast({ title: 'Decree Published', description: 'The group announcement has been posted.' });
    } catch {
      toast({ title: 'Not posted', description: 'You may not have permission to post announcements here.', variant: 'destructive' });
    } finally {
      setPosting(false);
    }
  }

  async function handleDeleteAnnouncement(id: string) {
    try {
      await deleteGroupAnnouncement(id);
      setAnnouncements((current) => current.filter((announcement) => announcement.id !== id));
    } catch {
      toast({ title: 'Delete failed', description: 'Please try again.', variant: 'destructive' });
    }
  }

  async function handleDeleteEvent(id: string) {
    try {
      await deleteGroupEvent(id);
      setEvents((current) => current.filter((event) => event.id !== id));
    } catch {
      toast({ title: 'Delete failed', description: 'Please try again.', variant: 'destructive' });
    }
  }

  async function handlePostEvent() {
    if (!groupId || !profile || !eventAt) return;
    setPostingEvent(true);
    try {
      await postGroupEvent(groupId, profile.username, eventTitle.trim(), eventBody.trim(), new Date(eventAt).toISOString());
      setEventTitle('');
      setEventBody('');
      setEventAt('');
      setEvents(await loadGroupEvents(groupId));
      toast({ title: 'Event Posted', description: 'The group event has been posted.' });
    } catch {
      toast({ title: 'Not posted', description: 'You may not have permission to post events here.', variant: 'destructive' });
    } finally {
      setPostingEvent(false);
    }
  }

  async function handleSend() {
    if (!groupId || !draft.trim() || sending) return;
    setSending(true);
    try {
      await sendGroupMessage(groupId, draft.trim());
      setDraft('');
    } catch {
      toast({ title: 'Message not sent', description: 'You may not have permission to chat here.', variant: 'destructive' });
    } finally {
      setSending(false);
    }
  }

  async function handleCreateRank() {
    if (!groupId || !newRankName.trim()) return;
    setRankBusy(true);
    try {
      const maxPosition = ranks.reduce((max, rank) => Math.max(max, rank.position), 0);
      await createRank(groupId, { name: newRankName.trim(), position: maxPosition + 1, ...newRankPerms });
      setRanks(await loadGroupRanks(groupId));
      setNewRankName('');
      setRankDialogOpen(false);
      toast({ title: 'Rank Created', description: 'The new rank has been added.' });
    } catch {
      toast({ title: 'Rank not created', description: 'Please try again.', variant: 'destructive' });
    } finally {
      setRankBusy(false);
    }
  }

  async function handleRemoveRank(rankId: string) {
    try {
      await deleteRank(rankId);
      setRanks((current) => current.filter((rank) => rank.id !== rankId));
    } catch {
      toast({ title: 'Rank not removed', description: 'Please try again.', variant: 'destructive' });
    }
  }

  async function handleAssignRank(memberUserId: string, rankId: string) {
    try {
      await setMemberRank(groupId!, memberUserId, rankId === '' ? null : rankId);
      await refresh();
    } catch {
      toast({ title: 'Rank not assigned', description: 'You may not have permission to manage members.', variant: 'destructive' });
    }
  }

  async function handleKick(memberUserId: string) {
    try {
      await removeMember(groupId!, memberUserId);
      await refresh();
    } catch {
      toast({ title: 'Member not removed', description: 'You may not have permission to manage members.', variant: 'destructive' });
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[calc(100vh-4.5rem)] items-center justify-center bg-gray-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (loadFailed || !group) {
    return (
      <div className="flex min-h-[calc(100vh-4.5rem)] items-center justify-center bg-gray-50 px-4">
        <div className="max-w-lg border-4 border-primary bg-white p-12 text-center shadow-2xl">
          <Shield className="mx-auto mb-6 h-16 w-16 text-primary" />
          <h2 className="mb-4 font-serif text-3xl font-bold uppercase tracking-widest text-primary">Group Not Found</h2>
          <p className="mb-8 text-muted-foreground">No group with that identity exists in the registry.</p>
          <Link href="/groups">
            <Button className="bg-primary uppercase font-bold tracking-widest text-secondary hover:bg-primary/90">
              Back to Groups
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const canManageRanks = perms?.canManageRanks ?? false;
  const canManageMembers = perms?.canManageMembers ?? false;
  const canPost = perms?.canPostAnnouncements ?? false;
  const canPostEvents = perms?.canPostEvents ?? false;
  const canChat = perms?.canChat ?? false;

  return (
    <div className="min-h-[calc(100vh-4.5rem)] bg-gray-50">
      <div className="mx-auto max-w-5xl px-4 py-8">
        <Link href="/groups" className="mb-6 inline-block text-xs font-bold uppercase tracking-widest text-primary hover:text-secondary">
          &larr; All Groups
        </Link>

        {/* Header */}
        <div className="mb-8 flex flex-col items-start gap-6 border-2 border-primary bg-white p-6 shadow-md md:flex-row md:items-center">
          <GroupIcon group={group} size={80} />
          <div className="min-w-0 flex-1">
            <h1 className="font-serif text-3xl font-bold text-primary">{group.name}</h1>
            <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{group.description}</p>
            {group.link_url && (
              <a
                href={group.link_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-block text-xs font-bold uppercase tracking-wider text-primary underline hover:text-secondary"
              >
                Visit group page
              </a>
            )}
          </div>
          <div className="flex shrink-0 flex-col gap-2">
            <span className="inline-flex items-center gap-2 border border-border px-3 py-1 font-mono text-xs text-muted-foreground">
              <Users className="h-3.5 w-3.5" /> {members.length} members
            </span>
            {user && !myMembership && (
              <Button type="button" onClick={handleJoin} className="bg-primary font-bold uppercase tracking-wider text-secondary hover:bg-primary/90">
                Join Group
              </Button>
            )}
            {user && myMembership && !perms?.isOwner && (
              <Button type="button" variant="outline" onClick={handleLeave} className="border-2 border-border font-bold uppercase tracking-wider text-muted-foreground">
                Leave Group
              </Button>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="mb-6 flex gap-2 border-b-2 border-primary/20">
          {([['about', 'Members & Ranks', Users], ['announcements', 'Announcements', Megaphone], ['events', 'Events', CalendarDays], ['chat', 'Chat', MessageCircle]] as const).map(
            ([key, label, Icon]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
                  tab === key ? 'border-b-2 border-primary text-primary' : 'text-muted-foreground hover:text-primary'
                }`}
              >
                <Icon className="h-4 w-4" /> {label}
              </button>
            ),
          )}
        </div>

        {tab === 'about' && (
          <div className="grid gap-6 md:grid-cols-2">
            {/* Ranks */}
            <div className="border-2 border-primary bg-white p-6 shadow-md">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-widest text-primary">Ranks</h3>
                {canManageRanks && (
                  <Button type="button" variant="outline" onClick={() => setRankDialogOpen(true)} className="border-2 border-primary px-3 py-1 text-xs font-bold uppercase tracking-wider text-primary">
                    <Plus className="mr-1 h-3.5 w-3.5" /> Add Rank
                  </Button>
                )}
              </div>
              <ul className="space-y-2">
                {ranks.map((rank) => (
                  <li key={rank.id} className="flex items-center justify-between gap-2 border border-border px-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate font-bold text-foreground">
                        {rank.position === 0 && <Crown className="mr-1 inline h-4 w-4 text-secondary" />}
                        {rank.name}
                      </p>
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                        {[rank.can_chat && 'Chat', rank.can_post_announcements && 'Announcements', rank.can_post_events && 'Events', rank.can_manage_members && 'Manage members', rank.can_manage_ranks && 'Manage ranks']
                          .filter(Boolean)
                          .join(' · ') || 'No permissions'}
                      </p>
                    </div>
                    {canManageRanks && rank.position !== 0 && (
                      <button type="button" onClick={() => handleRemoveRank(rank.id)} className="p-1 text-muted-foreground transition-colors hover:text-red-600" title="Remove rank">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            {/* Members */}
            <div className="border-2 border-primary bg-white p-6 shadow-md">
              <h3 className="mb-4 text-xs font-bold uppercase tracking-widest text-primary">Members</h3>
              <ul className="space-y-2">
                {members.map((member) => {
                  const name = memberNames.get(member.user_id);
                  return (
                    <li key={member.user_id} className="flex items-center justify-between gap-2 border border-border px-3 py-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-secondary bg-primary/10">
                          {name?.avatar_url ? (
                            <img src={name.avatar_url} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <span className="font-serif text-xs font-bold text-primary">{(name?.username ?? '?').charAt(0).toUpperCase()}</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-foreground">
                            {name?.username ?? 'Member'}
                            {member.user_id === group.owner_id && <span className="ml-2 text-[10px] font-bold uppercase text-secondary">Owner</span>}
                          </p>
                          <p className="truncate text-[10px] uppercase tracking-wider text-muted-foreground">
                            {ranks.find((rank) => rank.id === member.rank_id)?.name ?? 'No rank'}
                          </p>
                        </div>
                      </div>
                      {canManageMembers && member.user_id !== user?.id && member.user_id !== group.owner_id && (
                        <div className="flex shrink-0 items-center gap-2">
                          <select
                            value={member.rank_id ?? ''}
                            onChange={(event) => handleAssignRank(member.user_id, event.target.value)}
                            className="border border-border bg-gray-50 p-1 text-xs outline-none focus:border-primary"
                          >
                            <option value="">No rank</option>
                            {ranks.map((rank) => (
                              <option key={rank.id} value={rank.id}>{rank.name}</option>
                            ))}
                          </select>
                          <button type="button" onClick={() => handleKick(member.user_id)} className="text-xs font-bold uppercase text-red-600 hover:text-red-700">
                            Kick
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
                {members.length === 0 && <li className="text-sm italic text-muted-foreground">No members yet.</li>}
              </ul>
            </div>
          </div>
        )}

        {tab === 'announcements' && (
          <div className="space-y-6">
            {canPost && (
              <div className="border-2 border-primary bg-white p-6 shadow-md">
                <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-primary">Post Announcement</h3>
                <div className="space-y-3">
                  <Input value={announcementTitle} onChange={(event) => setAnnouncementTitle(event.target.value)} maxLength={100} placeholder="Title" className="border-primary/30 focus-visible:ring-primary" />
                  <Textarea value={announcementBody} onChange={(event) => setAnnouncementBody(event.target.value)} placeholder="Write the announcement..." className="min-h-[100px] border-primary/30 focus-visible:ring-primary" />
                  <Button
                    type="button"
                    disabled={posting || !announcementTitle.trim() || !announcementBody.trim()}
                    onClick={handlePostAnnouncement}
                    className="bg-primary font-bold uppercase tracking-widest text-secondary hover:bg-primary/90"
                  >
                    {posting ? 'Publishing...' : 'Publish'}
                  </Button>
                </div>
              </div>
            )}
            {announcements.length === 0 ? (
              <div className="border-2 border-dashed border-primary/30 bg-white p-12 text-center text-muted-foreground shadow-sm">
                No announcements have been posted in this group yet.
              </div>
            ) : (
              announcements.map((announcement) => (
                <div key={announcement.id} className="border-l-8 border-primary bg-white p-6 shadow-md">
                  <div className="mb-2 flex items-start justify-between gap-4">
                    <h3 className="font-serif text-xl font-bold text-primary">{announcement.title}</h3>
                    {(announcement.author_id === user?.id || perms?.isOwner) && (
                      <button type="button" onClick={() => handleDeleteAnnouncement(announcement.id)} className="p-1 text-muted-foreground hover:text-red-600" title="Delete announcement">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <p className="mb-3 font-mono text-xs uppercase tracking-wider text-muted-foreground">
                    {announcement.author_username} · {new Date(announcement.created_at).toLocaleDateString()}
                  </p>
                  <p className="whitespace-pre-wrap text-sm leading-6 text-foreground">{announcement.content}</p>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'events' && (
          <div className="space-y-6">
            {canPostEvents ? (
              <div className="border-2 border-primary bg-white p-6 shadow-md">
                <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-primary">Post Event</h3>
                <div className="space-y-3">
                  <Input value={eventTitle} onChange={(event) => setEventTitle(event.target.value)} maxLength={100} placeholder="Event title" className="border-primary/30 focus-visible:ring-primary" />
                  <Textarea value={eventBody} onChange={(event) => setEventBody(event.target.value)} placeholder="Describe the event..." className="min-h-[100px] border-primary/30 focus-visible:ring-primary" />
                  <div>
                    <label htmlFor="event-at" className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">When</label>
                    <Input id="event-at" type="datetime-local" value={eventAt} onChange={(event) => setEventAt(event.target.value)} className="border-primary/30 focus-visible:ring-primary" />
                  </div>
                  <Button
                    type="button"
                    disabled={postingEvent || !eventTitle.trim() || !eventBody.trim() || !eventAt}
                    onClick={handlePostEvent}
                    className="bg-primary font-bold uppercase tracking-widest text-secondary hover:bg-primary/90"
                  >
                    {postingEvent ? 'Posting...' : 'Post Event'}
                  </Button>
                </div>
              </div>
            ) : (
              user && myMembership && (
                <div className="border-2 border-dashed border-primary/30 bg-white p-4 text-center text-xs text-muted-foreground shadow-sm">
                  Your rank does not have permission to post events in this group.
                </div>
              )
            )}
            {events.length === 0 ? (
              <div className="border-2 border-dashed border-primary/30 bg-white p-12 text-center text-muted-foreground shadow-sm">
                No events have been posted in this group yet.
              </div>
            ) : (
              events.map((groupEvent) => {
                const eventDate = new Date(groupEvent.event_at);
                const isPast = eventDate.getTime() < Date.now();
                return (
                  <div key={groupEvent.id} className="border-l-8 border-secondary bg-white p-6 shadow-md">
                    <div className="mb-2 flex items-start justify-between gap-4">
                      <div>
                        <h3 className="font-serif text-xl font-bold text-primary">{groupEvent.title}</h3>
                        <p className="mt-1 font-mono text-xs uppercase tracking-wider text-muted-foreground">
                          {isPast ? 'Held' : 'Scheduled'} · {eventDate.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                        </p>
                      </div>
                      {(groupEvent.author_id === user?.id || perms?.isOwner) && (
                        <button type="button" onClick={() => handleDeleteEvent(groupEvent.id)} className="p-1 text-muted-foreground hover:text-red-600" title="Delete event">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <p className="whitespace-pre-wrap text-sm leading-6 text-foreground">{groupEvent.description}</p>
                    <p className="mt-3 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Posted by {groupEvent.author_username}</p>
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === 'chat' && (
          <div className="flex h-[60vh] min-h-[28rem] flex-col overflow-hidden border-2 border-primary bg-white shadow-md">
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.length === 0 ? (
                <div className="flex h-full items-center justify-center text-center text-sm text-muted-foreground">
                  {canChat ? 'Start the first conversation in this group.' : 'Group chat is quiet.'}
                </div>
              ) : (
                messages.map((message) => {
                  const author = message.author_id ? memberNames.get(message.author_id) : undefined;
                  const isOwn = message.author_id === user?.id;
                  return (
                    <div key={message.id} className={`flex gap-2 ${isOwn ? 'justify-end' : ''}`}>
                      {!isOwn && (
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-secondary bg-primary/10">
                          <span className="font-serif text-xs font-bold text-primary">{(author?.username ?? '?').charAt(0).toUpperCase()}</span>
                        </div>
                      )}
                      <div className={`max-w-[70%] rounded-lg px-3 py-2 ${isOwn ? 'bg-primary text-secondary' : 'bg-gray-100 text-foreground'}`}>
                        {!isOwn && <p className="text-[10px] font-bold uppercase tracking-wider text-primary">{author?.username ?? 'Member'}</p>}
                        <p className="whitespace-pre-wrap break-words text-sm">{message.content}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            {canChat ? (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void handleSend();
                }}
                className="flex gap-2 border-t border-border bg-white p-3"
              >
                <input
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  maxLength={2000}
                  placeholder="Message the group..."
                  className="min-w-0 flex-1 rounded-lg border-2 border-border bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-primary"
                />
                <Button type="submit" disabled={sending || !draft.trim()} className="bg-primary font-bold uppercase tracking-wider text-secondary hover:bg-primary/90">
                  Send
                </Button>
              </form>
            ) : (
              <div className="border-t border-border bg-gray-50 p-3 text-center text-xs text-muted-foreground">
                {user ? 'Your rank does not have permission to chat in this group.' : 'Sign in and join the group to chat.'}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add rank dialog */}
      <Dialog open={rankDialogOpen} onOpenChange={setRankDialogOpen}>
        <DialogContent className="max-w-md border-2 border-primary">
          <DialogHeader>
            <DialogTitle className="font-serif uppercase tracking-widest text-primary">Create Rank</DialogTitle>
            <DialogDescription>Choose what members of this rank can do inside the group.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Input value={newRankName} onChange={(event) => setNewRankName(event.target.value)} maxLength={40} placeholder="Rank name" className="border-primary/30 focus-visible:ring-primary" />
            {([
              ['can_chat', 'Can chat'],
              ['can_post_announcements', 'Can post announcements'],
              ['can_post_events', 'Can post events'],
              ['can_manage_members', 'Can manage members'],
              ['can_manage_ranks', 'Can manage ranks'],
            ] as const).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-sm font-bold text-foreground">
                <input
                  type="checkbox"
                  checked={newRankPerms[key]}
                  onChange={(event) => setNewRankPerms((current) => ({ ...current, [key]: event.target.checked }))}
                  className="h-4 w-4 accent-[#8b0000]"
                />
                {label}
              </label>
            ))}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={rankBusy} onClick={() => setRankDialogOpen(false)} className="border-2 border-primary font-bold uppercase tracking-wider text-primary">
              Cancel
            </Button>
            <Button
              type="button"
              disabled={rankBusy || !newRankName.trim()}
              onClick={handleCreateRank}
              className="border-2 border-primary bg-primary font-bold uppercase tracking-wider text-secondary hover:bg-primary/90"
            >
              {rankBusy ? 'Creating...' : 'Create Rank'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
