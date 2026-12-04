import { supabase } from '@/lib/supabase';

export const SITE_SECTIONS = ['who_are_we', 'how_do_i_join', 'what_if_no_group', 'closing_quote'] as const;

export type SiteSection = (typeof SITE_SECTIONS)[number];

export const SITE_SECTION_LABELS: Record<SiteSection, string> = {
  who_are_we: 'Who are we?',
  how_do_i_join: 'How do i join?',
  what_if_no_group: 'What if there isnt a group?',
  closing_quote: 'Closing quote',
};

export type SiteContent = Record<SiteSection, string>;

export async function loadSiteContent(): Promise<SiteContent> {
  const { data, error } = await supabase.from('site_content').select('section, content');
  if (error) throw error;
  const content = Object.fromEntries(SITE_SECTIONS.map((section) => [section, ''])) as SiteContent;
  for (const row of (data as { section: string; content: string }[]) ?? []) {
    if (SITE_SECTIONS.includes(row.section as SiteSection)) {
      content[row.section as SiteSection] = row.content;
    }
  }
  return content;
}

export async function saveSiteSection(section: SiteSection, content: string): Promise<void> {
  const { error } = await supabase
    .from('site_content')
    .update({ content, updated_at: new Date().toISOString() })
    .eq('section', section);
  if (error) throw error;
}
