import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronDown, Image as ImageIcon, Link as LinkIcon, Loader2, Plus, Sparkles, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { contentApi, extractApi, type Content } from '@/lib/api';
import { INTENTS, SENTIMENTS, SOURCE_TYPES, useCapture, type Capture, type CaptureServices } from '@/hooks/useCapture';
import { hostOf } from './content';
import './capture-panel.css';

/**
 * Saving a link, and changing a save, in a panel that grows out of the + button.
 * The button and the panel are one element: closed it is the round button in the page's corner,
 * open it is the panel, and the + turns to become the close mark in the same place.
 */
interface CapturePanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** A save to change. The panel then opens at its review step with that save's fields, and closing it gives focus back to that card's Edit button. */
  editing?: Content | null;
  /** After a save or an update has gone through. */
  onSaved?: () => void;
}

export function CapturePanel({ open, onOpenChange, editing = null, onSaved }: CapturePanelProps) {
  const { getToken } = useAuth();
  const services: CaptureServices = {
    getToken,
    extract: extractApi.extract,
    create: contentApi.create,
    update: contentApi.update,
    // The second reader, as before: tried only when the first one fails
    fallback: async (link) => {
      const { data, error } = await supabase.functions.invoke('analyze-url', { body: { url: link } });
      if (error) throw new Error(error.message);
      return data?.success && data?.analysis ? data.analysis : null;
    },
  };
  const capture = useCapture(services, { onSaved });

  // Opened for a save: its fields go in before the panel is drawn open, so it grows straight to the
  // size of the review step. (Setting state while rendering is how React takes a value from a prop.)
  const [begunFor, setBegunFor] = useState<Content | null>(null);
  if (open && editing && begunFor !== editing) {
    setBegunFor(editing);
    capture.begin(editing);
  } else if (!open && begunFor) {
    setBegunFor(null);
  } else if (open && !editing && capture.editing) {
    // Closed on an edit and opened again from the + before the form was emptied: this is a new save
    capture.reset();
  }
  // The card stays where it was, so its Edit button is found again by the save it belongs to. The
  // save is remembered past the closing (after a save as after a cancel) and forgotten at the next opening
  const editedId = useRef<string | null>(null);
  if (open) editedId.current = editing ? editing.contentId : null;
  const returnFocus = () =>
    editedId.current ? document.querySelector<HTMLElement>(`article[data-content="${CSS.escape(editedId.current)}"] button[aria-label="Edit"]`) : null;

  const close = () => onOpenChange(false);
  const save = async () => { if (await capture.save()) close(); };

  return (
    <CaptureShell capture={capture} open={open} onOpenChange={onOpenChange} label={capture.editing ? 'Edit resource' : 'Save a link'} returnFocus={returnFocus}>
      <Corner c={capture} onSave={save} onClose={close} />
    </CaptureShell>
  );
}

interface CaptureShellProps {
  capture: Capture;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The dialog's name. */
  label: string;
  /** Where focus goes when the panel closes, if not back to the + button. */
  returnFocus?: () => HTMLElement | null;
  /** A prototype's own drawing of the panel names itself here, for its styles. The app leaves these out. */
  variant?: string;
  tall?: boolean;
  children: React.ReactNode;
}

