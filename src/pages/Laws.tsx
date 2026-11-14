import { useEffect, useState } from 'react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { ChevronDown, ChevronUp, Trash2, Edit2, X, Check } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/use-auth';
import { supabase, type Law } from '@/lib/supabase';

const lawSchema = z.object({
  numeral: z.string().min(1, 'Numeral is required'),
  content: z.string().min(1, 'Content is required'),
  displayOrder: z.coerce.number().int().min(1),
});

export default function Laws() {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const { profile } = useAuth();
  const { toast } = useToast();
  const [laws, setLaws] = useState<Law[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const isHeadAdmin = profile?.is_head_admin ?? false;

  async function loadLaws() {
    setIsLoading(true);
    const { data, error } = await supabase
      .from('laws')
      .select('*')
      .order('display_order', { ascending: true });
    if (error) {
      toast({ title: 'Error', description: 'Failed to load laws.', variant: 'destructive' });
    }
    setLaws((data as Law[]) ?? []);
    setIsLoading(false);
  }

  useEffect(() => {
    loadLaws();
  }, []);

  const form = useForm<z.infer<typeof lawSchema>>({
    resolver: zodResolver(lawSchema),
    defaultValues: { numeral: '', content: '', displayOrder: (laws?.length || 0) + 1 },
  });

  async function onSubmit(values: z.infer<typeof lawSchema>) {
    setCreating(true);
    const { error } = await supabase.from('laws').insert({
      numeral: values.numeral,
      content: values.content,
      display_order: values.displayOrder,
    });
    setCreating(false);
    if (error) {
      toast({ title: 'Error', description: 'Failed to enact law.', variant: 'destructive' });
      return;
    }
    setIsFormOpen(false);
    form.reset();
    toast({ title: 'Law Enacted', description: 'The new decree has been established.' });
    loadLaws();
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gray-50 py-16 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-serif font-bold text-secondary bg-primary inline-block px-8 py-4 border-4 border-secondary shadow-xl uppercase tracking-widest">
            Laws
          </h1>
          <p className="mt-8 text-primary uppercase tracking-widest text-sm font-bold bg-secondary/20 inline-block px-4 py-2 rounded-sm border border-secondary/50">
            The Immutable Decrees of the Imperium
          </p>
        </div>

        <div className="space-y-6">
          {isLoading ? (
            <div className="space-y-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white p-6 md:p-8 border-l-8 border-primary/30 shadow-sm flex items-center gap-6">
                  <Skeleton className="h-16 w-16" />
                  <Skeleton className="h-6 w-full" />
                </div>
              ))}
            </div>
          ) : laws.length > 0 ? (
            laws.map((law) => <LawCard key={law.id} law={law} isHeadAdmin={isHeadAdmin} onChanged={loadLaws} />)
          ) : (
            <div className="text-center p-12 bg-white border-2 border-dashed border-border text-muted-foreground font-serif">
              No laws have been recorded in the Imperial Archives yet.
            </div>
          )}
        </div>

        {isHeadAdmin && (
          <div className="mt-16 bg-white border-2 border-primary shadow-md">
            <button
              onClick={() => {
                setIsFormOpen(!isFormOpen);
                if (!isFormOpen) {
                  form.setValue('displayOrder', (laws?.length || 0) + 1);
                }
              }}
              className="w-full flex items-center justify-between p-4 bg-primary/5 text-primary hover:bg-primary/10 transition-colors font-bold uppercase tracking-wider"
            >
              <span>Add New Law</span>
              {isFormOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </button>

            {isFormOpen && (
              <div className="p-6 border-t-2 border-primary/20">
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="numeral"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="font-bold text-primary uppercase text-xs tracking-wider">Roman Numeral</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g. VII" className="border-primary/30 focus-visible:ring-primary" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="displayOrder"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="font-bold text-primary uppercase text-xs tracking-wider">Order</FormLabel>
                            <FormControl>
                              <Input type="number" min="1" className="border-primary/30 focus-visible:ring-primary" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={form.control}
                      name="content"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="font-bold text-primary uppercase text-xs tracking-wider">Law Content</FormLabel>
                          <FormControl>
                            <Textarea placeholder="State the immutable law..." className="border-primary/30 focus-visible:ring-primary" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button type="submit" disabled={creating} className="w-full bg-primary text-secondary hover:bg-primary/90 uppercase font-bold tracking-widest">
                      {creating ? 'Enacting...' : 'Enact Law'}
                    </Button>
                  </form>
                </Form>
              </div>
            )}
          </div>
        )}

        <div className="mt-16 text-center text-muted-foreground font-serif italic border-t border-border pt-8">
          Violation of these decrees may result in immediate expulsion from the Imperium.
        </div>
      </div>
    </div>
  );
}

