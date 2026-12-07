import { supabase } from '@/lib/supabase';

export type Group = {
  id: string;
  name: string;
  description: string;
  icon_url: string | null;
  link_url: string | null;
  owner_id: string;
  created_at: string;
};

export type GroupRank = {
  id: string;
  group_id: string;
  name: string;
  position: number;
  can_post_announcements: boolean;
  can_post_events: boolean;
  can_manage_ranks: boolean;
  can_manage_members: boolean;
  can_chat: boolean;
};

export type GroupMember = {
  group_id: string;
  user_id: string;
  rank_id: string | null;
  joined_at: string;
};

export type GroupAnnouncement = {
  id: string;
  group_id: string;
  author_id: string | null;
  author_username: string;
  title: string;
  content: string;
  created_at: string;
};

export type GroupEvent = {
  id: string;
  group_id: string;
  author_id: string | null;
  author_username: string;
  title: string;
  description: string;
  event_at: string;
  created_at: string;
};

export type GroupMessage = {
  id: string;
  group_id: string;
  author_id: string | null;
  content: string;
  created_at: string;
};

export type GroupPermissions = {
  isOwner: boolean;
  isMember: boolean;
  canChat: boolean;
  canPostAnnouncements: boolean;
  canPostEvents: boolean;
  canManageMembers: boolean;
  canManageRanks: boolean;
};

export async function searchGroups(query: string): Promise<Group[]> {
  let request = supabase.from('groups').select('*').order('created_at', { ascending: false });
  const trimmed = query.trim();
  if (trimmed) {
    request = request.ilike('name', `%${trimmed}%`);
  }
  const { data, error } = await request;
  if (error) throw error;
  return (data as Group[]) ?? [];
}

export async function loadGroup(id: string): Promise<Group | null> {
  const { data, error } = await supabase.from('groups').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return (data as Group | null) ?? null;
}

export async function loadGroupRanks(groupId: string): Promise<GroupRank[]> {
  const { data, error } = await supabase
    .from('group_ranks')
    .select('*')
    .eq('group_id', groupId)
    .order('position', { ascending: true });
  if (error) throw error;
  return (data as GroupRank[]) ?? [];
}

export async function loadGroupMembers(groupId: string): Promise<GroupMember[]> {
  const { data, error } = await supabase
    .from('group_members')
    .select('*')
    .eq('group_id', groupId)
    .order('joined_at', { ascending: true });
  if (error) throw error;
  return (data as GroupMember[]) ?? [];
}

export async function loadGroupAnnouncements(groupId: string): Promise<GroupAnnouncement[]> {
  const { data, error } = await supabase
    .from('group_announcements')
    .select('*')
    .eq('group_id', groupId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data as GroupAnnouncement[]) ?? [];
}

export async function loadGroupEvents(groupId: string): Promise<GroupEvent[]> {
  const { data, error } = await supabase
    .from('group_events')
    .select('*')
    .eq('group_id', groupId)
    .order('event_at', { ascending: true });
  if (error) throw error;
  return (data as GroupEvent[]) ?? [];
}

export async function loadGroupMessages(groupId: string): Promise<GroupMessage[]> {
  const { data, error } = await supabase
    .from('group_messages')
    .select('*')
    .eq('group_id', groupId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data as GroupMessage[]) ?? [];
}

export async function createGroup(input: {
  name: string;
  description: string;
  icon_url: string | null;
  link_url: string | null;
}): Promise<string> {
  const { data: groupData, error: groupError } = await supabase
    .from('groups')
    .insert({
      name: input.name,
      description: input.description,
      icon_url: input.icon_url,
      link_url: input.link_url,
    })
    .select('id')
    .single();
  if (groupError) throw groupError;

  const groupId = (groupData as { id: string }).id;

  const { data: rankData, error: rankError } = await supabase
    .from('group_ranks')
    .insert({ group_id: groupId, name: 'Owner', position: 0, can_chat: true })
    .select('id')
    .single();
  if (rankError) throw rankError;

  const { error: memberError } = await supabase
    .from('group_members')
    .insert({ group_id: groupId, user_id: (await supabase.auth.getUser()).data.user?.id, rank_id: (rankData as { id: string }).id });
  if (memberError) throw memberError;

  return groupId;
}

