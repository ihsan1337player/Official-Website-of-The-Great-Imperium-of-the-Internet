import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { motion } from 'framer-motion';
import { Crown, Shield, Star, Lock, Search } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import {
  supabase,
  RANKS,
  HEAD_ADMIN_RANKS,
  rankFlags,
  type Member,
} from '@/lib/supabase';
import { useToast } from '@/hooks/use-toast';
import { StyledName } from '@/components/StyledName';
import { VeteranMedal } from '@/components/VeteranMedal';

function getRankTier(rank: string) {
  if (rank === 'Imperator') return 'imperator';
  if (HEAD_ADMIN_RANKS.has(rank)) return 'high-command';
  if (rankFlags(rank).isAdmin) return 'executive';
  return 'in-group';
}

function RankBadge({ rank }: { rank: string }) {
  const tier = getRankTier(rank);
  let colorClass = 'bg-primary text-secondary border-primary/50';
  if (tier === 'imperator') {
    colorClass = 'bg-secondary text-primary border-secondary shadow-[0_0_15px_rgba(245,197,24,0.4)] scale-105 font-black';
  } else if (tier === 'high-command') {
    colorClass = 'bg-secondary text-primary border-secondary font-black';
  } else if (tier === 'executive') {
    colorClass = 'bg-primary text-secondary border-secondary/50 font-bold';
  }
  return (
    <span className={`inline-block px-3 py-1 text-xs uppercase tracking-widest border-2 ${colorClass}`}>
      {rank}
    </span>
  );
}

function Avatar({ src, fallback }: { src?: string | null; fallback: string }) {
  return (
    <div className="w-12 h-12 rounded-full border-2 border-secondary bg-primary/10 flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
      {src ? (
        <img src={src} alt={fallback} className="w-full h-full object-cover" />
      ) : (
        <span className="text-primary font-serif font-bold text-xl">{fallback.charAt(0).toUpperCase()}</span>
      )}
    </div>
  );
}

function BigAvatar({ src, fallback }: { src?: string | null; fallback: string }) {
  return (
    <div className="w-24 h-24 rounded-full border-4 border-secondary shadow-lg bg-primary/10 flex items-center justify-center overflow-hidden shrink-0">
      {src ? (
        <img src={src} alt={fallback} className="w-full h-full object-cover" />
      ) : (
        <span className="text-primary font-serif font-bold text-4xl">{fallback.charAt(0).toUpperCase()}</span>
      )}
    </div>
  );
}

