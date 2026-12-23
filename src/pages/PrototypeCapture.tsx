import { useState } from 'react';
import { motion } from 'framer-motion';
import { useSearchParams } from 'react-router-dom';
import { LayoutGrid, List, LogOut, Search, Settings, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FilterBar } from '@/components/brain/FilterBar';
import { kindsIn } from '@/components/brain/content';
import { CapturePanel, type CaptureVariant } from '@/components/proto/CapturePanel';
import { SaveCard, type CardVariant } from '@/components/proto/SaveCard';
import type { CaptureServices } from '@/hooks/useCapture';
import { SAMPLE_READ, SAMPLE_SAVES } from '@/components/proto/samples';
import { Seg } from '@/components/proto/Chrome';
import type { Content, ExtractedMetadata } from '@/lib/api';

/**
 * Development only: the capture panel, growing from the + button, in three drawings, over a copy of
 * the brain page's layout (its own classes) with the button in its real corner.
 * /prototype/capture?v=corner|bar|card&card=matted|wide|whole|bare
 * Reading a link takes 1.1 s here and saving 0.7 s; nothing is sent anywhere. A link with "fail" in
 * it makes the reader fail, and one with "x.com" comes back without a picture.
 */
const wait = (ms: number) => new Promise((done) => window.setTimeout(done, ms));
const services: CaptureServices = {
  getToken: () => 'prototype',
  extract: async (payload) => {
    await wait(1100);
    if (payload.url?.includes('fail')) throw new Error('The reader is offline');
    const bare = payload.url?.includes('x.com');
    return {
      success: true,
      metadata: {
        title: bare ? 'What makes an interface feel fast, in nine posts' : SAMPLE_READ.title,
        source_type: bare ? 'social_post' : 'article', platform: 'web', author: bare ? null : 'Ines Duarte', published_date: bare ? null : '2026-11-18', language: 'English',
        summary: bare ? '' : SAMPLE_READ.summary, main_topic: bare ? 'Interface speed' : 'Cooking', key_points: bare ? [] : ['Roast the onions for forty minutes', 'Bloom the spices in the oil'],
        content_snippet: '', tags: [...(payload.user_tags ?? []), ...(bare ? ['design'] : SAMPLE_READ.tags)], categories: [], topics: [], entities: [], keywords: [],
        intent: bare ? 'opinion' : 'tutorial', sentiment: 'positive', source_specific: {}, embedding_text: '', preview_image: bare ? null : SAMPLE_READ.picture, _editable: {},
      } as ExtractedMetadata,
    };
  },
  create: async () => { await wait(700); },
};
const CARDS: CardVariant[] = ['matted', 'wide', 'whole', 'bare'];
const VARIANTS: CaptureVariant[] = ['corner', 'bar', 'card'];

