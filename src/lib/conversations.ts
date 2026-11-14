import { supabase } from '@/lib/supabase';
import { loadMembersById, type ConnectionMember } from '@/lib/connections';

export type ConversationKind = 'direct' | 'group';

export type Conversation = {
  id: string;
  kind: ConversationKind;
  name: string | null;
  members: ConnectionMember[];
};

export type DirectMessage = {
  id: string;
  author_id: string;
  content: string;
  created_at: string;
};

const MESSAGE_LIMIT = 100;

export const GROUP_NAME_MAX_LENGTH = 60;
export const MAX_GROUP_INVITES = 49;
export const MIN_GROUP_INVITES = 2;

export async function loadConversations(meId: string): Promise<Conversation[]> {
  const { data: memberships, error: membershipError } = await supabase
    .from('chat_conversation_members')
    .select('conversation_id')
    .eq('user_id', meId);
  if (membershipError) throw membershipError;

  const conversationIds = (memberships ?? []).map((row) => row.conversation_id as string);
  if (conversationIds.length === 0) return [];

  const [conversationRes, memberRes] = await Promise.all([
    supabase
      .from('chat_conversations')
      .select('id, kind, name, created_at')
      .in('id', conversationIds)
      .order('created_at', { ascending: false }),
    supabase.from('chat_conversation_members').select('conversation_id, user_id').in('conversation_id', conversationIds),
  ]);
  if (conversationRes.error) throw conversationRes.error;
  if (memberRes.error) throw memberRes.error;

  const memberRows = (memberRes.data ?? []) as { conversation_id: string; user_id: string }[];
  const profilesById = await loadMembersById([...new Set(memberRows.map((row) => row.user_id))]);

  return ((conversationRes.data ?? []) as { id: string; kind: ConversationKind; name: string | null }[]).map((row) => ({
    id: row.id,
    kind: row.kind,
    name: row.name,
    members: memberRows
      .filter((member) => member.conversation_id === row.id)
      .map((member) => profilesById.get(member.user_id))
      .filter((member): member is ConnectionMember => !!member),
  }));
}

export async function loadDirectMessages(conversationId: string): Promise<DirectMessage[]> {
  const { data, error } = await supabase
    .from('direct_messages')
    .select('id, author_id, content, created_at')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: false })
    .limit(MESSAGE_LIMIT);
  if (error) throw error;
  return ((data as DirectMessage[]) ?? []).reverse();
}

export async function sendDirectMessage(conversationId: string, content: string) {
  const { error } = await supabase.from('direct_messages').insert({ conversation_id: conversationId, content });
  if (error) throw error;
}

export function getDirectPartner(conversation: Conversation, meId: string): ConnectionMember | undefined {
  return conversation.members.find((member) => member.user_id !== meId);
}

function requireConversationId(data: unknown): string {
  if (typeof data !== 'string') throw new Error('Conversation id missing from response');
  return data;
}

export async function openDirectConversation(otherId: string): Promise<string> {
  const { data, error } = await supabase.rpc('open_direct_conversation', { other_user_id: otherId });
  if (error) throw error;
  return requireConversationId(data);
}

export async function createGroupConversation(name: string, friendIds: string[]): Promise<string> {
  const { data, error } = await supabase.rpc('create_group_conversation', { group_name: name, friend_ids: friendIds });
  if (error) throw error;
  return requireConversationId(data);
}

export async function addGroupMembers(conversationId: string, friendIds: string[]) {
  const { error } = await supabase.rpc('add_group_members', { target_conversation_id: conversationId, friend_ids: friendIds });
  if (error) throw error;
}

export async function leaveGroupConversation(conversationId: string) {
  const { error } = await supabase.rpc('leave_group_conversation', { target_conversation_id: conversationId });
  if (error) throw error;
}
