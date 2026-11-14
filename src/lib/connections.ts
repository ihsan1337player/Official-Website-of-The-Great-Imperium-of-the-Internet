import { supabase, type Member } from '@/lib/supabase';

export type ConnectionMember = Pick<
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

export type FriendshipStatus = 'pending' | 'accepted';

type FriendshipRow = {
  requester_id: string;
  addressee_id: string;
  status: FriendshipStatus;
};

export type ProfileConnections = {
  friends: ConnectionMember[];
  followers: ConnectionMember[];
  following: ConnectionMember[];
  incomingRequests: ConnectionMember[];
};

export type Relationship = {
  following: boolean;
  followsMe: boolean;
  friendship: { status: FriendshipStatus; requestedByMe: boolean } | null;
};

const MEMBER_COLUMNS =
  'user_id, username, avatar_url, name_font, name_style, name_gradient_from, name_gradient_to, joined_at, rank, is_head_admin';

function pairFilter(a: string, b: string) {
  return `and(requester_id.eq.${a},addressee_id.eq.${b}),and(requester_id.eq.${b},addressee_id.eq.${a})`;
}

export async function loadMembersById(ids: string[]): Promise<Map<string, ConnectionMember>> {
  if (ids.length === 0) return new Map();
  const { data, error } = await supabase.from('members').select(MEMBER_COLUMNS).in('user_id', ids);
  if (error) throw error;
  return new Map(((data as ConnectionMember[]) ?? []).map((member) => [member.user_id, member]));
}

function pickMembers(ids: string[], byId: Map<string, ConnectionMember>): ConnectionMember[] {
  return ids.map((id) => byId.get(id)).filter((member): member is ConnectionMember => !!member);
}

export async function loadProfileConnections(userId: string): Promise<ProfileConnections> {
  const [followersRes, followingRes, friendshipRes] = await Promise.all([
    supabase.from('follows').select('follower_id').eq('followee_id', userId),
    supabase.from('follows').select('followee_id').eq('follower_id', userId),
    supabase
      .from('friendships')
      .select('requester_id, addressee_id, status')
      .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`),
  ]);

  const failure = followersRes.error ?? followingRes.error ?? friendshipRes.error;
  if (failure) throw failure;

  const followerIds = (followersRes.data ?? []).map((row) => row.follower_id as string);
  const followingIds = (followingRes.data ?? []).map((row) => row.followee_id as string);
  const friendships = (friendshipRes.data ?? []) as FriendshipRow[];
  const friendIds = friendships
    .filter((row) => row.status === 'accepted')
    .map((row) => (row.requester_id === userId ? row.addressee_id : row.requester_id));
  const incomingIds = friendships
    .filter((row) => row.status === 'pending' && row.addressee_id === userId)
    .map((row) => row.requester_id);

  const byId = await loadMembersById([...new Set([...followerIds, ...followingIds, ...friendIds, ...incomingIds])]);

  return {
    friends: pickMembers(friendIds, byId),
    followers: pickMembers(followerIds, byId),
    following: pickMembers(followingIds, byId),
    incomingRequests: pickMembers(incomingIds, byId),
  };
}

export async function loadRelationship(meId: string, otherId: string): Promise<Relationship> {
  const [followRes, followsMeRes, friendshipRes] = await Promise.all([
    supabase.from('follows').select('follower_id').eq('follower_id', meId).eq('followee_id', otherId).maybeSingle(),
    supabase.from('follows').select('follower_id').eq('follower_id', otherId).eq('followee_id', meId).maybeSingle(),
    supabase.from('friendships').select('requester_id, addressee_id, status').or(pairFilter(meId, otherId)).maybeSingle(),
  ]);

  const failure = followRes.error ?? followsMeRes.error ?? friendshipRes.error;
  if (failure) throw failure;

  const row = friendshipRes.data as FriendshipRow | null;
  return {
    following: !!followRes.data,
    followsMe: !!followsMeRes.data,
    friendship: row ? { status: row.status, requestedByMe: row.requester_id === meId } : null,
  };
}

export async function followMember(meId: string, otherId: string) {
  const { error } = await supabase.from('follows').insert({ follower_id: meId, followee_id: otherId });
  if (error) throw error;
}

export async function unfollowMember(meId: string, otherId: string) {
  const { error } = await supabase.from('follows').delete().eq('follower_id', meId).eq('followee_id', otherId);
  if (error) throw error;
}

export async function sendFriendRequest(meId: string, otherId: string) {
  const { error } = await supabase
    .from('friendships')
    .insert({ requester_id: meId, addressee_id: otherId, status: 'pending' });
  if (error) throw error;
}

export async function acceptFriendRequest(meId: string, requesterId: string) {
  const { error } = await supabase
    .from('friendships')
    .update({ status: 'accepted', updated_at: new Date().toISOString() })
    .eq('requester_id', requesterId)
    .eq('addressee_id', meId);
  if (error) throw error;
}

export async function removeFriendship(meId: string, otherId: string) {
  const { error } = await supabase.from('friendships').delete().or(pairFilter(meId, otherId));
  if (error) throw error;
}
