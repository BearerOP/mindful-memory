import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronDown, Image as ImageIcon, Link as LinkIcon, Loader2, Plus, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import type { Content } from '@/lib/api';
import { formatDate, hostOf } from './SaveCard';
import { INTENTS, SENTIMENTS, SOURCE_TYPES, useCapture, type Capture, type CaptureServices } from './useCapture';
import './proto.css';

/**
 * The capture dialog as a panel that grows out of the + button, in three drawings.
 * The button and the panel are one element: closed it is the round button in the page's corner,
 * open it is the panel, and the + turns to become the close mark in the same place.
 */
export type CaptureVariant = 'corner' | 'bar' | 'card';
const NAMES: Record<CaptureVariant, string> = { corner: 'Save a link', bar: 'Save a link', card: 'Save a link' };

interface CapturePanelProps {
  variant: CaptureVariant;
  services: CaptureServices;
  onSaved?: (content: Omit<Content, 'userId'>) => void;
}

export function CapturePanel({ variant, services, onSaved }: CapturePanelProps) {
  const [open, setOpen] = useState(false);
  const capture = useCapture(services, { onSaved });
  const shell = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const fab = useRef<HTMLButtonElement>(null);
  const scrim = useRef<HTMLDivElement>(null);
  const review = capture.step !== 'input';

  const close = () => {
    setOpen(false);
    fab.current?.focus({ preventScroll: true });
  };
  const save = async () => { if (await capture.save()) close(); };

  // Growing and going back. The width, the corners and the place are the stylesheet's; the height is
  // the content's, so it is pinned in pixels for the journey and handed back to the content after it.
  // Each change starts from the size the panel has at that moment, so closing mid-way turns round.
  useLayoutEffect(() => {
    const el = shell.current;
    const inner = body.current;
    if (!el || !inner) return;
    let timer = 0;
    if (open) {
      el.style.height = `${el.offsetHeight}px`;
      el.dataset.phase = 'moving';
      void el.offsetHeight;
      el.style.height = `${inner.offsetHeight}px`;
      const settle = () => { el.style.height = ''; el.dataset.phase = 'open'; };
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) settle();
      else timer = window.setTimeout(settle, 300);
    } else if (el.dataset.phase) {
      el.style.height = `${el.offsetHeight}px`;
      el.dataset.phase = 'moving';
      void el.offsetHeight;
      el.style.height = '';
      // The form is emptied once it is out of sight, as closing the dialog does today
      timer = window.setTimeout(() => { el.dataset.phase = 'closed'; capture.reset(); }, 300);
    }
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Focus goes into the panel when it opens, and to the first field of each step
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => shell.current?.querySelector<HTMLElement>(review ? '[data-review-focus]' : '[data-autofocus]')?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [open, review]);

  // The page behind does not scroll, and nothing on it moves: the scrollbar stays, the wheel and the finger are simply not passed on
  useEffect(() => {
    const el = scrim.current;
    if (!open || !el) return;
    const stop = (event: Event) => event.preventDefault();
    el.addEventListener('wheel', stop, { passive: false });
    el.addEventListener('touchmove', stop, { passive: false });
    return () => { el.removeEventListener('wheel', stop); el.removeEventListener('touchmove', stop); };
  }, [open]);

  // On a phone the sheet sits on the keyboard, not under it
  useEffect(() => {
    const view = window.visualViewport;
    const el = shell.current;
    if (!open || !view || !el) return;
    const place = () => el.style.setProperty('--cp-kb', `${Math.max(0, window.innerHeight - view.height - view.offsetTop)}px`);
    place();
    view.addEventListener('resize', place);
    view.addEventListener('scroll', place);
    return () => { view.removeEventListener('resize', place); view.removeEventListener('scroll', place); el.style.removeProperty('--cp-kb'); };
  }, [open]);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!open) return;
    if (event.key === 'Escape') { event.stopPropagation(); close(); return; }
    if ((event.key === 'PageDown' || event.key === 'PageUp') && !(event.target instanceof HTMLTextAreaElement)) event.preventDefault();
    if (event.key !== 'Tab' || !shell.current) return;
    // Focus is kept in the panel: Tab from the last control goes to the first, and back
    const stops = [...shell.current.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled)')]
      .filter((el) => !el.closest('[inert]') && el.getClientRects().length > 0);
    const first = stops[0], last = stops[stops.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  };

  const Drawing = { corner: Corner, bar: Bar, card: CardShaped }[variant];
  return (
    <>
      {/* A press outside closes the panel. The press itself must not take focus, which goes back to the button */}
      <div ref={scrim} className="cp-scrim" data-open={open ? '' : undefined} onMouseDown={(event) => event.preventDefault()} onPointerDown={close} />
      <div
        ref={shell}
        className="cp-shell"
        data-variant={variant}
        data-open={open ? '' : undefined}
        data-tall={variant === 'bar' && (review || capture.isReading) ? '' : undefined}
        role={open ? 'dialog' : undefined}
        aria-modal={open ? true : undefined}
        aria-label={open ? NAMES[variant] : undefined}
        onKeyDown={onKeyDown}
      >
        <div ref={body} className="cp-body" {...(open ? {} : { inert: '' })}>
          <Drawing c={capture} onSave={save} />
        </div>
        <button ref={fab} type="button" className="cp-fab" aria-label={open ? 'Close' : 'Add a resource'} aria-expanded={open} onClick={() => (open ? close() : setOpen(true))}>
          <Plus />
        </button>
      </div>
    </>
  );
}

