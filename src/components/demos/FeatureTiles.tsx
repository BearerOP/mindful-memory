import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { Briefcase, FileText, Image, LayoutGrid, Link2, List, Lock, MessageSquare, Music, Search, ShoppingBag, Video, Youtube } from 'lucide-react';
import { Button, Field, Stage, Toggle, type Act } from '@/components/stageshow/kit';
import '@/components/stageshow/look-query.css';
import { QCard, SAVED, Thumb, type Art, type Saved } from './parts';
import './demos.css';

/**
 * The five working parts in the landing page's feature grid. Each is a small piece of Query that a
 * visitor can use: ask, save, filter, share, switch the view. Everything runs on a handful of sample
 * saves kept in this file. Nothing here calls the API or any other service, writes to the clipboard,
 * or stores anything.
 *
 * Each tile also shows itself off once, when it scrolls into view. The first touch, click, key or
 * focus ends that and hands the tile over: from then on only the visitor changes it.
 */

/**
 * Hands a tile from its scripted move to the visitor. (The stage restarts a script whenever it is handed
 * a new function, which is why every tile below makes its script once, with useMemo.)
 *
 * Until someone touches it, the tile draws what
 * the script has set; from the first input it draws the visitor's own state, which starts as exactly
 * what was on screen at that moment, so nothing jumps and the script can no longer change anything.
 */
function useLive<S extends object>() {
  const [own, setOwn] = useState<S | null>(null);
  const shown = useRef<S | null>(null);
  const take = () => setOwn((mine) => mine ?? shown.current);
  return {
    read: (scripted: S): S => (shown.current = own ?? scripted),
    change: (patch: Partial<S>) => setOwn((mine) => ({ ...((mine ?? shown.current) as S), ...patch })),
    hold: { onPointerDownCapture: take, onKeyDownCapture: take, onFocusCapture: take },
  };
}

/** What makes one of the kit's drawn buttons a working one: focus, click, Enter and Space. */
/**
 * A button's two labels in one place. Both are laid out and one shows, so the button is as wide as
 * the longer from the start and the words change without anything beside them moving.
 */
function Swap({ first, second, on }: { first: string; second: string; on: boolean }) {
  return (
    <span className="ft-swap" data-on={on || undefined}>
      <span aria-hidden={on || undefined}>{first}</span>
      <span aria-hidden={!on || undefined}>{second}</span>
    </span>
  );
}

const press = (run: () => void, off = false) => ({
  tabIndex: off ? -1 : 0,
  'aria-disabled': off || undefined,
  onClick: () => {
    if (!off) run();
  },
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    if (!off) run();
  },
});

// ---- Ask in your own words: a question brings the save it is about to the top -------------------------
type Ask = { query: string; top: string | null; miss: boolean; typing: boolean };
type Sample = Saved & { about: string[] };

/** What each sample is about, in words its title does not use: the point of asking in your own words. */
const ASK_LIBRARY: Sample[] = [
  { ...SAVED.fonts, about: ['font', 'type', 'typography', 'text', 'load', 'jump', 'shift', 'web', 'page', 'letter'] },
  { ...SAVED.sleep, about: ['sleep', 'rest', 'tired', 'night', 'bed', 'insomnia', 'nap', 'wake', 'dream'] },
  { ...SAVED.ramen, about: ['dinner', 'cook', 'recipe', 'food', 'noodle', 'ramen', 'miso', 'soup', 'eat', 'meal', 'lunch'] },
  { ...SAVED.kyoto, about: ['travel', 'trip', 'japan', 'kyoto', 'morning', 'walk', 'calm', 'video', 'watch', 'holiday'] },
  { ...SAVED.motion, about: ['animation', 'animate', 'motion', 'choreography', 'stagger', 'transition', 'interface', 'design'] },
];
const QUESTION = 'how to sleep better';
const SUGGESTED = [QUESTION, 'a quick dinner', 'why text jumps as a page loads'];
const SHOWN_ROWS = 3;

