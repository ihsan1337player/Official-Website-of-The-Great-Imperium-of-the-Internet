import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase env vars. Need VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

// Rank tiers used across the app
export const RANKS = [
  'Group Recruit',
  'Group Specialist',
  'Group Sergeant',
  'Group Major Sergeant',
  'Group Commander',
  'Group General',
  'Group Vice Director',
  'Group Director',
  'Imperial Scribe',
  'Imperial Adept',
  'Imperial Praesaepe',
  'Imperial Major',
  'Imperial Operations Dominus',
  'Imperial Master Command',
  'Imperial High Senate',
  'Imperial Head of High Senate',
  'Imperator',
] as const;

export const HEAD_ADMIN_RANKS = new Set<string>([
  'Imperial High Senate',
  'Imperial Head of High Senate',
  'Imperator',
]);

export const EXECUTIVE_RANKS = new Set<string>([
  'Imperial Scribe',
  'Imperial Adept',
  'Imperial Praesaepe',
  'Imperial Major',
  'Imperial Operations Dominus',
  'Imperial Master Command',
]);

export function rankFlags(rank: string) {
  return {
    isHeadAdmin: HEAD_ADMIN_RANKS.has(rank),
    isAdmin: HEAD_ADMIN_RANKS.has(rank) || EXECUTIVE_RANKS.has(rank),
    isOwner: rank === 'Imperator',
  };
}

export type Member = {
  user_id: string;
  username: string;
  avatar_url: string | null;
  rank: string;
  is_admin: boolean;
  is_head_admin: boolean;
  is_banned: boolean;
  joined_at: string;
  bio: string | null;
  banner_url: string | null;
  profile_song_url: string | null;
  profile_song_name: string | null;
  name_font: string;
  name_style: string;
  name_gradient_from: string;
  name_gradient_to: string;
};

export type Announcement = {
  id: string;
  title: string;
  content: string;
  author_user_id: string | null;
  author_username: string;
  created_at: string;
};

export type Law = {
  id: string;
  numeral: string;
  content: string;
  display_order: number;
  created_at: string;
};

// Build a synthetic email so Supabase auth only needs a username + password.
export function usernameToEmail(username: string) {
  const clean = username.toLowerCase().replace(/[^a-z0-9._-]/g, '');
  return `${clean}@tgii.local`;
}

const BUCKET = 'profile-assets';

// Upload a profile asset (image or audio) to the user's folder in the bucket.
// Returns the public URL of the uploaded file.
export async function uploadProfileAsset(
  userId: string,
  file: File,
  kind: 'avatar' | 'banner' | 'song',
): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? 'bin';
  const path = `${userId}/${kind}-${Date.now()}.${ext}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { upsert: true });
  if (error) {
    throw new Error(`Upload failed: ${error.message}`);
  }
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

export function getPublicAssetUrl(path: string): string {
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
