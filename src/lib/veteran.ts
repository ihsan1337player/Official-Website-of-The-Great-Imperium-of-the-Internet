import { rankFlags, type Member } from '@/lib/supabase';

export type VeteranCandidate = Pick<Member, 'joined_at' | 'rank' | 'is_head_admin'>;

export function isVeteran(member: VeteranCandidate, now: Date = new Date()): boolean {
  const flags = rankFlags(member.rank);
  if (member.is_head_admin || flags.isHeadAdmin || flags.isOwner) return true;

  const cutoff = new Date(now);
  cutoff.setFullYear(cutoff.getFullYear() - 2);
  cutoff.setMonth(cutoff.getMonth() - 6);
  return new Date(member.joined_at) <= cutoff;
}