function LawCard({ law, isHeadAdmin, onChanged }: { law: Law; isHeadAdmin: boolean; onChanged: () => void }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editNumeral, setEditNumeral] = useState(law.numeral);
  const [editContent, setEditContent] = useState(law.content);
  const [editOrder, setEditOrder] = useState(law.display_order.toString());
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleSave() {
    setSaving(true);
    const { error } = await supabase
      .from('laws')
      .update({
        numeral: editNumeral,
        content: editContent,
        display_order: parseInt(editOrder, 10),
      })
      .eq('id', law.id);
    setSaving(false);
    if (error) {
      toast({ title: 'Error', description: 'Failed to update law.', variant: 'destructive' });
      return;
    }
    setIsEditing(false);
    toast({ title: 'Law Amended', description: 'The decree has been updated.' });
    onChanged();
  }

  async function handleDelete() {
    setDeleting(true);
    const { error } = await supabase.from('laws').delete().eq('id', law.id);
    setDeleting(false);
    if (error) {
      toast({ title: 'Error', description: 'Failed to remove law.', variant: 'destructive' });
      return;
    }
    toast({ title: 'Law Abolished', description: 'The decree has been removed.' });
    onChanged();
  }

  if (isEditing) {
    return (
      <div className="bg-white p-6 md:p-8 border-l-8 border-secondary shadow-md relative overflow-hidden">
        <div className="space-y-4 relative z-10">
          <div className="flex gap-4">
            <div className="w-24">
              <label className="text-xs font-bold text-primary uppercase tracking-wider mb-1 block">Numeral</label>
              <Input value={editNumeral} onChange={(e) => setEditNumeral(e.target.value)} className="font-serif font-bold text-xl border-secondary focus-visible:ring-secondary text-center" />
            </div>
            <div className="w-24">
              <label className="text-xs font-bold text-primary uppercase tracking-wider mb-1 block">Order</label>
              <Input type="number" value={editOrder} onChange={(e) => setEditOrder(e.target.value)} className="border-secondary focus-visible:ring-secondary text-center" />
            </div>
          </div>
          <div>
            <label className="text-xs font-bold text-primary uppercase tracking-wider mb-1 block">Content</label>
            <Textarea value={editContent} onChange={(e) => setEditContent(e.target.value)} className="font-serif font-medium text-lg border-secondary focus-visible:ring-secondary min-h-[100px]" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => {
                setIsEditing(false);
                setEditNumeral(law.numeral);
                setEditContent(law.content);
                setEditOrder(law.display_order.toString());
              }}
              disabled={saving}
            >
              <X className="w-4 h-4 mr-2" /> Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving} className="bg-primary text-secondary hover:bg-primary/90">
              <Check className="w-4 h-4 mr-2" /> {saving ? 'Saving...' : 'Save Law'}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 md:p-8 border-l-8 border-primary shadow-md flex items-center gap-6 md:gap-8 transform transition-transform hover:-translate-y-1 hover:shadow-lg relative overflow-hidden group">
      <div className="absolute top-0 right-0 w-32 h-32 bg-secondary/5 transform rotate-45 translate-x-16 -translate-y-16 pointer-events-none"></div>

      {isHeadAdmin && (
        <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-20">
          <button onClick={() => setIsEditing(true)} className="p-2 text-muted-foreground hover:text-primary transition-colors bg-white shadow-sm border border-border rounded-sm" title="Edit Law">
            <Edit2 className="w-4 h-4" />
          </button>
          <DeleteButton onDelete={handleDelete} isDeleting={deleting} />
        </div>
      )}

      <span className="text-5xl md:text-6xl font-serif font-bold text-secondary select-none border-r-2 border-secondary/40 pr-6 md:pr-8 min-w-[80px] text-center">
        {law.numeral}
      </span>
      <p className="text-xl md:text-2xl text-foreground font-serif font-medium relative z-10 leading-snug">
        {law.content}
      </p>
    </div>
  );
}

function DeleteButton({ onDelete, isDeleting }: { onDelete: () => void; isDeleting: boolean }) {
  const [confirming, setConfirming] = useState(false);

  if (confirming) {
    return (
      <div className="flex items-center gap-2 bg-red-50 p-1 border border-red-200 rounded-sm shadow-sm">
        <span className="text-xs font-bold text-red-700 uppercase px-1">Confirm?</span>
        <button onClick={onDelete} disabled={isDeleting} className="text-xs bg-red-600 text-white px-2 py-1 font-bold hover:bg-red-700 disabled:opacity-50">
          Yes
        </button>
        <button onClick={() => setConfirming(false)} disabled={isDeleting} className="text-xs bg-white text-gray-700 border px-2 py-1 font-bold hover:bg-gray-100 disabled:opacity-50">
          No
        </button>
      </div>
    );
  }

  return (
    <button onClick={() => setConfirming(true)} className="p-2 text-muted-foreground hover:text-red-600 transition-colors bg-white shadow-sm border border-border rounded-sm" title="Abolish Law">
      <Trash2 className="w-4 h-4" />
    </button>
  );
}