function HubContent() {
  const { user, profile, loading } = useAuth();
  const { toast } = useToast();
  const [members, setMembers] = useState<Member[]>([]);
  const [membersLoading, setMembersLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');

  const filteredMembers = search.trim()
    ? members.filter((m) => m.username.toLowerCase().includes(search.trim().toLowerCase()))
    : members;

  async function loadMembers() {
    setMembersLoading(true);
    const { data, error } = await supabase
      .from('members')
      .select('*')
      .order('joined_at', { ascending: true });
    if (error) {
      toast({ title: 'Error', description: 'Failed to load roster.', variant: 'destructive' });
    }
    setMembers((data as Member[]) ?? []);
    setMembersLoading(false);
  }

  useEffect(() => {
    if (user) loadMembers();
  }, [user]);

  if (loading) {
    return (
      <div className="p-20 text-center flex flex-col items-center">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4" />
        <p className="font-serif text-primary uppercase tracking-widest font-bold">Verifying Credentials...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto py-20 px-4 text-center">
        <div className="bg-white border-4 border-primary p-12 shadow-2xl relative">
          <div className="absolute top-0 left-0 w-full h-2 bg-secondary" />
          <Shield className="w-16 h-16 text-primary mx-auto mb-6" />
          <h1 className="text-4xl font-serif font-bold text-primary mb-4 uppercase tracking-widest">[ TGII ]</h1>
          <h2 className="text-2xl font-serif font-bold text-foreground mb-6">Imperial Member Registry</h2>
          <p className="text-muted-foreground mb-10 text-lg">
            Identify yourself to access the registry, view the roster, and review your rank within the Imperium.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/sign-in" className="w-full sm:w-auto px-8 py-3 bg-primary text-secondary font-bold uppercase tracking-widest hover:bg-primary/90 transition-colors border-2 border-transparent">
              Sign In
            </Link>
            <Link href="/sign-up" className="w-full sm:w-auto px-8 py-3 bg-white text-primary border-2 border-primary font-bold uppercase tracking-widest hover:bg-primary/5 transition-colors">
              Join the Imperium
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-2xl mx-auto py-20 px-4 text-center">
        <div className="bg-white border-4 border-primary p-12 shadow-2xl relative">
          <div className="absolute top-0 left-0 w-full h-2 bg-secondary" />
          <Lock className="w-16 h-16 text-secondary mx-auto mb-6" />
          {profile?.is_banned ? (
            <>
              <h2 className="text-3xl font-serif font-bold text-secondary mb-4 uppercase tracking-widest">Banned from the Imperium</h2>
              <p className="text-secondary/80 mb-10 text-lg font-medium">
                You have been permanently expelled from The Great Imperium of the Internet. You may no longer view the roster or participate in Imperial activities.
              </p>
            </>
          ) : (
            <>
              <h2 className="text-3xl font-serif font-bold text-primary mb-4 uppercase tracking-widest">Loading Profile...</h2>
              <p className="text-muted-foreground mb-10 text-lg">
                Your profile is being loaded. If this persists, try refreshing the page.
              </p>
            </>
          )}
        </div>
      </div>
    );
  }

  if (profile.is_banned) {
    return (
      <div className="max-w-2xl mx-auto py-20 px-4 text-center">
        <div className="bg-primary border-4 border-secondary p-12 shadow-2xl relative">
          <div className="absolute top-0 left-0 w-full h-2 bg-secondary" />
          <Lock className="w-16 h-16 text-secondary mx-auto mb-6" />
          <h2 className="text-3xl font-serif font-bold text-secondary mb-4 uppercase tracking-widest">Banned from the Imperium</h2>
          <p className="text-secondary/80 mb-10 text-lg font-medium">
            You have been permanently expelled from The Great Imperium of the Internet. You may no longer view the roster or participate in Imperial activities.
          </p>
        </div>
      </div>
    );
  }

  const isOwner = profile.rank === 'Imperator';

  async function updateRank(member: Member, newRank: string) {
    setBusy(true);
    const flags = rankFlags(newRank);
    const { error } = await supabase
      .from('members')
      .update({ rank: newRank, is_admin: flags.isAdmin, is_head_admin: flags.isHeadAdmin })
      .eq('user_id', member.user_id);
    setBusy(false);
    if (error) {
      toast({ title: 'Error', description: 'Failed to update rank.', variant: 'destructive' });
    } else {
      loadMembers();
    }
  }

  async function toggleBan(member: Member) {
    setBusy(true);
    const { error } = await supabase
      .from('members')
      .update({ is_banned: !member.is_banned })
      .eq('user_id', member.user_id);
    setBusy(false);
    if (error) {
      toast({ title: 'Error', description: 'Failed to update ban status.', variant: 'destructive' });
    } else {
      loadMembers();
    }
  }

  return (
    <div className="space-y-8">
      {/* Profile Card */}
      <div className="bg-white border-2 border-primary p-6 shadow-md flex items-center gap-6 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-48 h-48 bg-primary/5 rounded-bl-full -z-10" />
        <div className="absolute right-8 bottom-8 text-primary/10">
          <Shield className="w-32 h-32" />
        </div>
        <BigAvatar src={profile.avatar_url} fallback={profile.username} />
        <div className="z-10">
          <h2 className="text-3xl font-serif font-bold text-primary mb-3 flex items-center gap-3">
            <StyledName name={profile.username} font={profile.name_font} style={profile.name_style} gradientFrom={profile.name_gradient_from} gradientTo={profile.name_gradient_to} />
            <VeteranMedal member={profile} />
            {profile.is_head_admin && <span title="Head Administrator"><Star className="w-6 h-6 text-secondary fill-secondary" /></span>}
            {profile.is_admin && !profile.is_head_admin && <span title="Imperial Administrator"><Crown className="w-5 h-5 text-secondary" /></span>}
          </h2>
          <div className="mb-4">
            <RankBadge rank={profile.rank} />
          </div>
          <p className="text-sm text-muted-foreground font-mono bg-gray-100 inline-block px-3 py-1 border border-border">
            PLEDGED: {new Date(profile.joined_at).toLocaleDateString()}
          </p>
          <div className="mt-4 flex items-center gap-3">
            <Link href={`/u/${profile.username}`} className="text-xs font-bold uppercase tracking-widest text-primary border-2 border-primary px-4 py-2 hover:bg-primary hover:text-secondary transition-colors">
              View Profile
            </Link>
            <Link href="/profile/edit" className="text-xs font-bold uppercase tracking-widest text-secondary bg-primary border-2 border-primary px-4 py-2 hover:bg-primary/90 transition-colors">
              Edit Profile
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Roster List */}
        <div className="lg:col-span-3 space-y-6">
          <div className="flex items-center justify-between bg-primary text-primary-foreground px-6 py-3 shadow-sm border-b-4 border-secondary">
            <h3 className="font-serif font-bold tracking-widest uppercase text-lg">Member Roster</h3>
            <span className="font-mono font-bold bg-black/20 px-3 py-1 border border-secondary/30">
              {filteredMembers.length} Records
            </span>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search members by username..."
              className="w-full pl-10 pr-4 py-2.5 border-2 border-border bg-white text-foreground outline-none focus:border-primary text-sm font-medium"
            />
          </div>

          {membersLoading ? (
            <div className="p-12 text-center text-muted-foreground border-2 border-dashed border-border">
              Fetching roster data...
            </div>
          ) : (
            <div className="space-y-3">
              {filteredMembers.map((member, i) => {
                const isBanned = member.is_banned;
                return (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    key={member.user_id}
                    className={`bg-white border-2 p-4 flex flex-col sm:flex-row sm:items-center justify-between shadow-sm transition-all hover:shadow-md gap-4 ${
                      isBanned
                        ? 'opacity-60 border-primary bg-primary/5 grayscale-[50%]'
                        : member.user_id === profile.user_id
                        ? 'border-secondary bg-yellow-50/30'
                        : 'border-border hover:border-primary/30'
                    }`}
                  >
                    <Link href={`/u/${member.username}`} className="flex items-center gap-4 group flex-1 min-w-0">
                      <Avatar src={member.avatar_url} fallback={member.username} />
                      <div className="min-w-0">
                        <div className="font-bold text-foreground flex items-center gap-2 text-lg group-hover:text-primary transition-colors">
                          <StyledName name={member.username} font={member.name_font} style={member.name_style} gradientFrom={member.name_gradient_from} gradientTo={member.name_gradient_to} />
                          <VeteranMedal member={member} />
                          {member.is_head_admin && <span title="Head Administrator"><Star className="w-4 h-4 text-secondary fill-secondary" /></span>}
                          {member.is_admin && !member.is_head_admin && <span title="Imperial Administrator"><Crown className="w-4 h-4 text-secondary" /></span>}
                          {isBanned && <span className="text-[10px] font-bold uppercase bg-primary text-secondary px-2 py-0.5 tracking-wider">Banned</span>}
                        </div>
                        <div className="text-xs text-muted-foreground font-mono mt-1">
                          PLEDGED: {new Date(member.joined_at).toLocaleDateString()}
                        </div>
                      </div>
                    </Link>
                    <div className="flex flex-col sm:items-end gap-2">
                      <RankBadge rank={member.rank} />
                      {/* Owner (Imperator) can manage anyone; head/admins cannot manage head admins */}
                      <div className="flex items-center gap-2">
                        {profile.is_admin && member.user_id !== profile.user_id && (isOwner || !member.is_head_admin) && (
                          <select
                            className="bg-gray-50 border border-border text-xs p-1 outline-none focus:border-primary font-mono text-muted-foreground w-full sm:w-auto"
                            value={member.rank}
                            onChange={(e) => updateRank(member, e.target.value)}
                            disabled={busy}
                          >
                            {RANKS.filter((r) => profile.is_head_admin || isOwner || !HEAD_ADMIN_RANKS.has(r)).map((r) => (
                              <option key={r} value={r}>{r}</option>
                            ))}
                          </select>
                        )}
                        {profile.is_admin && member.user_id !== profile.user_id && (isOwner || !member.is_head_admin) && (
                          <button
                            onClick={() => toggleBan(member)}
                            disabled={busy}
                            className={`text-xs font-bold uppercase tracking-wider px-3 py-1 border transition-colors ${
                              isBanned
                                ? 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100'
                                : 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                            }`}
                          >
                            {isBanned ? 'Unban' : 'Ban'}
                          </button>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}

              {filteredMembers.length === 0 && (
                <div className="p-12 text-center text-muted-foreground border-2 border-dashed border-border bg-white">
                  {search.trim() ? 'No members match your search.' : 'No members found in the registry.'}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Rank Guide Sidebar */}
        <div className="lg:col-span-1">
          <div className="bg-white border-2 border-border p-5 sticky top-24 shadow-sm">
            <h3 className="font-serif font-bold text-primary border-b-2 border-primary/20 pb-3 mb-5 uppercase tracking-widest">Rank Guide</h3>
            <div className="space-y-8">
              <div>
                <h4 className="text-xs font-bold text-secondary bg-primary px-3 py-1 mb-3 inline-block uppercase tracking-wider">High Command</h4>
                <ul className="text-xs space-y-2 font-mono text-foreground font-bold">
                  <li>Imperator</li>
                  <li>Imperial Head of High Senate</li>
                  <li>Imperial High Senate</li>
                </ul>
              </div>
              <div>
                <h4 className="text-xs font-bold text-primary bg-secondary px-3 py-1 mb-3 inline-block uppercase tracking-wider">Executive</h4>
                <ul className="text-xs space-y-2 font-mono text-muted-foreground font-semibold">
                  <li>Imperial Master Command</li>
                  <li>Imperial Operations Dominus</li>
                  <li>Imperial Major</li>
                  <li>Imperial Praesaepe</li>
                  <li>Imperial Adept</li>
                  <li>Imperial Scribe</li>
                </ul>
              </div>
              <div>
                <h4 className="text-xs font-bold text-primary bg-primary/10 border border-primary/20 px-3 py-1 mb-3 inline-block uppercase tracking-wider">In-Group</h4>
                <ul className="text-xs space-y-2 font-mono text-muted-foreground">
                  <li>Group Director</li>
                  <li>Group Vice Director</li>
                  <li>Group General</li>
                  <li>Group Commander</li>
                  <li>Group Major Sergeant</li>
                  <li>Group Sergeant</li>
                  <li>Group Specialist</li>
                  <li>Group Recruit</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Hub() {
  return (
    <div className="min-h-[calc(100vh-4.5rem)] bg-gray-50/50 px-4 py-8 md:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-10 border-b-4 border-primary pb-6 text-center md:text-left">
          <h1 className="text-4xl md:text-5xl font-serif font-bold text-primary uppercase tracking-widest">Imperial Hub</h1>
          <p className="text-muted-foreground font-bold tracking-wider uppercase mt-3">Official Roster & Registry</p>
        </div>
        <HubContent />
      </div>
    </div>
  );
}