/** Words every question has, which say nothing about what it is asking for. */
const FILLER = new Set('how why what when where who which the and for that this with can you your does did are was were about from have has not but any some get got will would should could want need find show give tell make made into more most very just like there their them then than its our out all one'.split(' '));
/** A topic with an ending on it is still that topic: "cooking", "fonts", "sleepy". "restaurant" is not "rest". */
const ENDING = /^(s|es|ed|ing|er|ers|y|ful)$/;
/** How long a question that matches nothing may sit before it is told so: half a word is not a question yet. */
const SETTLE_MS = 600;

/**
 * The sample the question is closest to, by how many of its words name what the sample is about.
 * This stands in for the real search, which compares meaning: here each sample has a hand-written
 * list of topics. The word still being typed may match by its first letters; the others must be whole.
 */
function answer(query: string): Pick<Ask, 'top' | 'miss'> {
  const words = query.toLowerCase().split(/[^a-z]+/).filter((word) => word.length >= 3 && !FILLER.has(word));
  if (words.length === 0) return { top: null, miss: false };
  const typing = /[a-z]$/i.test(query) ? words[words.length - 1] : null;
  const names = (word: string, topic: string) => word === topic || (word.startsWith(topic) && ENDING.test(word.slice(topic.length))) || (word === typing && topic.startsWith(word));
  let top: string | null = null;
  let best = 0;
  for (const sample of ASK_LIBRARY) {
    const hits = words.filter((word) => sample.about.some((topic) => names(word, topic))).length;
    if (hits > best) [top, best] = [sample.id, hits];
  }
  return { top, miss: top === null };
}

export function AskTile({ delay = 0 }: { delay?: number }) {
  const live = useLive<Ask>();
  const settle = useRef<number>();
  useEffect(() => () => window.clearTimeout(settle.current), []);
  // A picked question, or Enter, is answered at once. While the visitor is still typing, a match shows
  // at once and "nothing" waits until they stop
  const ask = (query: string, done = true) => {
    window.clearTimeout(settle.current);
    const found = answer(query);
    if (!found.miss || done) return live.change({ query, typing: false, ...found });
    live.change({ query, typing: false, top: null, miss: false });
    settle.current = window.setTimeout(() => live.change({ miss: true }), SETTLE_MS);
  };
  const script = useMemo(
    () => async (a: Act<Ask>) => {
      await a.wait(500 + delay);
      await a.set({ typing: true });
      await a.wait(250);
      await a.type('query', QUESTION);
      await a.wait(400);
      await a.set({ typing: false, top: 'sleep' });
    },
    [delay],
  );
  return (
    <Stage<Ask>
      width={760}
      height={369}
      compact={{ below: 560, width: 358, height: 372 }}
      fill
      play="once"
      initial={{ query: '', top: null, miss: false, typing: false }}
      poster={{ query: QUESTION, top: 'sleep', miss: false, typing: false }}
      script={script}
      className="look-query ft ft-ask"
    >
      {(scripted) => {
        const s = live.read(scripted);
        const order = s.top ? [s.top, ...ASK_LIBRARY.map((sample) => sample.id).filter((id) => id !== s.top)] : ASK_LIBRARY.map((sample) => sample.id);
        return (
          <div className="ft-live" {...live.hold}>
            <div className="ss-field ft-ask__field" data-focused={s.typing || undefined}>
              <div className="ss-field__box">
                <Search size={16} strokeWidth={1.75} aria-hidden />
                <input
                  className="ft-input"
                  type="text"
                  enterKeyHint="search"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={80}
                  aria-label="Ask the sample library"
                  placeholder="Ask your second brain…"
                  value={s.query}
                  onChange={(event) => ask(event.target.value, false)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') ask(s.query);
                  }}
                />
              </div>
            </div>
            <div className="ft-chips ft-ask__chips" role="group" aria-label="Questions to try">
              {SUGGESTED.map((question) => (
                <Button key={question} className="ft-chip ft-hit" aria-pressed={s.query === question} {...press(() => ask(question))}>
                  {question}
                </Button>
              ))}
            </div>
            <p className="ft-status ft-ask__status" role="status">
              {s.miss ? 'Nothing in this sample library is about that.' : s.top ? 'Closest match first' : 'A sample library of five saves'}
            </p>
            <div className="ft-ask__rows">
              {ASK_LIBRARY.map((sample) => {
                const place = order.indexOf(sample.id);
                return (
                  <QCard
                    key={sample.id}
                    item={sample}
                    rows
                    focus={s.top === sample.id}
                    className="ft-ask__row"
                    data-off={place >= SHOWN_ROWS ? '' : undefined}
                    aria-hidden={place >= SHOWN_ROWS || undefined}
                    style={{ '--place': Math.min(place, SHOWN_ROWS) } as CSSProperties}
                  />
                );
              })}
            </div>
          </div>
        );
      }}
    </Stage>
  );
}