export function permissionsFor(groupId: string, userId: string | undefined, owner_id: string, myMembership: GroupMember | undefined, ranks: GroupRank[]): GroupPermissions {
  const isOwner = userId === owner_id;
  const isMember = !!myMembership;
  const myRank = myMembership ? ranks.find((rank) => rank.id === myMembership.rank_id) : undefined;
  const permitted = (flag: boolean | undefined) => isOwner || !!flag;
  return {
    isOwner,
    isMember,
    canChat: permitted(myRank?.can_chat),
    canPostAnnouncements: permitted(myRank?.can_post_announcements),
    canPostEvents: permitted(myRank?.can_post_events),
    canManageMembers: permitted(myRank?.can_manage_members),
    canManageRanks: permitted(myRank?.can_manage_ranks),
  };
}

export async function joinGroup(groupId: string, rankId: string | null): Promise<void> {
  const user = (await supabase.auth.getUser()).data.user;
  if (!user) throw new Error('Sign in to join groups');
  const { error } = await supabase.from('group_members').insert({ group_id: groupId, user_id: user.id, rank_id: rankId });
  if (error) throw error;
}

export async function leaveGroup(groupId: string): Promise<void> {
  const user = (await supabase.auth.getUser()).data.user;
  if (!user) throw new Error('Sign in first');
  const { error } = await supabase.from('group_members').delete().eq('group_id', groupId).eq('user_id', user.id);
  if (error) throw error;
}

export async function setMemberRank(groupId: string, userId: string, rankId: string | null): Promise<void> {
  const { error } = await supabase
    .from('group_members')
    .update({ rank_id: rankId })
    .eq('group_id', groupId)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function removeMember(groupId: string, userId: string): Promise<void> {
  const { error } = await supabase.from('group_members').delete().eq('group_id', groupId).eq('user_id', userId);
  if (error) throw error;
}

export async function createRank(groupId: string, rank: Omit<GroupRank, 'id' | 'group_id'>): Promise<void> {
  const { error } = await supabase.from('group_ranks').insert({ ...rank, group_id: groupId });
  if (error) throw error;
}

export async function updateRank(rankId: string, changes: Partial<Pick<GroupRank, 'name' | 'position' | 'can_post_announcements' | 'can_post_events' | 'can_manage_ranks' | 'can_manage_members' | 'can_chat'>>): Promise<void> {
  const { error } = await supabase.from('group_ranks').update(changes).eq('id', rankId);
  if (error) throw error;
}

export async function deleteRank(rankId: string): Promise<void> {
  const { error } = await supabase.from('group_ranks').delete().eq('id', rankId);
  if (error) throw error;
}

export async function postGroupAnnouncement(groupId: string, authorUsername: string, title: string, content: string): Promise<void> {
  const { error } = await supabase.from('group_announcements').insert({
    group_id: groupId,
    author_username: authorUsername,
    title,
    content,
  });
  if (error) throw error;
}

export async function postGroupEvent(groupId: string, authorUsername: string, title: string, description: string, eventAt: string): Promise<void> {
  const { error } = await supabase.from('group_events').insert({
    group_id: groupId,
    author_username: authorUsername,
    title,
    description,
    event_at: eventAt,
  });
  if (error) throw error;
}

export async function deleteGroupEvent(id: string): Promise<void> {
  const { error } = await supabase.from('group_events').delete().eq('id', id);
  if (error) throw error;
}

export async function deleteGroupAnnouncement(id: string): Promise<void> {
  const { error } = await supabase.from('group_announcements').delete().eq('id', id);
  if (error) throw error;
}

export async function sendGroupMessage(groupId: string, content: string): Promise<void> {
  const { error } = await supabase.from('group_messages').insert({ group_id: groupId, content });
  if (error) throw error;
}

const GROUP_ASSET_BUCKET = 'group-assets';

export async function uploadGroupIcon(groupId: string, file: File): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? 'png';
  const path = `${groupId}/icon-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from(GROUP_ASSET_BUCKET).upload(path, file, { upsert: true });
  if (error) throw error;
  const { data } = supabase.storage.from(GROUP_ASSET_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

export async function loadMembersById(ids: string[]) {
  if (ids.length === 0) return new Map<string, { username: string; avatar_url: string | null }>();
  const { data, error } = await supabase
    .from('members')
    .select('user_id, username, avatar_url')
    .in('user_id', ids);
  if (error) throw error;
  return new Map(((data as { user_id: string; username: string; avatar_url: string | null }[]) ?? []).map((m) => [m.user_id, m]));
}