type DrawingProps = { c: Capture; onSave: () => void };

/* ── Parts the three drawings share ── */

/** A stretch of the panel that opens and shuts. Its row grows; what is in it is laid out once and never stretched. */
function Reveal({ open, children }: { open: boolean; children: React.ReactNode }) {
  return (
    <div className="cp-reveal" data-open={open ? '' : undefined}>
      <div className="cp-reveal__in" {...(open ? {} : { inert: '' })}>{children}</div>
    </div>
  );
}

function More({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="cp-more" aria-expanded={open} onClick={() => setOpen(!open)}><ChevronDown />{label}</button>
      <Reveal open={open}><div className="cp-stack">{children}</div></Reveal>
    </>
  );
}

const Kind = () => (
  <div className="cp-kind" role="group" aria-label="What to save">
    <span className="cp-kind__item" data-on="" aria-current="true"><LinkIcon />Link</span>
    <span className="cp-kind__item" aria-disabled="true"><ImageIcon />Image<small>Coming soon</small></span>
  </div>
);

const AiRead = () => <span className="cp-ai"><Sparkles />AI read</span>;

function Tags({ tags, onAdd, onRemove, placeholder = 'Add a tag' }: { tags: string[]; onAdd: (tag: string) => boolean; onRemove: (tag: string) => void; placeholder?: string }) {
  const [draft, setDraft] = useState('');
  const commit = () => { if (onAdd(draft)) setDraft(''); };
  return (
    <div className="cp-tags">
      {tags.map((tag) => (
        <span key={tag} className="cp-tag">{tag}<button type="button" aria-label={`Remove the tag ${tag}`} onClick={() => onRemove(tag)}><X /></button></span>
      ))}
      <input
        className="cp-tags__input"
        value={draft}
        placeholder={placeholder}
        aria-label="Add a tag"
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ',') { event.preventDefault(); commit(); }
          else if (event.key === 'Backspace' && !draft && tags.length) onRemove(tags[tags.length - 1]);
        }}
      />
    </div>
  );
}

const Notes = ({ c }: { c: Capture }) => (
  <label className="cp-f"><span>Notes <i>(optional)</i></span>
    <textarea rows={2} value={c.notes} placeholder="What is this about? Why are you saving it?" onChange={(event) => c.setNotes(event.target.value)} />
  </label>
);

/** The link field. Enter reads the link; so does pasting one, where `readOnPaste` is set. */
function LinkInput({ c, readOnPaste, className = 'cp-link__input' }: { c: Capture; readOnPaste?: boolean; className?: string }) {
  return (
    <input
      className={className}
      data-autofocus=""
      type="url"
      inputMode="url"
      autoComplete="off"
      autoCapitalize="off"
      spellCheck={false}
      value={c.url}
      disabled={c.isReading}
      placeholder="Paste a link"
      aria-label="Link to save"
      onChange={(event) => c.setUrl(event.target.value)}
      onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); c.read(); } }}
      onPaste={readOnPaste ? (event) => {
        const pasted = event.clipboardData.getData('text').trim();
        if (!pasted || /\s/.test(pasted) || c.url) return;
        event.preventDefault();
        c.setUrl(pasted);
        c.read(pasted);
      } : undefined}
    />
  );
}

