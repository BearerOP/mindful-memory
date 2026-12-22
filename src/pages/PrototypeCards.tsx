import { motion } from 'framer-motion';
import { useSearchParams } from 'react-router-dom';
import { SaveCard, SaveCardSkeleton, CARD_VARIANTS, type CardVariant } from '@/components/proto/SaveCard';
import { SAMPLE_SAVES } from '@/components/proto/samples';
import { Seg } from '@/components/proto/Chrome';
import type { ViewMode } from '@/components/brain/layout';

/**
 * Development only: the saved-link card in four drawings, over the same eight saves.
 * /prototype/cards?v=matted|wide|whole|bare&view=grid|list&as=own|shared&state=loaded|loading
 */
const NOTES: Record<CardVariant, React.ReactNode> = {
  matted: <><b>1. Matted.</b> The reference: a tall picture inset in the card with concentric corners, one line of bold sans, one line of date and site. A wide link preview is cropped to its middle, so its words are cut.</>,
  wide: <><b>2. Matted, wide.</b> The same mat around a 16:9 frame, which keeps a link preview to within 3% of each side, with two lines of Query's serif.</>,
  whole: <><b>3. Matted, uncropped.</b> A square frame. Photographs fill it; a wide preview is shown whole over a blurred, enlarged copy of itself, so nothing in it is cut.</>,
  bare: <><b>4. Bare.</b> No card at all: a rounded picture with the words on the page. Wide previews are shown whole, as in 3.</>,
};
const pick = <T extends string>(value: string | null, allowed: readonly T[]): T => (allowed.includes(value as T) ? (value as T) : allowed[0]);

export default function PrototypeCards() {
  const [params, setParams] = useSearchParams();
  const variant = pick(params.get('v'), ['matted', 'wide', 'whole', 'bare'] as const);
  const viewMode = pick<ViewMode>(params.get('view'), ['grid', 'list']);
  const page = pick(params.get('as'), ['own', 'shared'] as const);
  const state = pick(params.get('state'), ['loaded', 'loading'] as const);
  const set = (key: string, value: string) => setParams((now) => { const next = new URLSearchParams(now); next.set(key, value); return next; }, { replace: true });
  const own = page === 'own';

  return (
    <div className={`pr-page${own ? '' : ' bg-gradient-hero'}`}>
      <div className="pr-bar">
        <p className="pr-bar__name">Saved-link card<small>prototype</small></p>
        <Seg label="Card" value={variant} onChange={(v) => set('v', v)} options={(Object.keys(CARD_VARIANTS) as CardVariant[]).map((id, i) => [id, `${i + 1}. ${CARD_VARIANTS[id].label}`] as const)} />
        <Seg label="Page" value={page} onChange={(v) => set('as', v)} options={[['own', 'Your brain'], ['shared', 'Shared']] as const} />
        <Seg label="Layout" value={viewMode} onChange={(v) => set('view', v)} options={[['grid', 'Grid'], ['list', 'Rows']] as const} />
        <Seg label="State" value={state} onChange={(v) => set('state', v)} options={[['loaded', 'Loaded'], ['loading', 'Loading']] as const} />
      </div>
      <p className="pr-note">{NOTES[variant]} {own ? 'Your own page: edit, delete, copy, share.' : 'A shared page: copy and share only.'}</p>
      <main className="pr-stage" data-ground={page}>
        {state === 'loading' ? (
          <div className="sv-grid" data-variant={variant} data-view={viewMode}>
            {SAMPLE_SAVES.map((item) => <SaveCardSkeleton key={item.contentId} variant={variant} viewMode={viewMode} actions={own ? 4 : 2} />)}
          </div>
        ) : (
          // A new list for each drawing, so cards do not travel from one drawing into the next
          <motion.div key={variant} variants={{ hidden: {}, visible: {} }} initial="hidden" animate="visible" className="sv-grid" data-variant={variant} data-view={viewMode}>
            {SAMPLE_SAVES.map((item, index) => (
              <SaveCard
                key={item.contentId}
                content={item}
                index={index}
                variant={variant}
                viewMode={viewMode}
                morphGroup="proto"
                onEdit={own ? () => {} : undefined}
                onDelete={own ? () => {} : undefined}
              />
            ))}
          </motion.div>
        )}
      </main>
    </div>
  );
}
