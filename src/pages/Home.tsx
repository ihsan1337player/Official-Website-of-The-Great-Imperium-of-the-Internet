import { Link } from "wouter";
import { Shield } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { usePresenceHeartbeat, useSiteStats } from "@/lib/site-stats";

export default function Home() {
  const { user } = useAuth();
  usePresenceHeartbeat(user?.id);
  const { stats, error: statsError } = useSiteStats();

  return (
    <div className="flex min-h-[calc(100vh-4.5rem)] flex-col">
      {/* Header/Hero */}
      <section className="relative overflow-hidden border-b border-border bg-white px-4 py-20 text-center shadow-sm md:py-28">
        <div className="relative mx-auto max-w-5xl">
          <div className="mx-auto mb-8 flex h-48 w-full max-w-[28rem] items-center justify-center overflow-hidden rounded-2xl border-4 border-secondary bg-primary shadow-xl md:h-56">
            <img
              src="/Crimson_Roman.png"
              alt="The Imperium's official flag"
              className="h-full w-full object-cover"
            />
          </div>
          <p className="mb-5 text-xs font-bold uppercase tracking-[0.35em] text-muted-foreground">The Imperiums Official Flag</p>
          <h1 className="mx-auto mb-8 max-w-4xl text-4xl font-serif font-bold leading-[1.08] tracking-tight text-primary md:text-6xl">
            Welcome to the official site for The Great Imperium of the Internet
          </h1>
          <Link
            href="/hub"
            className="inline-flex items-center rounded-lg border-2 border-secondary bg-primary px-9 py-4 text-lg font-serif font-bold uppercase tracking-[0.18em] text-secondary shadow-lg transition-all duration-300 hover:-translate-y-1 hover:bg-secondary hover:text-primary hover:shadow-xl md:px-11 md:py-5 md:text-xl"
          >
            Join Main Hub
          </Link>

          <div className="mt-10 flex items-center justify-center gap-4">
            {statsError ? (
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-muted-foreground">
                Member stats unavailable
              </p>
            ) : stats === null ? (
              <div className="flex items-center gap-8">
                <div className="h-12 w-28 animate-pulse rounded-md bg-muted" />
                <div className="h-12 w-28 animate-pulse rounded-md bg-muted" />
              </div>
            ) : (
              <>
                <div className="min-w-32 rounded-lg border-2 border-secondary bg-primary px-6 py-3 shadow-md">
                  <p className="text-2xl font-serif font-bold text-secondary">{stats.totalMembers}</p>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-secondary/80">Registered members</p>
                </div>
                <div className="relative min-w-32 rounded-lg border-2 border-secondary bg-primary px-6 py-3 shadow-md">
                  <span className="absolute right-2 top-2 inline-block h-2 w-2 rounded-full bg-green-400" />
                  <p className="text-2xl font-serif font-bold text-secondary">{stats.onlineMembers}</p>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-secondary/80">Online now</p>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="flex-grow bg-gradient-to-b from-[#f7f4ec] to-white px-4 py-16 md:py-24">
        <div className="mx-auto max-w-5xl space-y-8 md:space-y-10">
          
          <div className="group rounded-2xl border border-border border-l-4 border-l-primary bg-white p-7 shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-lg md:p-10">
            <h2 className="mb-5 inline-block rounded-md bg-primary px-4 py-2 text-xl font-serif font-bold text-secondary md:text-2xl">Who are we?</h2>
            <p className="text-base leading-8 text-foreground md:text-lg">
              We are an internet clan/organization whose purpose is to govern and keep the internet in check. We are especially against furries and woke content directed toward minors.
            </p>
          </div>

          <div className="group rounded-2xl border border-border border-l-4 border-l-primary bg-white p-7 shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-lg md:p-10">
            <h2 className="mb-5 inline-block rounded-md bg-primary px-4 py-2 text-xl font-serif font-bold text-secondary md:text-2xl">How do i join?</h2>
            <p className="mb-4 text-base leading-8 text-foreground md:text-lg">
              To join and climb the ranks in TGII, you simply just need to join the main hub on the website and then search for a group within your game/platform that has the official TGII seal in its title or anywhere inside the group.
            </p>
            <p className="mb-6 text-base leading-8 text-foreground md:text-lg">
              Once you joined, its required to check the site daily for <Link href="/announcements" className="text-primary font-bold hover:underline hover:text-secondary transition-colors">announcements</Link>. You do not need discord or any social media to join, all you need is the game.
            </p>
            <div className="inline-flex rounded-lg border-2 border-secondary bg-primary px-6 py-3 text-xl font-serif font-bold text-secondary shadow-sm">
              Seal: [TGII]
            </div>
          </div>

          <div className="group rounded-2xl border border-border border-l-4 border-l-primary bg-white p-7 shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-lg md:p-10">
            <h2 className="mb-5 inline-block rounded-md bg-primary px-4 py-2 text-xl font-serif font-bold text-secondary md:text-2xl">What if there isnt a group?</h2>
            <p className="mb-4 text-base leading-8 text-foreground md:text-lg">
              If there isnt any kind of organized group in your game, you will need to create your own. If you make a group, you will automatically be appointed <strong className="text-primary">Group Director</strong>.
            </p>
            <p className="mb-4 text-base leading-8 text-foreground md:text-lg">
              For your group to be officially recognized, You need to insert the seal: <strong className="text-primary">[TGII]</strong>. Any member of any rank can make a new group. Every official group must follow TGIIs beliefs and in group <Link href="/rank-structure" className="text-primary font-bold hover:underline hover:text-secondary transition-colors">rank structure</Link>.
            </p>
            <p className="text-base leading-8 text-foreground md:text-lg">
              Groups can make special units like special forces or other non standard units.
            </p>
          </div>
          
          <div className="py-8 text-center md:py-12">
            <p className="mx-auto max-w-2xl text-lg font-serif italic leading-8 text-muted-foreground md:text-xl">
              "so ye gl to ur journey and uh have fun ig trolling furries or smth"
            </p>
          </div>
        </div>
      </section>

      {/* Footer / Leadership */}
      <footer className="relative overflow-hidden border-t-8 border-secondary bg-primary px-4 py-20 text-primary-foreground md:py-24">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,0,0,0.2)_0,transparent_70%)]"></div>
        <div className="relative z-10 mx-auto max-w-5xl text-center">
          <h3 className="mb-10 inline-block border-b-2 border-secondary/50 pb-4 text-3xl font-serif font-bold uppercase tracking-[0.16em] text-secondary md:text-4xl">Imperial Leadership</h3>
          
          <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-secondary/30 bg-black/25 p-8 shadow-xl backdrop-blur-sm transition-transform duration-300 hover:-translate-y-1">
              <div className="mx-auto mb-6 h-48 w-48 rounded-sm border-2 border-secondary shadow-lg bg-gradient-to-br from-primary to-[#3a0000] flex items-center justify-center">
                <Shield className="w-20 h-20 text-secondary/40" />
              </div>
              <h4 className="text-2xl font-bold text-white mb-2">kzannn</h4>
              <p className="text-secondary font-serif mb-6 uppercase tracking-wider text-sm font-bold">Imperial Head of High Senate</p>
              <div className="flex flex-wrap justify-center gap-3 text-sm text-primary-foreground/90 font-mono">
                <span className="bg-black/50 px-4 py-2 rounded-sm border border-secondary/10">kzannn@roblox.com</span>
                <span className="bg-black/50 px-4 py-2 rounded-sm border border-secondary/10">kzannn123@youtube.com</span>
              </div>
            </div>

            <div className="rounded-2xl border border-secondary/30 bg-black/25 p-8 shadow-xl backdrop-blur-sm transition-transform duration-300 hover:-translate-y-1">
              <div className="mb-6 flex flex-wrap items-center justify-center gap-4">
                <div className="h-32 w-32 rounded-sm border-2 border-secondary shadow-lg bg-gradient-to-br from-primary to-[#3a0000] flex items-center justify-center">
                  <Shield className="w-14 h-14 text-secondary/40" />
                </div>
                <div className="h-32 w-32 rounded-sm border-2 border-secondary shadow-lg bg-gradient-to-br from-secondary/80 to-secondary/40 flex items-center justify-center">
                  <Shield className="w-14 h-14 text-primary/40" />
                </div>
              </div>
              <h4 className="text-2xl font-bold text-white mb-2">ihsan1337player</h4>
              <p className="text-secondary font-serif mb-6 uppercase tracking-wider text-sm font-bold">Imperator</p>
              <div className="flex flex-wrap justify-center gap-3 text-sm text-primary-foreground/90 font-mono">
                <span className="bg-black/50 px-4 py-2 rounded-sm border border-secondary/10">ihsan1337player@steam</span>
                <span className="bg-black/50 px-4 py-2 rounded-sm border border-secondary/10">ihsan1337player@geometrydash</span>
                <span className="bg-black/50 px-4 py-2 rounded-sm border border-secondary/10">ihsaniffan@roblox.com</span>
                <span className="bg-black/50 px-4 py-2 rounded-sm border border-secondary/10">ihsan1337player@reddit.com</span>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
