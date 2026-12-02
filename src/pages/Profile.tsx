import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'wouter';
import { Crown, Star, Shield, Play, Pause, Volume2, VolumeX } from 'lucide-react';
import { supabase, HEAD_ADMIN_RANKS, rankFlags, type Member } from '@/lib/supabase';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { StyledName } from '@/components/StyledName';
import { isVeteran } from '@/lib/veteran';
import { MedalImage } from '@/components/VeteranMedal';
import { VeteranMedalInfo } from '@/components/VeteranMedalInfo';
import { ConnectionActions } from '@/components/ConnectionActions';
import { ConnectionLists } from '@/components/ConnectionLists';

function RankBadge({ rank }: { rank: string }) {
  const isOwner = rank === 'Imperator';
  const isHighCommand = HEAD_ADMIN_RANKS.has(rank);
  const isExecutive = rankFlags(rank).isAdmin && !isHighCommand;
  let colorClass = 'bg-primary text-secondary border-primary/50';
  if (isOwner) {
    colorClass = 'bg-secondary text-primary border-secondary shadow-[0_0_15px_rgba(245,197,24,0.4)] scale-105 font-black';
  } else if (isHighCommand) {
    colorClass = 'bg-secondary text-primary border-secondary font-black';
  } else if (isExecutive) {
    colorClass = 'bg-primary text-secondary border-secondary/50 font-bold';
  }
  return (
    <span className={`inline-block px-4 py-1.5 text-sm uppercase tracking-widest border-2 ${colorClass}`}>
      {rank}
    </span>
  );
}

