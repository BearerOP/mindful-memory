import { ArrowLeft, ChevronDown, Image as ImageIcon, LayoutGrid, Link as LinkIcon, List, LogOut, Plus, ScanText, Search, Settings, Share2, Sparkles, X } from 'lucide-react';
import { Button, Field, Roll, Spinner, Stage, Window, type Act } from '@/components/stageshow/kit';
import '@/components/stageshow/look-query.css';
import { QCard, SAVED, Thumb, type Saved } from './parts';
import './demos.css';

/**
 * Query in use: a link is pasted, read and kept, and lands in the library as a card; then a question
 * in plain words brings an older save to the front. Built on the Stageshow kit; nothing here talks to the API.
 *
 * `variant` is where it sits: `hero` is the wide picture on the landing page, `side` the panel beside
 * the sign-in form.
 */

type S = {
  /** The capture panel: open, reading the link, at its review step, saving. */
  open: boolean;
  url: string;
  reading: boolean;
  review: boolean;
  saving: boolean;
  added: boolean;
  asking: boolean;
  query: string;
  found: boolean;
};

const initial: S = { open: false, url: '', reading: false, review: false, saving: false, added: false, asking: false, query: '', found: false };

const LINK = 'typenotes.blog/fonts';
/** What reading the link comes back with, beside the title and the picture of the card it becomes. */
const TAGS = ['typography', 'performance'];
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

  // Save: the + grows into the capture panel with its link field ready. Paste, let Query read the
  // link, look at what it found, keep it. The panel goes back into the + and the card lands first.
  await a.move('fab');
  await a.wait(200);
  await a.click();
  await a.set({ open: true });
  a.mark('open');
  await a.wait(560);
  await a.key('cmd+v');
  await a.set({ url: LINK });
  await a.wait(420);
  await a.click({ at: 'go', x: 0.86, y: 0.68 });
  await a.set({ reading: true });
  await a.wait(900);
  await a.set({ reading: false, review: true });
  a.mark('review');
  await a.wait(1400);
  // The same button, now "Save to brain", still under the pointer
  await a.click();
  await a.set({ saving: true });
  await a.wait(650);
  await a.set({ open: false });
  await a.set({ added: true });
  a.mark('saved');
  await a.move('rest');
  // The form is emptied once it is out of sight
  await a.set({ url: '', review: false, saving: false });
  await a.wait(900);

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
  await a.set({ query: '', found: false, asking: false, added: false });
  await a.move('rest');
  await a.wait(1100);
}

const POSTER: S = { ...initial, added: true, asking: true, query: QUESTION, found: true };

export function BrainDemo({ variant = 'hero' }: { variant?: Variant }) {
  const hero = variant === 'hero';
  const width = hero ? 1024 : 640;
  const height = hero ? 640 : 620;
  const compactHeight = 350;
  // The add button hangs from the bottom right of what is in view, and the panel grows out of it
  const fab = (compact: boolean) => (compact ? { right: 28, bottom: 14 } : hero ? { right: 80, bottom: 40 } : { right: 36, bottom: 38 });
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
                {/* The page is dimmed while the panel is open, as it is in the app */}
                <span className="bd-scrim" data-on={s.open ? '' : undefined} />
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

            {/* The + and the panel are one element, as in the app: closed it is the round button, open it is the panel,
                and the + turns to become the close mark in the same corner */}
            <div className="bd-cap" data-open={s.open ? '' : undefined} data-review={s.review ? '' : undefined} style={corner}>
              <div className="bd-cap__in">
                {/* The heading and the step under it move as one when the panel takes the review step's height */}
                <div className="bd-cap__rise">
                  <div className="bd-cap__head">
                    <span className="bd-cap__title">
                      <Roll variant="fade">{s.review ? 'Review and save' : 'Save a link'}</Roll>
                    </span>
                    <span className="bd-cap__kind">
                      <span data-on>
                        <LinkIcon />
                        Link
                      </span>
                      <span>
                        <ImageIcon />
                        Image
                      </span>
                    </span>
                  </div>

                  <div className="bd-cap__step" data-on={s.review ? undefined : ''}>
                    <Field
                      className="bd-cap__link"
                      value={s.url}
                      placeholder="Paste a link"
                      focused={s.open && !s.review && !s.reading}
                      leading={<LinkIcon size={15} strokeWidth={1.75} />}
                      box={{ 'data-snap': '' }}
                    />
                    <span className="bd-cap__more">
                      <ChevronDown />
                      Add details
                    </span>
                  </div>

                  <div className="bd-cap__step" data-on={s.review ? '' : undefined}>
                    <div className="bd-cap__preview">
                      <Thumb art={NEW.art} className="bd-cap__thumb" />
                      <div className="bd-cap__words">
                        <span className="bd-cap__name">{NEW.title}</span>
                        <span className="bd-cap__site">
                          {NEW.host}
                          <span className="bd-cap__ai">
                            <Sparkles />
                            AI read
                          </span>
                        </span>
                      </div>
                    </div>
                    <div className="bd-cap__tags">
                      {TAGS.map((tag) => (
                        <span key={tag} className="bd-cap__tag">
                          {tag}
                          <X />
                        </span>
                      ))}
                      <span className="bd-cap__add">Add a tag</span>
                    </div>
                    <span className="bd-cap__more">
                      <ChevronDown />
                      More details
                    </span>
                  </div>
                </div>

                <div className="bd-cap__acts">
                  <span className="bd-cap__back" data-show={s.review ? '' : undefined}>
                    <Button size="large" icon={<ArrowLeft />}>
                      Back
                    </Button>
                  </span>
                  <Button
                    variant="primary"
                    size="large"
                    className="bd-cap__go"
                    data-target="go"
                    data-off={!s.review && !s.url ? '' : undefined}
                  >
                    {/* One slot for the mark: the scan mark gives way to the spinner in it, and it shuts while there is nothing to wait for */}
                    <span className="bd-cap__mark" data-show={!s.review || s.saving ? '' : undefined} data-busy={s.reading || s.review ? '' : undefined}>
                      <ScanText />
                      <Spinner />
                    </span>
                    <Roll variant="fade">{s.saving ? 'Saving…' : s.review ? 'Save to brain' : s.reading ? 'Reading the link…' : 'Read link'}</Roll>
                  </Button>
                </div>
              </div>
              <span className="bd-cap__fab" data-target="fab" data-cursor="pointer">
                <Plus size={20} strokeWidth={2} />
              </span>
            </div>
            <span data-target="rest" style={{ position: 'absolute', left: compact ? 250 : rest.x, top: compact ? 84 : rest.y }} />
          </>
        );
      }}
    </Stage>
  );
}