/** What the review step keeps behind "More details": everything the dialog lets you correct today. */
function Details({ c }: { c: Capture }) {
  const m = c.metadata;
  const [point, setPoint] = useState('');
  if (!m) return null;
  const select = (key: 'source_type' | 'sentiment' | 'intent', label: string, options: string[]) => (
    <label className="cp-f"><span>{label}</span>
      <select value={m[key]} onChange={(event) => c.updateMeta(key, event.target.value)}>
        {(options.includes(m[key]) ? options : [m[key], ...options]).map((option) => <option key={option} value={option}>{option.replace(/_/g, ' ')}</option>)}
      </select>
    </label>
  );
  const addPoint = () => { if (point.trim()) { c.updateMeta('key_points', [...m.key_points, point.trim()]); setPoint(''); } };
  return (
    <>
      <label className="cp-f"><span>Summary</span><textarea rows={3} value={m.summary} onChange={(event) => c.updateMeta('summary', event.target.value)} /></label>
      <div className="cp-f2">{select('source_type', 'Type', SOURCE_TYPES)}{select('sentiment', 'Sentiment', SENTIMENTS)}</div>
      <div className="cp-f2">
        {select('intent', 'Intent', INTENTS)}
        <label className="cp-f"><span>Main topic</span><input value={m.main_topic} onChange={(event) => c.updateMeta('main_topic', event.target.value)} /></label>
      </div>
      <div className="cp-f2">
        <label className="cp-f"><span>Author</span><input value={m.author ?? ''} placeholder="Unknown" onChange={(event) => c.updateMeta('author', event.target.value || null)} /></label>
        <label className="cp-f"><span>Published</span><input value={m.published_date ?? ''} placeholder="YYYY-MM-DD" onChange={(event) => c.updateMeta('published_date', event.target.value || null)} /></label>
      </div>
      <div className="cp-f"><span>Key points</span>
        {m.key_points.map((text, i) => (
          <div key={i} className="cp-point">
            <input value={text} aria-label={`Key point ${i + 1}`} onChange={(event) => c.updateMeta('key_points', m.key_points.map((old, at) => (at === i ? event.target.value : old)))} />
            <button type="button" aria-label={`Remove key point ${i + 1}`} onClick={() => c.updateMeta('key_points', m.key_points.filter((_, at) => at !== i))}><X /></button>
          </div>
        ))}
        <input value={point} placeholder="Add a key point" aria-label="Add a key point" onChange={(event) => setPoint(event.target.value)} onBlur={addPoint} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addPoint(); } }} />
      </div>
    </>
  );
}

/** The save as it will be kept: its picture, its title (which can be corrected here) and its site. */
function Preview({ c }: { c: Capture }) {
  const m = c.metadata;
  return (
    <div className="cp-preview">
      <div className="cp-preview__thumb">
        {m?.preview_image ? <img src={m.preview_image} alt="" /> : m ? <LinkIcon /> : <span className="shimmer" />}
      </div>
      <div className="cp-preview__words">
        {m ? (
          <textarea className="cp-preview__title" data-review-focus="" rows={2} value={m.title} aria-label="Title" onChange={(event) => c.updateMeta('title', event.target.value)} />
        ) : (
          <div className="cp-preview__title cp-preview__bars"><span className="shimmer" /><span className="shimmer" /></div>
        )}
        <p className="cp-preview__site">{m ? <><span>{hostOf(c.url)}</span><AiRead /></> : 'Reading the link…'}</p>
      </div>
    </div>
  );
}

function Actions({ c, onSave }: DrawingProps) {
  const saving = c.step === 'saving';
  return (
    <div className="cp-actions">
      {c.step === 'input' ? (
        <button type="button" className="cp-btn cp-btn--primary" disabled={!c.url.trim() || c.isReading} onClick={() => c.read()}>
          {c.isReading ? <Loader2 className="cp-spin" /> : <Sparkles />}{c.isReading ? 'Reading the link…' : 'Read link'}
        </button>
      ) : (
        <>
          <button type="button" className="cp-btn" disabled={saving} onClick={c.back}><ArrowLeft />Back</button>
          <button type="button" className="cp-btn cp-btn--primary" disabled={saving} onClick={onSave}>
            {saving && <Loader2 className="cp-spin" />}{saving ? 'Saving…' : 'Save to brain'}
          </button>
        </>
      )}
    </div>
  );
}

/* ── 1. Corner panel: the link field and one action; the rest behind "Add details" ── */
function Corner({ c, onSave }: DrawingProps) {
  const review = c.step !== 'input';
  return (
    <div className="cp-pad">
      <div className="cp-head">
        <h2 className="cp-title">{review ? 'Review and save' : 'Save a link'}</h2>
        {!review && <Kind />}
      </div>
      <Reveal open={!review}>
        <div className="cp-stack">
          <label className="cp-link"><LinkIcon /><LinkInput c={c} /></label>
          <More label="Add details">
            <div className="cp-f"><span>Tags <i>(optional)</i></span><Tags tags={c.inputTags} onAdd={c.addInputTag} onRemove={c.removeInputTag} /></div>
            <Notes c={c} />
          </More>
        </div>
      </Reveal>
      <Reveal open={review}>
        <div className="cp-stack">
          <Preview c={c} />
          <Tags tags={c.metadata?.tags ?? []} onAdd={c.addTag} onRemove={c.removeTag} />
          <More label="More details"><Details c={c} /></More>
        </div>
      </Reveal>
      <Actions c={c} onSave={onSave} />
    </div>
  );
}