export default function Profile() {
  const { username } = useParams<{ username: string }>();
  const { profile: myProfile } = useAuth();
  const [member, setMember] = useState<Member | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [medalInfoOpen, setMedalInfoOpen] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    setLoading(true);
    setNotFound(false);
    setMember(null);
    supabase
      .from('members')
      .select('*')
      .ilike('username', username)
      .maybeSingle()
      .then(({ data, error }) => {
        setLoading(false);
        if (error || !data) {
          setNotFound(true);
          return;
        }
        setMember(data as Member);
      });
  }, [username]);

  // Auto-play the profile song when the profile loads
  useEffect(() => {
    if (!member?.profile_song_url) return;
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.5;
    audio
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => {
        // Autoplay blocked by browser — user must click play
        setIsPlaying(false);
      });
    return () => {
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
      }
    };
  }, [member?.profile_song_url]);

  function togglePlay() {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    }
  }

  function toggleMute() {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = !audio.muted;
    setMuted(audio.muted);
  }

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-gray-50">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (notFound || !member) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-gray-50 px-4">
        <div className="bg-white border-4 border-primary p-12 shadow-2xl text-center max-w-lg">
          <Shield className="w-16 h-16 text-primary mx-auto mb-6" />
          <h2 className="text-3xl font-serif font-bold text-primary uppercase tracking-widest mb-4">Subject Not Found</h2>
          <p className="text-muted-foreground mb-8">No imperial citizen with that name exists in the registry.</p>
          <Link href="/hub">
            <Button className="bg-primary text-secondary hover:bg-primary/90 uppercase font-bold tracking-widest">
              Back to Roster
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const isOwnProfile = myProfile?.user_id === member.user_id;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gray-50">
      {/* Banner */}
      <div className="relative w-full h-56 md:h-72 overflow-hidden bg-primary">
        {member.banner_url ? (
          <img src={member.banner_url} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-primary via-[#6b0000] to-[#3a0000] flex items-center justify-center">
            <Shield className="w-24 h-24 text-secondary/20" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
      </div>

      <div className="max-w-4xl mx-auto px-4 -mt-20 relative z-10 pb-16">
        {/* Profile header */}
        <div className="bg-white border-2 border-primary shadow-xl p-6 md:p-8 mb-6">
          <div className="flex flex-col md:flex-row items-center md:items-end gap-6">
            {/* Avatar */}
            <div className="w-32 h-32 md:w-40 md:h-40 rounded-full border-4 border-secondary shadow-lg bg-primary/10 flex items-center justify-center overflow-hidden shrink-0 -mt-24 md:-mt-32">
              {member.avatar_url ? (
                <img src={member.avatar_url} alt={member.username} className="w-full h-full object-cover" />
              ) : (
                <span className="text-primary font-serif font-bold text-6xl">{member.username.charAt(0).toUpperCase()}</span>
              )}
            </div>

            <div className="flex-1 text-center md:text-left">
              <h1 className="text-3xl md:text-4xl font-serif font-bold text-primary flex items-center gap-3 justify-center md:justify-start flex-wrap">
                <StyledName name={member.username} font={member.name_font} style={member.name_style} gradientFrom={member.name_gradient_from} gradientTo={member.name_gradient_to} />{isVeteran(member) && (
                  <button
                    type="button"
                    onClick={() => setMedalInfoOpen(true)}
                    title="About the Veteran Medal"
                    className="shrink-0 transition-transform hover:scale-125"
                  >
                    <MedalImage height={32} />
                  </button>
                )}
                {member.is_head_admin && <span title="Head Administrator"><Star className="w-6 h-6 text-secondary fill-secondary" /></span>}
                {member.is_admin && !member.is_head_admin && <span title="Imperial Administrator"><Crown className="w-5 h-5 text-secondary" /></span>}
                {member.is_banned && <span className="text-xs font-bold uppercase bg-primary text-secondary px-2 py-1 tracking-wider">Banned</span>}
              </h1>
              <div className="mt-3 flex items-center gap-3 justify-center md:justify-start flex-wrap">
                <RankBadge rank={member.rank} />
                <span className="text-xs text-muted-foreground font-mono uppercase tracking-wider">
                  Pledged {new Date(member.joined_at).toLocaleDateString()}
                </span>
              </div>
            </div>

            {isOwnProfile ? (
              <Link href="/profile/edit">
                <Button variant="outline" className="border-2 border-primary text-primary hover:bg-primary/5 uppercase font-bold tracking-wider">
                  Edit Profile
                </Button>
              </Link>
            ) : (
              myProfile && <ConnectionActions meId={myProfile.user_id} otherId={member.user_id} />
            )}
          </div>

          {/* Bio */}
          <div className="mt-6 pt-6 border-t-2 border-primary/10">
            <h3 className="text-xs font-bold text-primary uppercase tracking-widest mb-3">Biography</h3>
            {member.bio ? (
              <p className="text-foreground font-serif text-lg leading-relaxed whitespace-pre-wrap">{member.bio}</p>
            ) : (
              <p className="text-muted-foreground italic">No biography has been recorded for this citizen.</p>
            )}
          </div>
        </div>

        {/* Profile song player */}
        {member.profile_song_url && (
          <div className="bg-white border-2 border-primary shadow-md p-5 flex items-center gap-4">
            <button
              onClick={togglePlay}
              className="w-12 h-12 rounded-full bg-primary text-secondary flex items-center justify-center hover:bg-primary/90 transition-colors shrink-0"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
            </button>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-primary uppercase tracking-widest">Profile Anthem</p>
              <p className="text-foreground font-serif font-bold truncate">
                {member.profile_song_name || 'Untitled'}
              </p>
            </div>
            <button
              onClick={toggleMute}
              className="text-muted-foreground hover:text-primary transition-colors p-2"
              title={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
            <audio
              ref={audioRef}
              src={member.profile_song_url}
              loop
              onEnded={() => setIsPlaying(false)}
            />
          </div>
        )}

        <ConnectionLists userId={member.user_id} isOwnProfile={isOwnProfile} />
      <VeteranMedalInfo open={medalInfoOpen} onOpenChange={setMedalInfoOpen} ownerName={member.username} />
      </div>
    </div>
  );
}
