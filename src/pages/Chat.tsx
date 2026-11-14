import { useState } from 'react';
import { Link } from 'wouter';
import { useAuth } from '@/hooks/use-auth';
import { MemberChat } from '@/components/MemberChat';
import { MessagesPanel } from '@/components/MessagesPanel';
import { Button } from '@/components/ui/button';

type ChatView = 'channels' | 'messages';

const VIEWS: { value: ChatView; label: string }[] = [
  { value: 'channels', label: 'Channels' },
  { value: 'messages', label: 'Friends & Groups' },
];

export default function Chat() {
  const { user } = useAuth();
  const [view, setView] = useState<ChatView>('channels');

  return (
    <div className="min-h-[calc(100vh-4.5rem)] bg-gray-50/50 px-4 py-8 md:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-10 border-b-4 border-primary pb-6 text-center md:text-left">
          <h1 className="text-4xl md:text-5xl font-serif font-bold text-primary uppercase tracking-widest">Imperial Chat</h1>
          <p className="text-muted-foreground font-bold tracking-wider uppercase mt-3">Member Channels</p>
        </div>

        {user ? (
          <>
            <div role="tablist" aria-label="Chat views" className="mb-6 flex gap-2">
              {VIEWS.map((option) => {
                const isActive = option.value === view;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setView(option.value)}
                    className={`border-2 px-5 py-2 text-sm font-bold uppercase tracking-wider transition-colors ${
                      isActive
                        ? 'border-primary bg-primary text-secondary'
                        : 'border-primary bg-white text-primary hover:bg-primary/5'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            {view === 'channels' ? <MemberChat /> : <MessagesPanel meId={user.id} />}
          </>
        ) : (
          <div className="bg-white border-2 border-primary shadow-md p-10 text-center">
            <p className="font-serif text-xl text-primary mb-6">Sign in to join the conversation.</p>
            <Link href="/sign-in">
              <Button className="bg-primary text-secondary hover:bg-primary/90 uppercase font-bold tracking-widest">Sign In</Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