// ---- Paste a link, keep the page: the link becomes a filed card ---------------------------------------
type Save = { url: string; saving: boolean; card: Saved | null; note: string };
const SAMPLE_LINKS: Record<string, Saved> = {
  'greenroom.garden/ivy': SAVED.plants,
  'marginalia.page/books': SAVED.reading,
};
const FIRST_LINK = 'greenroom.garden/ivy';
const FILED = 'Filed with its title, picture and site.';
const tidy = (text: string) => text.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/+$/, '').toLowerCase();
/** The site a link points at, or null when the text is not a link. Read from the text alone. */
function siteOf(text: string): string | null {
  const host = tidy(text).split(/[/?#]/)[0];
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host) ? host : null;
}

export function SaveTile({ delay = 0 }: { delay?: number }) {
  const live = useLive<Save>();
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const save = (text: string) => {
    const site = siteOf(text);
    if (!site) return live.change({ note: text.trim() ? 'That does not look like a link.' : 'Paste a link, or pick a sample.' });
    const known = SAMPLE_LINKS[tidy(text)];
    live.change({ saving: true, note: '' });
    window.clearTimeout(timer.current);
    // No page is fetched. A sample has its card ready; any other link shows the one thing its text gives away
    timer.current = window.setTimeout(
      () =>
        live.change({
          saving: false,
          card: known ?? { id: 'other', art: 'blank', host: site, bars: [176, 112] },
          note: known ? FILED : 'Not fetched here, so only its site is shown.',
        }),
      600,
    );
  };
  const script = useMemo(
    () => async (a: Act<Save>) => {
      await a.wait(500 + delay);
      await a.set({ url: FIRST_LINK });
      await a.wait(600);
      await a.set({ saving: true });
      await a.wait(700);
      await a.set({ saving: false, card: SAVED.plants, note: FILED });
    },
    [delay],
  );
  return (
    <Stage<Save>
      width={372}
      height={372}
      fill
      play="once"
      initial={{ url: '', saving: false, card: null, note: '' }}
      poster={{ url: FIRST_LINK, saving: false, card: SAVED.plants, note: FILED }}
      script={script}
      className="look-query ft ft-save"
    >
      {(scripted) => {
        const s = live.read(scripted);
        const waiting = s.saving || !s.card;
        return (
          <div className="ft-live" {...live.hold}>
            <div className="ft-save__bar">
              <div className="ss-field ft-save__field">
                <div className="ss-field__box">
                  <Link2 size={14} strokeWidth={1.75} aria-hidden />
                  <input
                    className="ft-input"
                    type="text"
                    inputMode="url"
                    enterKeyHint="done"
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    maxLength={120}
                    aria-label="A link to save"
                    placeholder="Paste a link"
                    value={s.url}
                    onChange={(event) => live.change({ url: event.target.value, note: '' })}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') save(s.url);
                    }}
                  />
                </div>
              </div>
              <Button variant="primary" size="large" className="ft-save__go ft-hit" {...press(() => save(s.url), s.saving)}>
                <Swap first="Save" second="Saving" on={s.saving} />
              </Button>
            </div>
            <div className="ft-chips ft-save__chips" role="group" aria-label="Sample links">
              {Object.keys(SAMPLE_LINKS).map((link) => (
                <Button key={link} className="ft-chip ft-hit" aria-label={`Use the sample link ${link}`} {...press(() => live.change({ url: link, note: '' }))}>
                  {link.split('/')[0]}
                </Button>
              ))}
            </div>
            <p className="ft-status ft-save__status" role="status">
              {s.note || 'Nothing is fetched: these are samples.'}
            </p>
            {/* What was filed: a placeholder at the card's own size until there is something to show */}
            <div className="ft-save__slot">
              <QCard item={{ id: 'waiting', art: 'blank', bars: [176, 112] }} data-on={waiting ? '' : undefined} aria-hidden />
              {s.card && <QCard key={s.card.id + (s.card.host ?? '')} item={s.card} data-on={waiting ? undefined : ''} />}
            </div>
          </div>
        );
      }}
    </Stage>
  );
}