/** The button that becomes the panel: the growing, the focus, the page held still behind it, and the phone sheet. */
export function CaptureShell({ capture, open, onOpenChange, label, returnFocus, variant, tall, children }: CaptureShellProps) {
  const shell = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const fab = useRef<HTMLButtonElement>(null);
  const scrim = useRef<HTMLDivElement>(null);
  const review = capture.step !== 'input';
  const close = () => onOpenChange(false);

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
      // The form is emptied once it is out of sight
      timer = window.setTimeout(() => { el.dataset.phase = 'closed'; capture.reset(); }, 300);
    }
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Focus goes into the panel when it opens, and to the first field of each step. When it closes,
  // focus goes back to where the panel was opened from
  const wasOpen = useRef(false);
  useEffect(() => {
    if (!open) {
      if (wasOpen.current) (returnFocus?.() ?? fab.current)?.focus({ preventScroll: true });
      wasOpen.current = false;
      return;
    }
    wasOpen.current = true;
    const frame = requestAnimationFrame(() => shell.current?.querySelector<HTMLElement>(review ? '[data-review-focus]' : '[data-autofocus]')?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  return (
    <>
      {/* A press outside closes the panel. It closes on the click, not the press: this layer has to stay under
          the finger until the tap is over, or the tap's click lands on whatever is beneath it. The press
          itself must not take focus, which goes back to the button */}
      <div ref={scrim} className="cp-scrim" data-open={open ? '' : undefined} onMouseDown={(event) => event.preventDefault()} onClick={close} />
      <div
        ref={shell}
        className="cp-shell"
        data-variant={variant}
        data-open={open ? '' : undefined}
        data-tall={tall ? '' : undefined}
        role={open ? 'dialog' : undefined}
        aria-modal={open ? true : undefined}
        aria-label={open ? label : undefined}
        onKeyDown={onKeyDown}
      >
        <div ref={body} className="cp-body" {...(open ? {} : { inert: '' })}>
          {children}
        </div>
        <button ref={fab} type="button" className="cp-fab" aria-label={open ? 'Close' : 'Add a resource'} aria-expanded={open} onClick={() => onOpenChange(!open)}>
          <Plus />
        </button>
      </div>
    </>
  );
}

export type DrawingProps = { c: Capture; onSave: () => void; onClose: () => void };

/* ── The parts of the panel ── */

/** A stretch of the panel that opens and shuts. Its row grows; what is in it is laid out once and never stretched. */
export function Reveal({ open, children }: { open: boolean; children: React.ReactNode }) {
  return (
    <div className="cp-reveal" data-open={open ? '' : undefined}>
      <div className="cp-reveal__in" {...(open ? {} : { inert: '' })}>{children}</div>
    </div>
  );
}

export function More({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="cp-more" aria-expanded={open} onClick={() => setOpen(!open)}><ChevronDown />{label}</button>
      <Reveal open={open}><div className="cp-stack">{children}</div></Reveal>
    </>
  );
}

export const Kind = () => (
  <div className="cp-kind" role="group" aria-label="What to save">
    <span className="cp-kind__item" data-on="" aria-current="true"><LinkIcon />Link</span>
    <span className="cp-kind__item" aria-disabled="true"><ImageIcon />Image<small>Coming soon</small></span>
  </div>
);

export const AiRead = () => <span className="cp-ai"><Sparkles />AI read</span>;

export function Tags({ tags, onAdd, onRemove, placeholder = 'Add a tag' }: { tags: string[]; onAdd: (tag: string) => boolean; onRemove: (tag: string) => void; placeholder?: string }) {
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

export const Notes = ({ c }: { c: Capture }) => (
  <label className="cp-f"><span>Notes <i>(optional)</i></span>
    <textarea rows={2} value={c.notes} placeholder="What is this about? Why are you saving it?" onChange={(event) => c.setNotes(event.target.value)} />
  </label>
);

/** The link field. Enter reads the link; so does pasting one, where `readOnPaste` is set. */
export function LinkInput({ c, readOnPaste, className = 'cp-link__input' }: { c: Capture; readOnPaste?: boolean; className?: string }) {
  return (
    <input
      id="url"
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
export function Details({ c }: { c: Capture }) {
  const m = c.metadata;
  const [point, setPoint] = useState('');
  if (!m) return null;
  const select = (key: 'source_type' | 'sentiment' | 'intent', label: string, options: string[]) => {
    // A value the list does not have (the reader's own word for it) is offered first, so it is not lost
    const value = m[key] ?? '';
    return (
      <label className="cp-f"><span>{label}</span>
        <select value={value} onChange={(event) => c.updateMeta(key, event.target.value)}>
          {(!value || options.includes(value) ? options : [value, ...options]).map((option) => <option key={option} value={option}>{option.replace(/_/g, ' ')}</option>)}
        </select>
      </label>
    );
  };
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
        {(m.key_points ?? []).map((text, i) => (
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
export function Preview({ c }: { c: Capture }) {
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
        {/* The mark is only there when the AI did read the link: not after a read that failed, and not when editing */}
        <p className="cp-preview__site">{m ? <><span>{hostOf(c.url)}</span>{c.aiRead && <AiRead />}</> : 'Reading the link…'}</p>
      </div>
    </div>
  );
}

export function Actions({ c, onSave, onClose }: DrawingProps) {
  const saving = c.step === 'saving';
  return (
    <div className="cp-actions">
      {c.step === 'input' ? (
        <button type="button" className="cp-btn cp-btn--primary" disabled={!c.url.trim() || c.isReading} onClick={() => c.read()}>
          {c.isReading ? <Loader2 className="cp-spin" /> : <Sparkles />}{c.isReading ? 'Reading the link…' : 'Read link'}
        </button>
      ) : (
        <>
          {/* A save being changed has no link step to go back to */}
          {c.editing ? (
            <button type="button" className="cp-btn" disabled={saving} onClick={onClose}>Cancel</button>
          ) : (
            <button type="button" className="cp-btn" disabled={saving} onClick={c.back}><ArrowLeft />Back</button>
          )}
          <button type="button" className="cp-btn cp-btn--primary" disabled={saving} onClick={onSave}>
            {saving && <Loader2 className="cp-spin" />}{saving ? 'Saving…' : c.editing ? 'Save changes' : 'Save to brain'}
          </button>
        </>
      )}
    </div>
  );
}

/* ── The panel itself: the link field and one action; the rest behind "Add details" ── */
export function Corner({ c, onSave, onClose }: DrawingProps) {
  const review = c.step !== 'input';
  return (
    <div className="cp-pad">
      <div className="cp-head">
        <h2 className="cp-title">{c.editing ? 'Edit resource' : review ? 'Review and save' : 'Save a link'}</h2>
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
      <Actions c={c} onSave={onSave} onClose={onClose} />
    </div>
  );
}
