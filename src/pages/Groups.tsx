import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { Search, Plus, Users } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/lib/supabase';
import { createGroup, searchGroups, uploadGroupIcon, type Group } from '@/lib/groups';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const NAME_MAX = 50;
const DESCRIPTION_MAX = 2000;

function GroupCard({ group }: { group: Group }) {
  return (
    <Link href={`/groups/${group.id}`} className="block">
      <div className="group rounded-2xl border border-border border-l-4 border-l-primary bg-white p-6 shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 border-secondary bg-primary/10">
            {group.icon_url ? (
              <img src={group.icon_url} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Users className="h-6 w-6 text-primary/50" />
              </div>
            )}
          </div>
          <div className="min-w-0">
            <h3 className="truncate font-serif text-xl font-bold text-primary group-hover:text-secondary transition-colors">
              {group.name}
            </h3>
            <p className="truncate text-sm text-muted-foreground">{group.description}</p>
          </div>
        </div>
      </div>
    </Link>
  );
}

export default function Groups() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [query, setQuery] = useState('');
  const [groups, setGroups] = useState<Group[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [iconFile, setIconFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function refresh(search: string) {
    try {
      setGroups(await searchGroups(search));
      setLoadFailed(false);
    } catch {
      setLoadFailed(true);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => void refresh(query), 250);
    return () => clearTimeout(timer);
  }, [query]);

  async function handleCreate() {
    if (!user) return;
    setSubmitting(true);
    try {
      const groupId = await createGroup({
        name: name.trim(),
        description: description.trim(),
        icon_url: null,
        link_url: linkUrl.trim() || null,
      });
      if (iconFile) {
        try {
          const iconUrl = await uploadGroupIcon(groupId, iconFile);
          const { error: iconError } = await supabase
            .from('groups')
            .update({ icon_url: iconUrl })
            .eq('id', groupId);
          if (iconError) throw iconError;
        } catch {
          toast({ title: 'Icon not uploaded', description: 'The group was created, but the icon could not be saved.', variant: 'destructive' });
        }
      }
      setCreateOpen(false);
      setName('');
      setDescription('');
      setLinkUrl('');
      setIconFile(null);
      toast({ title: 'Group Founded', description: 'Your group has been created.' });
      void refresh(query);
    } catch {
      toast({ title: 'Group not created', description: 'Check that the name is unique and try again.', variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  }

  const canCreate = !!user && name.trim().length > 0 && name.trim().length <= NAME_MAX && description.trim().length > 0 && description.trim().length <= DESCRIPTION_MAX && !submitting;

  return (
    <div className="min-h-[calc(100vh-4.5rem)] bg-gray-50/50 px-4 py-8 md:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 border-b-4 border-primary pb-6 text-center md:text-left">
          <h1 className="text-4xl font-serif font-bold text-primary uppercase tracking-widest md:text-5xl">Groups</h1>
          <p className="mt-3 font-bold uppercase tracking-wider text-muted-foreground">Official groups for every game and platform</p>
        </div>

        <div className="mb-8 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search groups by name..."
              className="w-full rounded-lg border-2 border-border bg-white py-2.5 pl-10 pr-4 text-sm font-medium text-foreground outline-none transition-colors focus:border-primary"
            />
          </div>
          {user && (
            <Button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="border-2 border-primary bg-primary font-bold uppercase tracking-wider text-secondary hover:bg-primary/90"
            >
              <Plus className="mr-2 h-4 w-4" /> Create Group
            </Button>
          )}
        </div>

        {loadFailed ? (
          <div className="rounded-2xl border border-border bg-white p-10 text-center text-muted-foreground shadow-md">
            Groups could not be loaded right now.
          </div>
        ) : groups === null ? (
          <div className="flex justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        ) : groups.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-primary/30 bg-white p-16 text-center shadow-sm">
            <Users className="mx-auto mb-4 h-12 w-12 text-primary/20" />
            <h3 className="font-serif text-2xl font-bold text-primary">No Groups Found</h3>
            <p className="mt-2 text-muted-foreground">
              {query.trim() ? 'No groups match your search.' : 'Be the first to found a group for your game.'}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {groups.map((group) => (
              <GroupCard key={group.id} group={group} />
            ))}
          </div>
        )}
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg border-2 border-primary">
          <DialogHeader>
            <DialogTitle className="font-serif uppercase tracking-widest text-primary">Found a Group</DialogTitle>
            <DialogDescription>
              Create a group for your game or platform. You will be its Owner.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label htmlFor="group-name" className="text-xs font-bold uppercase tracking-widest text-primary">Group name</label>
              <Input
                id="group-name"
                value={name}
                maxLength={NAME_MAX}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. TGII Frontlines"
                className="mt-1 border-primary/30 focus-visible:ring-primary"
              />
            </div>
            <div>
              <label htmlFor="group-desc" className="text-xs font-bold uppercase tracking-widest text-primary">Description</label>
              <Textarea
                id="group-desc"
                value={description}
                maxLength={DESCRIPTION_MAX}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="What is this group about?"
                className="mt-1 min-h-[100px] border-primary/30 focus-visible:ring-primary"
              />
            </div>
            <div>
              <label htmlFor="group-link" className="text-xs font-bold uppercase tracking-widest text-primary">Group link (optional)</label>
              <Input
                id="group-link"
                value={linkUrl}
                onChange={(event) => setLinkUrl(event.target.value)}
                placeholder="e.g. a Roblox group URL"
                className="mt-1 border-primary/30 focus-visible:ring-primary"
              />
            </div>
            <div>
              <label htmlFor="group-icon" className="text-xs font-bold uppercase tracking-widest text-primary">Group icon (optional)</label>
              <Input
                id="group-icon"
                type="file"
                accept="image/*"
                onChange={(event) => setIconFile(event.target.files?.[0] ?? null)}
                className="mt-1 border-primary/30"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={() => setCreateOpen(false)}
              className="border-2 border-primary font-bold uppercase tracking-wider text-primary hover:bg-primary/5"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!canCreate}
              onClick={handleCreate}
              className="border-2 border-primary bg-primary font-bold uppercase tracking-wider text-secondary hover:bg-primary/90"
            >
              {submitting ? 'Creating...' : 'Create Group'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