/* ── 2. Bar: one line along the bottom; what will be saved rises above it ── */
function Bar({ c, onSave }: DrawingProps) {
  const review = c.step !== 'input';
  const saving = c.step === 'saving';
  const [details, setDetails] = useState(false);
  return (
    <>
      <Reveal open={review || c.isReading}>
        <div className="cp-above cp-stack">
          <Preview c={c} />
          {/* Its place is kept while the link is read, so the block is one size before and after */}
          <div style={{ display: 'grid', visibility: c.metadata ? 'visible' : 'hidden' }}><More label="More details"><Details c={c} /></More></div>
        </div>
      </Reveal>
      <Reveal open={!review && !c.isReading && details}>
        <div className="cp-above cp-stack">
          <div className="cp-head"><h2 className="cp-title">Save a link</h2><Kind /></div>
          <div className="cp-f"><span>Tags <i>(optional)</i></span><Tags tags={c.inputTags} onAdd={c.addInputTag} onRemove={c.removeInputTag} /></div>
          <Notes c={c} />
        </div>
      </Reveal>
      <div className="cp-line">
        {review ? (
          <>
            <Tags tags={c.metadata?.tags ?? []} onAdd={c.addTag} onRemove={c.removeTag} />
            <button type="button" className="cp-btn cp-btn--icon" aria-label="Back to the link" disabled={saving} onClick={c.back}><ArrowLeft /></button>
            <button type="button" className="cp-btn cp-btn--primary" disabled={saving} onClick={onSave}>{saving && <Loader2 className="cp-spin" />}{saving ? 'Saving…' : 'Save'}</button>
          </>
        ) : (
          <>
            {c.isReading ? <Loader2 className="cp-line__icon cp-spin" /> : <LinkIcon className="cp-line__icon" />}
            <LinkInput c={c} readOnPaste className="cp-line__input" />
            <button type="button" className="cp-btn cp-btn--icon" aria-label="Tags and notes" aria-expanded={details} disabled={c.isReading} onClick={() => setDetails(!details)}><SlidersHorizontal /></button>
            <button type="button" className="cp-btn cp-btn--primary" disabled={!c.url.trim() || c.isReading} onClick={() => c.read()}>Read</button>
          </>
        )}
      </div>
    </>
  );
}

/* ── 3. The card it will make: empty at first, it fills in when the link is read ── */
function CardShaped({ c, onSave }: DrawingProps) {
  const review = c.step !== 'input';
  const m = c.metadata;
  const [today] = useState(() => new Date().toISOString());
  return (
    <div className="cp-cardpad">
      <div className="cp-frame" data-state={review ? 'read' : c.isReading ? 'reading' : 'empty'}>
        {review && m?.preview_image && <img src={m.preview_image} alt="" />}
        {review && !m?.preview_image && <p className="cp-frame__words">{m?.title}</p>}
        <p className="cp-frame__hint"><LinkIcon />Its picture, title and site fill in when the link is read</p>
        <span className="cp-frame__wait shimmer" />
        <div className="cp-frame__kind"><Kind /></div>
      </div>
      <div className="cp-words">
        {/* The title's place holds the link until it has been read, then the title, which is corrected here */}
        <textarea
          className="cp-words__title"
          data-autofocus=""
          data-review-focus=""
          rows={2}
          spellCheck={review}
          autoCapitalize="off"
          disabled={c.isReading}
          value={review ? m?.title ?? '' : c.url}
          placeholder="Paste a link"
          aria-label={review ? 'Title' : 'Link to save'}
          onChange={(event) => (review ? c.updateMeta('title', event.target.value) : c.setUrl(event.target.value.replace(/\n/g, '')))}
          onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); if (!review) c.read(); } }}
          onPaste={(event) => {
            const pasted = event.clipboardData.getData('text').trim();
            if (review || !pasted || /\s/.test(pasted) || c.url) return;
            event.preventDefault();
            c.setUrl(pasted);
            c.read(pasted);
          }}
        />
        <p className="cp-words__meta">
          {review ? <><time>{formatDate(today)}</time><i aria-hidden /><span>{hostOf(c.url)}</span><AiRead /></> : c.isReading ? 'Reading the link…' : 'Its site and date appear here'}
        </p>
        <Tags tags={c.tags} onAdd={review ? c.addTag : c.addInputTag} onRemove={review ? c.removeTag : c.removeInputTag} />
        <Reveal open={!review}><More label="Add a note"><Notes c={c} /></More></Reveal>
        <Reveal open={review}><More label="More details"><Details c={c} /></More></Reveal>
      </div>
      <Actions c={c} onSave={onSave} />
    </div>
  );
}
