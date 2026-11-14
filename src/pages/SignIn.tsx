import { useState } from 'react';
import { Link } from 'wouter';
import { supabase, usernameToEmail } from '@/lib/supabase';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function SignInPage() {
  const { toast } = useToast();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!username.trim() || !password) return;
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: usernameToEmail(username.trim()),
      password,
    });
    setLoading(false);
    if (error) {
      toast({
        title: 'Sign In Failed',
        description: 'Invalid username or password.',
        variant: 'destructive',
      });
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-serif font-bold text-[#8B0000] uppercase tracking-widest">[ TGII ]</h1>
          <p className="text-[#6b2222] text-sm mt-1 uppercase tracking-wider">Imperial Sign In</p>
        </div>
        <form onSubmit={handleSubmit} className="bg-white border-4 border-[#8B0000] p-8 shadow-2xl space-y-6">
          <div className="space-y-2">
            <label className="text-[#8B0000] font-semibold uppercase tracking-wider text-xs block">Username</label>
            <Input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
              className="border-2 border-[#8B0000] bg-[#fff8f0] text-[#1a0000] focus-visible:ring-[#8B0000]"
              autoComplete="username"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-[#8B0000] font-semibold uppercase tracking-wider text-xs block">Password</label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="border-2 border-[#8B0000] bg-[#fff8f0] text-[#1a0000] focus-visible:ring-[#8B0000]"
              autoComplete="current-password"
              required
            />
          </div>
          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-[#8B0000] text-[#F5C518] hover:bg-[#6b0000] font-bold uppercase tracking-widest border-2 border-[#F5C518]"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </Button>
          <p className="text-center text-sm text-[#6b2222]">
            No account?{' '}
            <Link href="/sign-up" className="text-[#8B0000] font-bold hover:text-[#F5C518]">Join the Imperium</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
