import { useRef, useState } from 'react';
import { Link } from 'wouter';
import { supabase, uploadProfileAsset, type Member } from '@/lib/supabase';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { NameStylePicker } from '@/components/NameStylePicker';
import { resolveNameFont, resolveNameStyle, DEFAULT_GRADIENT_FROM, DEFAULT_GRADIENT_TO, type NameAppearance } from '@/lib/name-styles';
import { Upload, Trash2, Save, ArrowLeft, Music, Image as ImageIcon, User } from 'lucide-react';

export default function ProfileEdit() {
  const { profile, refreshProfile } = useAuth();
  const { toast } = useToast();
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url ?? '');
  const [bannerUrl, setBannerUrl] = useState(profile?.banner_url ?? '');
  const [songUrl, setSongUrl] = useState(profile?.profile_song_url ?? '');
  const [songName, setSongName] = useState(profile?.profile_song_name ?? '');
  const [nameAppearance, setNameAppearance] = useState<NameAppearance>({
    font: resolveNameFont(profile?.name_font),
    style: resolveNameStyle(profile?.name_style),
    gradientFrom: profile?.name_gradient_from ?? DEFAULT_GRADIENT_FROM,
    gradientTo: profile?.name_gradient_to ?? DEFAULT_GRADIENT_TO,
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const songInputRef = useRef<HTMLInputElement>(null);

  if (!profile) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-gray-50">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  async function handleUpload(
    file: File,
    kind: 'avatar' | 'banner' | 'song',
  ): Promise<string | null> {
    if (!profile) return null;
    setUploading(kind);
    try {
      const url = await uploadProfileAsset(profile.user_id, file, kind);
      setUploading(null);
      return url;
    } catch (err) {
      setUploading(null);
      const msg = err instanceof Error ? err.message : 'Upload failed';
      toast({ title: 'Upload Error', description: msg, variant: 'destructive' });
      return null;
    }
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast({ title: 'Invalid file', description: 'Avatar must be an image.', variant: 'destructive' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: 'File too large', description: 'Max 5MB for images.', variant: 'destructive' });
      return;
    }
    const url = await handleUpload(file, 'avatar');
    if (url) setAvatarUrl(url);
  }

  async function handleBannerChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast({ title: 'Invalid file', description: 'Banner must be an image.', variant: 'destructive' });
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast({ title: 'File too large', description: 'Max 8MB for banners.', variant: 'destructive' });
      return;
    }
    const url = await handleUpload(file, 'banner');
    if (url) setBannerUrl(url);
  }

  async function handleSongChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.mp3') && !lower.endsWith('.wav') && !lower.endsWith('.jr') && !lower.endsWith('.m4a') && !lower.endsWith('.ogg')) {
      toast({ title: 'Invalid file', description: 'Song must be mp3, wav, m4a, ogg, or jr.', variant: 'destructive' });
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      toast({ title: 'File too large', description: 'Max 15MB for songs.', variant: 'destructive' });
      return;
    }
    const url = await handleUpload(file, 'song');
    if (url) {
      setSongUrl(url);
      if (!songName) {
        const baseName = file.name.replace(/\.[^.]+$/, '');
        setSongName(baseName);
      }
    }
  }

  async function handleSave() {
    if (!profile) return;
    setSaving(true);
    const updates: Partial<Member> = {
      bio: bio.trim() || null,
      avatar_url: avatarUrl || null,
      banner_url: bannerUrl || null,
      profile_song_url: songUrl || null,
      profile_song_name: songName.trim() || null,
      name_font: nameAppearance.font,
      name_style: nameAppearance.style,
      name_gradient_from: nameAppearance.gradientFrom,
      name_gradient_to: nameAppearance.gradientTo,
    };
    const { error } = await supabase
      .from('members')
      .update(updates)
      .eq('user_id', profile.user_id);
    setSaving(false);
    if (error) {
      toast({ title: 'Save Error', description: 'Failed to save profile.', variant: 'destructive' });
      return;
    }
    await refreshProfile();
    toast({ title: 'Profile Updated', description: 'Your profile has been saved.' });
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gray-50 py-10 px-4">
      <div className="max-w-2xl mx-auto">
        <Link href={`/u/${profile.username}`} className="inline-flex items-center gap-2 text-sm font-bold text-primary uppercase tracking-wider hover:text-secondary mb-6">
          <ArrowLeft className="w-4 h-4" /> Back to Profile
        </Link>

        <div className="bg-white border-2 border-primary shadow-xl p-6 md:p-8 space-y-8">
          <div className="text-center border-b-2 border-primary/10 pb-6">
            <h1 className="text-3xl font-serif font-bold text-primary uppercase tracking-widest">Customize Profile</h1>
            <p className="text-muted-foreground text-sm mt-2 uppercase tracking-wider">Make your imperial page your own</p>
          </div>

          {/* Avatar */}
          <section>
            <h2 className="text-sm font-bold text-primary uppercase tracking-widest mb-3 flex items-center gap-2">
              <User className="w-4 h-4" /> Profile Picture
            </h2>
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-full border-2 border-secondary bg-primary/10 flex items-center justify-center overflow-hidden shrink-0">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-primary font-serif font-bold text-2xl">{profile.username.charAt(0).toUpperCase()}</span>
                )}
              </div>
              <div className="flex flex-col gap-2">
                <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => avatarInputRef.current?.click()}
                  disabled={uploading === 'avatar'}
                  className="border-2 border-primary text-primary hover:bg-primary/5"
                >
                  {uploading === 'avatar' ? 'Uploading...' : <><Upload className="w-4 h-4 mr-2" /> Upload</>}
                </Button>
                {avatarUrl && (
                  <button
                    onClick={() => setAvatarUrl('')}
                    className="text-xs text-red-600 hover:text-red-700 font-bold uppercase tracking-wider flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" /> Remove
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* Banner */}
          <section>
            <h2 className="text-sm font-bold text-primary uppercase tracking-widest mb-3 flex items-center gap-2">
              <ImageIcon className="w-4 h-4" /> Banner / Background
            </h2>
            <div className="relative w-full h-32 border-2 border-border overflow-hidden rounded-sm bg-gradient-to-br from-primary via-[#6b0000] to-[#3a0000]">
              {bannerUrl && <img src={bannerUrl} alt="" className="w-full h-full object-cover" />}
            </div>
            <div className="flex items-center gap-3 mt-3">
              <input ref={bannerInputRef} type="file" accept="image/*" className="hidden" onChange={handleBannerChange} />
              <Button
                type="button"
                variant="outline"
                onClick={() => bannerInputRef.current?.click()}
                disabled={uploading === 'banner'}
                className="border-2 border-primary text-primary hover:bg-primary/5"
              >
                {uploading === 'banner' ? 'Uploading...' : <><Upload className="w-4 h-4 mr-2" /> Upload Banner</>}
              </Button>
              {bannerUrl && (
                <button
                  onClick={() => setBannerUrl('')}
                  className="text-xs text-red-600 hover:text-red-700 font-bold uppercase tracking-wider flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" /> Remove
                </button>
              )}
            </div>
          </section>

          {/* Bio */}
          <section>
            <h2 className="text-sm font-bold text-primary uppercase tracking-widest mb-3">Biography</h2>
            <Textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Write something about yourself..."
              className="min-h-[120px] border-primary/30 focus-visible:ring-primary font-serif"
            />
          </section>

          {/* Profile song */}
          <section>
            <h2 className="text-sm font-bold text-primary uppercase tracking-widest mb-3 flex items-center gap-2">
              <Music className="w-4 h-4" /> Profile Anthem
            </h2>
            <p className="text-xs text-muted-foreground mb-3">
              This song auto-plays when someone visits your profile. Supported: mp3, wav, m4a, ogg, jr.
            </p>
            <input ref={songInputRef} type="file" accept=".mp3,.wav,.m4a,.ogg,.jr,audio/*" className="hidden" onChange={handleSongChange} />
            <div className="flex items-center gap-3 mb-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => songInputRef.current?.click()}
                disabled={uploading === 'song'}
                className="border-2 border-primary text-primary hover:bg-primary/5"
              >
                {uploading === 'song' ? 'Uploading...' : <><Upload className="w-4 h-4 mr-2" /> Upload Song</>}
              </Button>
              {songUrl && (
                <button
                  onClick={() => {
                    setSongUrl('');
                    setSongName('');
                  }}
                  className="text-xs text-red-600 hover:text-red-700 font-bold uppercase tracking-wider flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" /> Remove
                </button>
              )}
            </div>
            {songUrl && (
              <div className="space-y-2">
                <Input
                  value={songName}
                  onChange={(e) => setSongName(e.target.value)}
                  placeholder="Song display name"
                  className="border-primary/30 focus-visible:ring-primary"
                />
                <audio src={songUrl} controls className="w-full" />
              </div>
            )}
          </section>

          {/* Name style */}
          <section>
            <h2 className="text-sm font-bold text-primary uppercase tracking-widest mb-3">Name Style</h2>
            <p className="text-xs text-muted-foreground mb-4">
              Choose how your username appears across the roster, chat, and your profile.
            </p>
            <NameStylePicker
              name={profile.username}
              value={nameAppearance}
              onChange={setNameAppearance}
            />
          </section>

          {/* Save */}
          <div className="pt-4 border-t-2 border-primary/10 flex justify-end gap-3">
            <Link href={`/u/${profile.username}`}>
              <Button variant="outline" className="border-2 border-border">Cancel</Button>
            </Link>
            <Button
              onClick={handleSave}
              disabled={saving}
              className="bg-primary text-secondary hover:bg-primary/90 uppercase font-bold tracking-widest"
            >
              <Save className="w-4 h-4 mr-2" /> {saving ? 'Saving...' : 'Save Profile'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