export default function PrototypeCapture() {
  const [params, setParams] = useSearchParams();
  const variant = VARIANTS.includes(params.get('v') as CaptureVariant) ? (params.get('v') as CaptureVariant) : 'corner';
  const card = CARDS.includes(params.get('card') as CardVariant) ? (params.get('card') as CardVariant) : 'wide';
  const [saves, setSaves] = useState<Content[]>(SAMPLE_SAVES);
  const [selectedType, setSelectedType] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-[#f5f0eb] p-4 md:p-8 flex items-center justify-center">
      <div className="pc-bar">
        <p className="pr-bar__name">Capture panel<small>prototype</small></p>
        <Seg label="Panel" value={variant} onChange={(v) => setParams((now) => { const next = new URLSearchParams(now); next.set('v', v); return next; }, { replace: true })} options={[['corner', '1. Corner'], ['bar', '2. Bar'], ['card', '3. Card']] as const} />
      </div>

      {/* From here down to the grid: Brain.tsx's own boxes and classes, without what they do */}
      <div className="relative p-[6px] bg-white/20 backdrop-blur-md rounded-[2.5rem] shadow-glass border border-white/30 w-full max-w-7xl mx-auto overflow-hidden">
        <div className="relative bg-white rounded-[2rem] overflow-hidden shadow-inner border border-border/50 flex flex-col min-h-[90vh]">
          <div className="h-12 border-b border-border/10 bg-sand/5 flex items-center px-6 gap-2 shrink-0">
            <div className="w-3 h-3 rounded-full bg-red-400/80"></div>
            <div className="w-3 h-3 rounded-full bg-yellow-400/80"></div>
            <div className="w-3 h-3 rounded-full bg-green-400/80"></div>
          </div>
          <div className="flex-1 overflow-y-auto selection:bg-[#957e5e]/30">
            <div className="absolute inset-0 z-0 pointer-events-none" style={{ backgroundImage: 'radial-gradient(125% 125% at 50% 90%, #ffffff 40%, #957e5e 100%)', backgroundSize: '100% 100%', opacity: 0.4 }} />
            <header className="sticky top-0 left-0 right-0 z-40 px-6 py-4 bg-white/40 backdrop-blur-md border-b border-earth/5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="w-10 h-10 shrink-0 rounded-xl bg-white/40 backdrop-blur-md flex items-center justify-center border border-[#957e5e]/20 shadow-sm overflow-hidden">
                    <img src="/logo.svg" width={20} height={20} className="w-5 h-5" alt="" />
                  </div>
                  <span className="min-w-0 truncate font-serif text-[#4a3f35] text-lg font-medium tracking-tight">Mira's Brain</span>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  {[Share2, Settings, LogOut].map((Icon, i) => (
                    <Button key={i} variant="ghost" size="icon" tabIndex={-1} aria-hidden className="rounded-full w-10 h-10 text-[#4a3f35] hover:bg-black/5"><Icon className="w-5 h-5" /></Button>
                  ))}
                </div>
              </div>
            </header>
            <section className="relative pt-16 pb-24 px-4 flex flex-col items-center justify-center text-center z-10">
              <div className="relative z-10 max-w-3xl w-full">
                <h1 className="text-4xl md:text-6xl font-serif-premium text-[#4a3f35] mb-8 tracking-tight leading-[1.1]">
                  Your digital mind, <br />
                  <span className="italic opacity-90 text-[#957e5e]">beautifully organized.</span>
                </h1>
                <div className="w-full max-w-xl mx-auto mb-8">
                  <div className="relative flex items-center">
                    <div className="absolute left-5 text-[#4a3f35] group-focus-within:text-[#957e5e] transition-colors z-10 pointer-events-none"><Search className="w-6 h-6" /></div>
                    <Input type="text" placeholder="Ask your second brain..." className="w-full h-14 pl-14 pr-6 rounded-2xl bg-white/60 backdrop-blur-md border border-[#957e5e]/20 text-[#4a3f35] placeholder:text-[#4a3f35]/40 focus-visible:ring-[#957e5e]/30 focus-visible:bg-white transition-[background-color,border-color,box-shadow] duration-200 text-lg shadow-xl" />
                  </div>
                </div>
                <div className="flex justify-center">
                  <FilterBar types={kindsIn(saves)} selectedType={selectedType} onTypeChange={setSelectedType} selectedTags={[]} onTagsChange={() => {}} isHeroVariant />
                </div>
              </div>
            </section>
            <main className="relative z-20 bg-white/95 backdrop-blur-xl rounded-t-[2.5rem] pt-12 px-4 md:px-8 border-t border-white shadow-[0_-15px_40px_-15px_rgba(149,126,94,0.1)]">
              <div className="max-w-6xl mx-auto">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-6">
                    <span className="relative grid pb-2 text-sm uppercase tracking-wider text-[#4a3f35] font-bold">Recently added<span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[#957e5e]" /></span>
                    <span className="relative grid pb-2 text-sm uppercase tracking-wider text-[#4a3f35]/30 font-medium">Saved</span>
                  </div>
                  <div className="flex bg-[#957e5e]/5 p-1 rounded-lg border border-earth/5">
                    <span className="relative flex h-7 w-7 items-center justify-center rounded-md text-[#957e5e]"><span className="absolute inset-0 rounded-md bg-white shadow-sm" /><LayoutGrid className="relative h-3.5 w-3.5" /></span>
                    <span className="relative flex h-7 w-7 items-center justify-center rounded-md text-[#957e5e]/40"><List className="relative h-3.5 w-3.5" /></span>
                  </div>
                </div>
                <div className="pb-24">
                  <motion.div variants={{ hidden: {}, visible: {} }} initial="hidden" animate="visible" className="sv-grid" data-variant={card} data-view="grid">
                    {saves.map((item, index) => (
                      <SaveCard key={item.contentId} content={item} index={index} variant={card} morphGroup="capture" layoutKey={String(saves.length)} travel={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }} enter={item.contentId.startsWith('sample-') ? 'rise' : 'fade'} onEdit={() => {}} onDelete={() => {}} />
                    ))}
                  </motion.div>
                </div>
              </div>
            </main>
          </div>
        </div>
      </div>

      {/* A new drawing is a new panel: each starts closed and empty */}
      <CapturePanel key={variant} variant={variant} services={services} onSaved={(content) => setSaves((now) => [content as Content, ...now])} />
    </div>
  );
}
