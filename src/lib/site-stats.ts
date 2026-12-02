import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export type SiteStats = {
  totalMembers: number;
  onlineMembers: number;
};

const HEARTBEAT_INTERVAL_MS = 2 * 60 * 1000; // 2 minutes; online = seen within 5 minutes

export async function fetchSiteStats(): Promise<SiteStats> {
  const { data, error } = await supabase.rpc('get_site_stats');
  if (error) throw error;
  const row = (data as { total_members: number | string; online_members: number | string }[] | null)?.[0];
  if (!row) throw new Error('No stats returned');
  return {
    totalMembers: Number(row.total_members),
    onlineMembers: Number(row.online_members),
  };
}

// Records the signed-in member as active, then repeats on an interval.
// Used for the "members online" count on the landing page.
export function usePresenceHeartbeat(userId: string | undefined) {
  useEffect(() => {
    if (!userId) return;

    async function beat() {
      const { error } = await supabase
        .from('members')
        .update({ last_seen_at: new Date().toISOString() })
        .eq('user_id', userId);
      if (error) console.error('Presence update failed', error.message);
    }

    void beat();
    const timer = setInterval(() => void beat(), HEARTBEAT_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [userId]);
}

export function useSiteStats(): { stats: SiteStats | null; error: boolean } {
  const [stats, setStats] = useState<SiteStats | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function load() {
      try {
        const next = await fetchSiteStats();
        if (mounted) {
          setStats(next);
          setError(false);
        }
      } catch {
        if (mounted) setError(true);
      }
    }

    void load();
    const timer = setInterval(() => void load(), 60_000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, []);

  return { stats, error };
}
