import { useState } from 'react';
import { Link } from 'wouter';
import { supabase, usernameToEmail, RANKS, rankFlags } from '@/lib/supabase';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const BANNED_USERNAME_RE = /[^a-zA-Z0-9._-]/;

export function SignUpPage() {
  const { toast } = useToast();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = username.trim();

    if (trimmed.length < 3) {
      toast({ title: 'Username too short', description: 'At least 3 characters.', variant: 'destructive' });
      return;
    }
    if (BANNED_USERNAME_RE.test(trimmed)) {
      toast({ title: 'Invalid username', description: 'Only letters, numbers, dots, dashes, underscores.', variant: 'destructive' });
      return;
    }
    if (password.length < 6) {
      toast({ title: 'Password too short', description: 'At least 6 characters.', variant: 'destructive' });
      return;
    }
    if (password !== confirmPassword) {
      toast({ title: 'Passwords do not match', variant: 'destructive' });
      return;
    }
    const trimmedEmail = email.trim();
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      toast({ title: 'Invalid email', description: 'Enter a valid email or leave it blank.', variant: 'destructive' });
      return;
    }

    setLoading(true);
    // If the user provides an email, use it for auth so they can recover the account.
    // Otherwise generate a synthetic internal email so only username + password are needed.
    const authEmail = trimmedEmail ? trimmedEmail : usernameToEmail(trimmed);
    const { data, error } = await supabase.auth.signUp({ email: authEmail, password });
    if (error) {
      setLoading(false);
      toast({ title: 'Sign Up Failed', description: error.message, variant: 'destructive' });
      return;
    }

    // Create the member row with default rank
    const userId = data.user?.id;
    if (userId) {
      const defaultRank = RANKS[0]; // Group Recruit
      const flags = rankFlags(defaultRank);
      const { error: insertError } = await supabase.from('members').insert({
        user_id: userId,
        username: trimmed,
        rank: defaultRank,
        is_admin: flags.isAdmin,
        is_head_admin: flags.isHeadAdmin,
        is_banned: false,
      });
      if (insertError) {
        setLoading(false);
        toast({ title: 'Profile Error', description: 'Account created but profile setup failed. Try signing in.', variant: 'destructive' });
        return;
      }
    }
    setLoading(false);
    toast({ title: 'Welcome to the Imperium', description: 'Your account has been created.' });
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-serif font-bold text-[#8B0000] uppercase tracking-widest">[ TGII ]</h1>
          <p className="text-[#6b2222] text-sm mt-1 uppercase tracking-wider">Join the Imperial Registry</p>
        </div>
        <form onSubmit={handleSubmit} className="bg-white border-4 border-[#8B0000] p-8 shadow-2xl space-y-6">
          <div className="space-y-2">
            <label className="text-[#8B0000] font-semibold uppercase tracking-wider text-xs block">Username</label>
            <Input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Choose a username (3+ chars)"
              className="border-2 border-[#8B0000] bg-[#fff8f0] text-[#1a0000] focus-visible:ring-[#8B0000]"
              autoComplete="username"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-[#8B0000] font-semibold uppercase tracking-wider text-xs block">
              Email <span className="text-muted-foreground normal-case font-normal">(optional)</span>
            </label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Leave blank to skip"
              className="border-2 border-[#8B0000] bg-[#fff8f0] text-[#1a0000] focus-visible:ring-[#8B0000]"
              autoComplete="email"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[#8B0000] font-semibold uppercase tracking-wider text-xs block">Password</label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="border-2 border-[#8B0000] bg-[#fff8f0] text-[#1a0000] focus-visible:ring-[#8B0000]"
              autoComplete="new-password"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-[#8B0000] font-semibold uppercase tracking-wider text-xs block">Confirm Password</label>
            <Input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className="border-2 border-[#8B0000] bg-[#fff8f0] text-[#1a0000] focus-visible:ring-[#8B0000]"
              autoComplete="new-password"
              required
            />
          </div>
          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-[#8B0000] text-[#F5C518] hover:bg-[#6b0000] font-bold uppercase tracking-widest border-2 border-[#F5C518]"
          >
            {loading ? 'Creating account...' : 'Join the Imperium'}
          </Button>
          <p className="text-center text-sm text-[#6b2222]">
            Already a member?{' '}
            <Link href="/sign-in" className="text-[#8B0000] font-bold hover:text-[#F5C518]">Sign In</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