// ---- Nine kinds of saves: the filter pills, and which samples each one keeps ---------------------------
type Kinds = { kind: string | null };
const ICON = { size: 14, strokeWidth: 1.75 } as const;
const KINDS: [string, ReactNode][] = [
  ['Image', <Image {...ICON} />],
  ['Video', <Video {...ICON} />],
  ['Article', <FileText {...ICON} />],
  ['Audio', <Music {...ICON} />],
  ['Product', <ShoppingBag {...ICON} />],
  ['Youtube', <Youtube {...ICON} />],
  ['Social', <MessageSquare {...ICON} />],
  ['Link', <Link2 {...ICON} />],
  ['Portfolio', <Briefcase {...ICON} />],
];
const SHELF: { art: Art; kind: string }[] = [
  { art: 'type', kind: 'Article' },
  { art: 'video', kind: 'Youtube' },
  { art: 'bowl', kind: 'Link' },
  { art: 'night', kind: 'Article' },
  { art: 'leaf', kind: 'Image' },
  { art: 'shelf', kind: 'Link' },
];

export function KindsTile({ delay = 0 }: { delay?: number }) {
  const live = useLive<Kinds>();
  const script = useMemo(
    () => async (a: Act<Kinds>) => {
      await a.wait(700 + delay);
      await a.set({ kind: 'Article' });
    },
    [delay],
  );
  return (
    <Stage<Kinds> width={372} height={372} fill play="once" initial={{ kind: null }} poster={{ kind: 'Article' }} script={script} className="look-query ft ft-kinds">
      {(scripted) => {
        const s = live.read(scripted);
        const kept = SHELF.filter((save) => save.kind === s.kind).length;
        return (
          <div className="ft-live" {...live.hold}>
            <div className="ft-kinds__pills" role="group" aria-label="Kinds of save">
              {[0, 3, 6].map((from) => (
                <div key={from} className="ft-kinds__row">
                  {KINDS.slice(from, from + 3).map(([label, icon]) => (
                    <Button
                      key={label}
                      size="large"
                      variant={label === s.kind ? 'primary' : 'secondary'}
                      icon={icon}
                      className="ft-pill ft-hit"
                      aria-pressed={label === s.kind}
                      {...press(() => live.change({ kind: label === s.kind ? null : label }))}
                    >
                      {label}
                    </Button>
                  ))}
                </div>
              ))}
            </div>
            <p className="ft-status ft-kinds__status" role="status">
              {s.kind === null ? 'Six sample saves' : kept ? `${kept} of the six samples` : 'None of the six samples is of this kind.'}
            </p>
            <div className="ft-kinds__shelf" aria-hidden>
              {SHELF.map((save) => (
                <span key={save.art} className="ft-kinds__save" data-off={s.kind !== null && save.kind !== s.kind ? '' : undefined}>
                  <Thumb art={save.art} />
                </span>
              ))}
            </div>
          </div>
        );
      }}
    </Stage>
  );
}

// ---- Share your whole brain: one switch makes the link, and takes it away -------------------------------
type Share = { on: boolean; told: boolean };
const SHARED: Art[] = ['page', 'night', 'bowl', 'leaf', 'video', 'type'];

