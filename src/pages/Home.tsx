import { useEffect, useState } from 'react';
import { Link } from "wouter";
import { Pencil, Shield } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from '@/hooks/use-toast';
import { usePresenceHeartbeat, useSiteStats } from "@/lib/site-stats";
import {
  SITE_SECTION_LABELS,
  SITE_SECTIONS,
  loadSiteContent,
  saveSiteSection,
  type SiteContent,
  type SiteSection,
} from '@/lib/site-content';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

function Paragraphs({ text }: { text: string }) {
  const paragraphs = text.split(/\n{2,}/).filter((part) => part.trim().length > 0);
  if (paragraphs.length === 0) return null;
  return (
    <>
      {paragraphs.map((part, i) => (
        <p key={i} className={`text-base leading-8 text-foreground md:text-lg ${i < paragraphs.length - 1 ? 'mb-4' : ''}`}>
          {part}
        </p>
      ))}
    </>
  );
}

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="group rounded-2xl border border-border border-l-4 border-l-primary bg-white p-7 shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-lg md:p-10">
      <h2 className="mb-5 inline-block rounded-md bg-primary px-4 py-2 text-xl font-serif font-bold text-secondary md:text-2xl">{title}</h2>
      {children}
    </div>
  );
}

function ContentSection({
  section,
  content,
  canEdit,
  onEdit,
}: {
  section: SiteSection;
  content: string;
  canEdit: boolean;
  onEdit: (section: SiteSection) => void;
}) {
  return (
    <SectionCard title={SITE_SECTION_LABELS[section]}>
      <Paragraphs text={content} />
      {canEdit && (
        <button
          type="button"
          onClick={() => onEdit(section)}
          className="mt-4 inline-flex items-center gap-2 rounded-md border-2 border-primary px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-primary transition-colors hover:bg-primary/5"
        >
          <Pencil className="h-3.5 w-3.5" /> Edit text
        </button>
      )}
    </SectionCard>
  );
}

export default function Home() {
  const { user, profile } = useAuth();
  usePresenceHeartbeat(user?.id);
  const { stats, error: statsError } = useSiteStats();
  const { toast } = useToast();
  const [content, setContent] = useState<SiteContent | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [editing, setEditing] = useState<SiteSection | null>(null);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);

  const isHeadAdmin = profile?.is_head_admin ?? false;

  useEffect(() => {
    loadSiteContent()
      .then(setContent)
      .catch(() => setLoadFailed(true));
  }, []);

  function openEditor(section: SiteSection) {
    if (!content) return;
    setDraft(content[section]);
    setEditing(section);
  }

  async function handleSave() {
    if (!editing) return;
    setSaving(true);
    try {
      await saveSiteSection(editing, draft);
      setContent((current) => (current ? { ...current, [editing]: draft } : current));
      setEditing(null);
      toast({ title: 'Decree Updated', description: 'The front-page text has been saved.' });
    } catch {
      toast({ title: 'Save failed', description: 'The text could not be saved. Please try again.', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  }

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

          <div className="mx-auto mb-10 flex max-w-5xl flex-wrap items-end justify-center gap-5 md:gap-8">
            <div className="order-1 flex w-32 flex-col items-center gap-3 md:w-40">
              <img
                src="/Times_New_Roman_MT_3.png"
                alt="Department of Imperial Operations seal"
                className="h-32 w-32 object-contain drop-shadow-md transition-transform duration-300 hover:scale-105 md:h-40 md:w-40"
              />
              <p className="text-xs font-bold uppercase leading-5 tracking-wider text-primary md:text-sm">Department of Imperial Operations</p>
            </div>
            <div className="order-2 flex w-32 flex-col items-center gap-3 md:w-40">
              <img
                src="/Copy_of_Copy_of_Untitled_Design_2.png"
                alt="Department of Intelligence seal"
                className="h-32 w-32 object-contain drop-shadow-md transition-transform duration-300 hover:scale-105 md:h-40 md:w-40"
              />
              <p className="text-xs font-bold uppercase leading-5 tracking-wider text-primary md:text-sm">Department of Intelligence</p>
            </div>
            <div className="order-3 flex w-40 flex-col items-center gap-3 md:w-52">
              <img
                src="/Copy_of_Copy_of_Untitled_Design.png"
                alt="Department of the High Command seal"
                className="h-40 w-40 object-contain drop-shadow-xl transition-transform duration-300 hover:scale-105 md:h-52 md:w-52"
              />
              <p className="text-xs font-bold uppercase leading-5 tracking-wider text-[#b8860b] md:text-sm">Department of the High Command</p>
            </div>
            <div className="order-4 flex w-32 flex-col items-center gap-3 md:w-40">
              <img
                src="/Copy_of_Untitled_Design_2.png"
                alt="Department of Integrity seal"
                className="h-32 w-32 object-contain drop-shadow-md transition-transform duration-300 hover:scale-105 md:h-40 md:w-40"
              />
              <p className="text-xs font-bold uppercase leading-5 tracking-wider text-primary md:text-sm">Department of Integrity</p>
            </div>
          </div>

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
          {loadFailed ? (
            <div className="rounded-2xl border border-border bg-white p-10 text-center text-muted-foreground shadow-md">
              The front-page text could not be loaded right now.
            </div>
          ) : content === null ? (
            <div className="flex justify-center py-16">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : (
            <>
              <ContentSection section="who_are_we" content={content.who_are_we} canEdit={isHeadAdmin} onEdit={openEditor} />

              <SectionCard title="How do i join?">
                <Paragraphs text={content.how_do_i_join} />
                <div className="mb-6" />
                <div className="inline-flex rounded-lg border-2 border-secondary bg-primary px-6 py-3 text-xl font-serif font-bold text-secondary shadow-sm">
                  Seal: [TGII]
                </div>
                {isHeadAdmin && (
                  <div>
                    <button
                      type="button"
                      onClick={() => openEditor('how_do_i_join')}
                      className="mt-4 inline-flex items-center gap-2 rounded-md border-2 border-primary px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-primary transition-colors hover:bg-primary/5"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit text
                    </button>
                  </div>
                )}
              </SectionCard>

              <ContentSection section="what_if_no_group" content={content.what_if_no_group} canEdit={isHeadAdmin} onEdit={openEditor} />

              <div className="py-8 text-center md:py-12">
                <p className="mx-auto max-w-2xl text-lg font-serif italic leading-8 text-muted-foreground md:text-xl">
                  {content.closing_quote}
                </p>
                {isHeadAdmin && (
                  <button
                    type="button"
                    onClick={() => openEditor('closing_quote')}
                    className="mt-4 inline-flex items-center gap-2 rounded-md border-2 border-primary px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-primary transition-colors hover:bg-primary/5"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit text
                  </button>
                )}
              </div>
            </>
          )}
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

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-w-lg border-2 border-primary">
          <DialogHeader>
            <DialogTitle className="font-serif uppercase tracking-widest text-primary">
              Edit {editing ? SITE_SECTION_LABELS[editing] : ''}
            </DialogTitle>
            <DialogDescription>
              Leave a blank line between paragraphs. Changes appear on the front page immediately for everyone.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            className="min-h-[180px] border-primary/30 focus-visible:ring-primary"
          />
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => setEditing(null)}
              className="border-2 border-primary font-bold uppercase tracking-wider text-primary hover:bg-primary/5"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={saving || draft.trim().length === 0}
              onClick={handleSave}
              className="border-2 border-primary bg-primary font-bold uppercase tracking-wider text-secondary hover:bg-primary/90"
            >
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
