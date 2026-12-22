import { LayoutGrid, Link2, List, LogOut, Plus, Search, Settings, Share2, X } from 'lucide-react';
import { Button, Field, Popover, Stage, Window, type Act } from '@/components/stageshow/kit';
import '@/components/stageshow/look-query.css';
import { QCard, SAVED, type Saved } from './parts';
import './demos.css';

/**
 * Query in use: a link is pasted and lands in the library as a card, then a question in plain
 * words brings an older save to the front. Built on the Stageshow kit; nothing here talks to the API.
 *
 * `variant` is where it sits: `hero` is the wide picture on the landing page, `side` the panel beside
 * the sign-in form.
 */

type S = { dialog: boolean; url: string; saving: boolean; added: boolean; asking: boolean; query: string; found: boolean };

const initial: S = { dialog: false, url: '', saving: false, added: false, asking: false, query: '', found: false };

const LINK = 'typenotes.blog/fonts';
const QUESTION = 'how to sleep better';
const NEW: Saved = SAVED.fonts;
const FOUND: Saved = SAVED.sleep;
const OTHERS: Saved[] = [SAVED.kyoto, SAVED.ramen, SAVED.motion, SAVED.plants, SAVED.reading];
/**
 * The library before anything is added, newest first. The card the question finds sits `at` places in,
 * chosen per layout so that once a link is added it is directly under the first place and rises straight up.
 */
const libraryOf = (at: number): Saved[] => [...OTHERS.slice(0, at), FOUND, ...OTHERS.slice(at)];

type Variant = 'hero' | 'side';

/** Where each card sits, as a place in reading order. */
function placeOf(id: string, s: S, library: Saved[]): number {
  const order = [...(s.found ? [FOUND] : []), ...(s.added ? [NEW] : []), ...library.filter((c) => !(s.found && c.id === FOUND.id))];
  const at = order.findIndex((c) => c.id === id);
  return at === -1 ? 0 : at;
}

async function script(a: Act<S>) {
  await a.wait(700);

  // Save: open the capture panel, paste, save. The card lands first in the library.
  await a.move('fab');
  await a.wait(200);
  await a.click();
  await a.set({ dialog: true });
  await a.wait(450);
  await a.click({ at: 'url', x: 0.7, y: 0.5 });
  await a.key('cmd+v');
  await a.set({ url: LINK });
  await a.wait(500);
  await a.click({ at: 'save', x: 0.5, y: 0.7 });
  await a.set({ saving: true });
  await a.wait(700);
  await a.set({ dialog: false });
  await a.set({ added: true, saving: false });
  a.mark('saved');
  await a.move('rest');
  await a.wait(1300);

  // Find: ask in plain words. The save that answers it comes to the front.
  await a.click({ at: 'search', x: 0.82, y: 0.5 });
  await a.set({ asking: true });
  await a.wait(250);
  await a.type('query', QUESTION);
  await a.wait(450);
  await a.set({ found: true });
  a.mark('found');
  await a.move('rest');
  await a.wait(2600);

  // Clearing the question puts the library back as it was
  await a.click('clear');
  await a.set({ query: '', found: false, asking: false, added: false, url: '' });
  await a.move('rest');
  await a.wait(1100);
}

const POSTER: S = { ...initial, added: true, asking: true, query: QUESTION, found: true };

export function BrainDemo({ variant = 'hero' }: { variant?: Variant }) {
  const hero = variant === 'hero';
  const width = hero ? 1024 : 640;
  const height = hero ? 640 : 620;
  const compactHeight = 350;
  // The add button and its panel hang from the bottom right of what is in view
  const fab = (compact: boolean) => (compact ? { right: 28, bottom: 18 } : hero ? { right: 80, bottom: 24 } : { right: 36, bottom: 24 });
  const rest = hero ? { x: 800, y: 196 } : { x: 568, y: 150 };

  return (
    <Stage
      width={width}
      height={height}
      compact={{ below: 560, width: 358, height: compactHeight }}
      initial={initial}
      poster={POSTER}
      script={script}
      cursor={{ at: { wide: rest, compact: { x: 250, y: 84 } } }}
      keys="top"
      fill={!hero}
      className={`look-query bd bd--${variant}`}
    >
      {(s, _rect, layout) => {
        const compact = layout === 'compact';
        const cols = compact ? 1 : 3;
        const library = libraryOf(2);
        const corner = fab(compact);
        const cards = [NEW, ...library];
        return (
          <>
            <Window url="query.bearerop.in/brain" className="bd-window">
              <div className="bd-app">
                <div className="bd-head">
                  <span className="bd-logo">
                    <img src="/logo.svg" alt="" width={18} height={18} />
                  </span>
                  <span className="bd-name">Maya’s Brain</span>
                  <span className="bd-tools">
                    <Share2 size={16} strokeWidth={1.75} />
                    <Settings size={16} strokeWidth={1.75} />
                    <LogOut size={16} strokeWidth={1.75} />
                  </span>
                </div>

                <div className="bd-ask">
                  <Field
                    className="bd-search"
                    value={s.query}
                    placeholder="Ask your second brain…"
                    focused={s.asking}
                    leading={<Search size={17} strokeWidth={1.75} />}
                    trailing={
                      <span className="bd-clear" data-target="clear" data-cursor="pointer" data-show={s.query ? '' : undefined}>
                        <X size={12} strokeWidth={2} />
                      </span>
                    }
                    box={{ 'data-target': 'search', 'data-cursor': 'ibeam' }}
                  />
                </div>

                <div className="bd-sheet">
                  <div className="bd-tabs">
                    <span className="bd-tab" data-on>
                      Recently added
                    </span>
                    {!compact && <span className="bd-tab">Saved resources</span>}
                    <span className="bd-view">
                      <span data-on={compact ? undefined : ''}>
                        <LayoutGrid size={13} strokeWidth={1.75} />
                      </span>
                      <span data-on={compact ? '' : undefined}>
                        <List size={13} strokeWidth={1.75} />
                      </span>
                    </span>
                  </div>
                  <div className="bd-grid">
                    {cards.map((card) => {
                      const place = placeOf(card.id, s, library);
                      const away = card.id === NEW.id && !s.added;
                      const focus = card.id === FOUND.id && s.found;
                      return (
                        <QCard
                          key={card.id}
                          item={card}
                          rows={compact}
                          focus={focus}
                          className="bd-slot"
                          data-away={away ? '' : undefined}
                          style={{ '--col': place % cols, '--row': Math.floor(place / cols) } as React.CSSProperties}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            </Window>

            <span className="bd-fab" data-target="fab" data-cursor="pointer" data-open={s.dialog ? '' : undefined} style={corner}>
              <Plus size={20} strokeWidth={2} />
            </span>
            <Popover show={s.dialog} origin="bottom right" className="bd-capture" style={{ right: corner.right, bottom: corner.bottom + 58 }}>
              <div className="bd-capture__title">Capture new resource</div>
              <div className="bd-capture__row">
                <Field value={s.url} placeholder="Paste a link" focused={s.dialog && !s.saving} leading={<Link2 size={14} strokeWidth={1.75} />} box={{ 'data-target': 'url', 'data-cursor': 'ibeam', 'data-snap': '' }} />
                <Button variant="primary" data-target="save">
                  {s.saving ? 'Saving' : 'Save'}
                </Button>
              </div>
            </Popover>
            <span data-target="rest" style={{ position: 'absolute', left: compact ? 250 : rest.x, top: compact ? 84 : rest.y }} />
          </>
        );
      }}
    </Stage>
  );
}