export function ShareTile({ delay = 0 }: { delay?: number }) {
  const live = useLive<Share>();
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const script = useMemo(
    () => async (a: Act<Share>) => {
      await a.wait(900 + delay);
      await a.set({ on: true });
    },
    [delay],
  );
  // Nothing is copied: the link is a sample, and the button says so
  const tell = () => {
    live.change({ told: true });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => live.change({ told: false }), 1800);
  };
  return (
    <Stage<Share> width={372} height={372} fill play="once" initial={{ on: false, told: false }} poster={{ on: true, told: false }} script={script} className="look-query ft ft-share">
      {(scripted) => {
        const s = live.read(scripted);
        const flip = () => live.change({ on: !s.on, told: false });
        return (
          <div className="ft-live" {...live.hold} data-on={s.on ? '' : undefined}>
            <div className="ft-share__head">
              <div>
                <div className="ft-share__title">Public Brain</div>
                <div className="ft-share__note">{s.on ? 'Anyone with the link can view' : 'Only you can see it'}</div>
              </div>
              <Toggle on={s.on} className="ft-hit ft-share__switch" aria-label="Public Brain" {...press(flip)} />
            </div>
            <div className="ft-share__link" aria-hidden={!s.on || undefined}>
              <Field value="query.bearerop.in/shared/sample" aria-label="A sample share link" />
              <Button size="large" className="ft-share__copy ft-hit" {...press(tell, !s.on)}>
                <Swap first="Copy" second="Sample only" on={s.told} />
              </Button>
            </div>
            <div className="ft-share__off" aria-hidden={s.on || undefined}>
              <Lock size={14} strokeWidth={1.75} aria-hidden />
              <span>No link. Nobody else can open it.</span>
            </div>
            {/* The page the link opens: there while sharing is on, gone when it is off */}
            <div className="ft-share__page" aria-hidden>
              <div className="ft-share__bar">
                <i />
                <i />
              </div>
              <div className="ft-share__saves">
                {SHARED.map((art, i) => (
                  <span key={i} className="ft-share__save">
                    <Thumb art={art} />
                    <i />
                    <i />
                  </span>
                ))}
              </div>
            </div>
          </div>
        );
      }}
    </Stage>
  );
}

// ---- A wall or a list: the same saves as picture cards, then as rows ----------------------------------
type View = { rows: boolean };
// Six, all drawn about their middle, so the tall crop of the card and the wide crop of the row both keep the subject
const MINIS: Art[] = ['video', 'leaf', 'page', 'shelf', 'night', 'bowl'];
const VIEWS = [
  { rows: false, label: 'Grid view', icon: <LayoutGrid size={14} strokeWidth={1.75} aria-hidden /> },
  { rows: true, label: 'List view', icon: <List size={14} strokeWidth={1.75} aria-hidden /> },
];

export function ViewTile({ delay = 0 }: { delay?: number }) {
  const live = useLive<View>();
  const script = useMemo(
    () => async (a: Act<View>) => {
      await a.wait(900 + delay);
      await a.set({ rows: true });
    },
    [delay],
  );
  return (
    <Stage<View> width={372} height={372} fill play="once" initial={{ rows: false }} poster={{ rows: true }} script={script} className="look-query ft ft-view">
      {(scripted) => {
        const s = live.read(scripted);
        return (
          <div className="ft-live" {...live.hold}>
            <p className="ft-status ft-view__count">The same six saves</p>
            {/* The kit's segmented control, drawn from its own classes so each half can be a working button */}
            <div className="ss-seg ft-view__switch" role="group" aria-label="Layout" style={{ '--n': 2 } as CSSProperties}>
              <span className="ss-seg__thumb" style={{ transform: `translateX(${s.rows ? 100 : 0}%)` }} />
              {VIEWS.map((view) => (
                <span
                  key={view.label}
                  role="button"
                  className="ss-seg__option ft-hit"
                  data-on={view.rows === s.rows || undefined}
                  aria-label={view.label}
                  aria-pressed={view.rows === s.rows}
                  {...press(() => live.change({ rows: view.rows }))}
                >
                  {view.icon}
                </span>
              ))}
            </div>
            <div className="ft-view__items" data-rows={s.rows ? '' : undefined} aria-hidden>
              {MINIS.map((art, i) => (
                <div key={art} className="ft-mini" style={{ '--col': i % 3, '--row': Math.floor(i / 3), '--i': i } as CSSProperties}>
                  <Thumb art={art} className="ft-mini__thumb" />
                  <span className="ft-mini__lines">
                    <i />
                    <i />
                  </span>
                </div>
              ))}
            </div>
          </div>
        );
      }}
    </Stage>
  );
}
