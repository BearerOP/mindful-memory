import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { BrainDemo } from '@/components/demos/BrainDemo';
import { AskTile, KindsTile, SaveTile, ShareTile, ViewTile } from '@/components/demos/FeatureTiles';

/**
 * Development only: one demo on its own at a given width, for filming and close inspection.
 * /prototype/stage?d=ask&w=760 (d: hero, side, ask, save, kinds, share, view; w: the box's width in px).
 * Add `&use=1` and the tile is then used the way a visitor would use it, a few seconds in, so a film
 * of the page holds the tile at rest, mid-change and after.
 */
const USES: Record<string, string[]> = {
  ask: ['.ft-ask__chips .ft-chip:nth-child(2)'],
  save: ['.ft-save__chips .ft-chip:nth-child(2)', '.ft-save__go'],
  kinds: ['.ft-kinds__row:nth-child(3) .ft-pill:nth-child(2)'],
  share: ['.ft-share__switch'],
  view: ['.ft-view__switch [aria-label="Grid view"]'],
};
const DEMOS = {
  hero: <BrainDemo variant="hero" />,
  side: <BrainDemo variant="side" />,
  ask: <AskTile />,
  save: <SaveTile />,
  kinds: <KindsTile />,
  share: <ShareTile />,
  view: <ViewTile />,
} as const;

export default function PrototypeStage() {
  const params = new URLSearchParams(useLocation().search);
  const demo = DEMOS[(params.get('d') ?? 'hero') as keyof typeof DEMOS] ?? DEMOS.hero;
  const width = Number(params.get('w')) || undefined;
  const use = params.get('use') ? USES[params.get('d') ?? ''] : undefined;
  useEffect(() => {
    const timers = (use ?? []).map((selector, i) => window.setTimeout(() => document.querySelector<HTMLElement>(selector)?.click(), 3200 + i * 500));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [use]);
  return (
    <div className="min-h-dvh bg-background p-4">
      <div className="mx-auto overflow-hidden rounded-3xl border border-[#e8dfd5] bg-[#f4ebe1]/50" style={{ width: width ?? '100%', maxWidth: '100%' }}>
        {demo}
      </div>
    </div>
  );
}
