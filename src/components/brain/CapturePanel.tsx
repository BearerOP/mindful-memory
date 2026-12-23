import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronDown, Image as ImageIcon, Link as LinkIcon, Loader2, Plus, ScanText, Sparkles, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { contentApi, extractApi, type Content } from '@/lib/api';
import { INTENTS, SENTIMENTS, SOURCE_TYPES, useCapture, type Capture, type CaptureServices } from '@/hooks/useCapture';
import { TactileButton } from '@/components/craft/tactile-button';
import { playSound } from '@/components/ui/sound';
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
    <CaptureShell capture={capture} open={open} onOpenChange={onOpenChange} label={capture.editing ? 'Edit resource' : 'Save a link'} returnFocus={returnFocus} wide={capture.step !== 'input'}>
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
  /** Room for what was read: the review step's picture and summary. On a phone the panel is already as wide as it goes. */
  wide?: boolean;
  children: React.ReactNode;
}

/** The button that becomes the panel: the growing, the focus, the page held still behind it, and the phone sheet. */
export function CaptureShell({ capture, open, onOpenChange, label, returnFocus, variant, tall, wide, children }: CaptureShellProps) {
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

  // Where Tab stops. A group of radio buttons is one stop: the checked one, or the first when none is
  const stops = () =>
    [...(shell.current?.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled)') ?? [])]
      .filter((el) => !el.closest('[inert]') && el.getClientRects().length > 0)
      .filter((el, _, all) => {
        if (!(el instanceof HTMLInputElement) || el.type !== 'radio') return true;
        const group = all.filter((other): other is HTMLInputElement => other instanceof HTMLInputElement && other.name === el.name);
        return el === (group.find((radio) => radio.checked) ?? group[0]);
      });

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!open) return;
    if (event.key === 'Escape') { event.stopPropagation(); playSound('close'); close(); return; }
    if ((event.key === 'PageDown' || event.key === 'PageUp') && !(event.target instanceof HTMLTextAreaElement)) event.preventDefault();
    if (event.key !== 'Tab') return;
    // Focus is kept in the panel: Tab from the last control goes to the first, and back
    const all = stops();
    const first = all[0], last = all[all.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  };

  // A control that is pressed and then gone (a tag's remove button, "+3 more") leaves focus on the
  // page. The panel's own key handler hears nothing from there, so Tab and Escape are caught here
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (shell.current?.contains(document.activeElement)) return;
      if (event.key === 'Escape') { playSound('close'); onOpenChange(false); }
      else if (event.key === 'Tab') { event.preventDefault(); stops()[0]?.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <>
      {/* A press outside closes the panel. It closes on the click, not the press: this layer has to stay under
          the finger until the tap is over, or the tap's click lands on whatever is beneath it. The press
          itself must not take focus, which goes back to the button */}
      <div ref={scrim} className="cp-scrim" data-slot="capture-close" data-open={open ? '' : undefined} onMouseDown={(event) => event.preventDefault()} onClick={close} />
      <div
        ref={shell}
        className="cp-shell"
        data-variant={variant}
        data-open={open ? '' : undefined}
        data-tall={tall ? '' : undefined}
        data-wide={wide ? '' : undefined}
        role={open ? 'dialog' : undefined}
        aria-modal={open ? true : undefined}
        aria-label={open ? label : undefined}
        onKeyDown={onKeyDown}
      >
        <div ref={body} className="cp-body" {...(open ? {} : { inert: '' })}>
          {children}
        </div>
        <button ref={fab} type="button" className="cp-fab" data-slot="capture-trigger" aria-label={open ? 'Close' : 'Add a resource'} aria-expanded={open} onClick={() => onOpenChange(!open)}>
          <Plus />
        </button>
      </div>
    </>
  );
}

export type DrawingProps = { c: Capture; onSave: () => void; onClose: () => void };

/* ── The parts of the panel ── */

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** A press made with the keyboard. Focus is only moved on for those: on a phone, moving it into a field brings the keyboard up. */
const byKey = (event: React.MouseEvent) => event.detail === 0;

/** A stretch of the panel that opens and shuts. Its row grows; what is in it is laid out once and never stretched. */
export function Reveal({ open, children }: { open: boolean; children: React.ReactNode }) {
  return (
    <div className="cp-reveal" data-open={open ? '' : undefined}>
      <div className="cp-reveal__in" {...(open ? {} : { inert: '' })}>{children}</div>
    </div>
  );
}

/**
 * The middle of the panel, which scrolls when the panel is as tall as the window lets it be. The
 * heading above and the actions below stay where they are. A hairline shows on an edge that has
 * more beyond it.
 */
export function Scroll({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const mark = () => {
      el.toggleAttribute('data-over-top', el.scrollTop > 1);
      el.toggleAttribute('data-over-bottom', el.scrollTop + el.clientHeight < el.scrollHeight - 1);
    };
    mark();
    el.addEventListener('scroll', mark, { passive: true });
    const watch = new ResizeObserver(mark);
    watch.observe(el);
    for (const child of el.children) watch.observe(child);
    return () => { el.removeEventListener('scroll', mark); watch.disconnect(); };
  }, []);
  return <div ref={ref} className="cp-scroll">{children}</div>;
}

export function More({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const follow = useRef(0);
  useEffect(() => () => cancelAnimationFrame(follow.current), []);

  // What opens may open below the fold. The scrolling part follows it as it grows, until this
  // button is at its top or everything is in view, and lets go the moment the person scrolls
  const bringIntoView = () => {
    const el = button.current;
    const box = el?.closest<HTMLElement>('.cp-scroll');
    if (!el || !box) return;
    const from = box.scrollTop;
    const goal = from + el.getBoundingClientRect().top - box.getBoundingClientRect().top - 6;
    const began = performance.now();
    const still = calm();
    const stop = () => { cancelAnimationFrame(follow.current); box.removeEventListener('wheel', stop); box.removeEventListener('touchstart', stop); };
    const step = (now: number) => {
      const t = still ? 1 : Math.min(1, (now - began) / 280);
      const to = Math.min(goal, box.scrollHeight - box.clientHeight);
      if (to > from) box.scrollTop = from + (to - from) * (1 - (1 - t) ** 3);
      if (t < 1) follow.current = requestAnimationFrame(step);
      else stop();
    };
    box.addEventListener('wheel', stop, { passive: true });
    box.addEventListener('touchstart', stop, { passive: true });
    cancelAnimationFrame(follow.current);
    follow.current = requestAnimationFrame(step);
  };

  return (
    <>
      <button
        ref={button}
        type="button"
        className="cp-more"
        data-sound="tick"
        aria-expanded={open}
        onClick={() => { setOpen(!open); if (!open) bringIntoView(); }}
      >
        <ChevronDown />{label}
      </button>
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

interface TagsProps {
  tags: string[];
  onAdd: (tag: string) => boolean;
  onRemove: (tag: string) => void;
  placeholder?: string;
  /** Show this many and keep the rest behind "+3 more". A reader can return a dozen tags, which is six rows of them. */
  fold?: number;
}

export function Tags({ tags, onAdd, onRemove, placeholder = 'Add a tag', fold = 0 }: TagsProps) {
  const [draft, setDraft] = useState('');
  const [all, setAll] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  // Never folded for the sake of one tag: "+1 more" takes the room the tag would
  const folded = fold > 0 && !all && tags.length > fold + 1;
  const shown = folded ? tags.slice(0, fold) : tags;
  // A tag that is added goes to the end of the list, so the list is opened for it to be seen
  const commit = () => { if (onAdd(draft)) { setDraft(''); setAll(true); } };
  // The control that was pressed is about to go, and focus with it: after a key press it moves on to the field
  const keep = (event: React.MouseEvent) => { if (byKey(event)) input.current?.focus({ preventScroll: true }); };
  return (
    <div className="cp-tags">
      {shown.map((tag) => (
        <span key={tag} className="cp-tag">{tag}
          <button type="button" data-slot="tag-remove" aria-label={`Remove the tag ${tag}`} onClick={(event) => { onRemove(tag); keep(event); }}><X /></button>
        </span>
      ))}
      {folded && (
        <button type="button" className="cp-tags__more" data-sound="tick" aria-label={`Show ${tags.length - fold} more tags`} onClick={(event) => { setAll(true); keep(event); }}>
          +{tags.length - fold} more
        </button>
      )}
      <input
        ref={input}
        className="cp-tags__input"
        value={draft}
        placeholder={placeholder}
        aria-label="Add a tag"
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ',') { event.preventDefault(); commit(); }
          else if (event.key === 'Backspace' && !draft && tags.length) {
            // The last tag is taken off, but only one that can be seen
            if (folded) setAll(true);
            else onRemove(tags[tags.length - 1]);
          }
        }}
      />
    </div>
  );
}

/**
 * A text box as tall as what is written in it, so nothing is cut and nothing scrolls inside it.
 * Browsers that can size a field to its content do it from the stylesheet (field-sizing); the
 * rest are measured here, when the words change and when the box changes width.
 */
export function AutoText({ value, className = '', ...props }: Omit<React.ComponentProps<'textarea'>, 'value'> & { value: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || CSS.supports('field-sizing', 'content')) return;
    const fit = () => {
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
    };
    fit();
    let width = el.offsetWidth;
    const watch = new ResizeObserver(() => { if (el.offsetWidth !== width) { width = el.offsetWidth; fit(); } });
    watch.observe(el);
    return () => watch.disconnect();
  }, [value]);
  return <textarea ref={ref} rows={1} className={`cp-auto ${className}`.trim()} value={value} {...props} />;
}

/** Enter does not break a line in a field that holds one thought: a title, a key point. */
const oneThought = (event: React.KeyboardEvent) => { if (event.key === 'Enter') event.preventDefault(); };

export const Notes = ({ c }: { c: Capture }) => (
  <label className="cp-f"><span>Notes <i>(optional)</i></span>
    <AutoText className="cp-area" value={c.notes} placeholder="What is this about? Why are you saving it?" onChange={(event) => c.setNotes(event.target.value)} />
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

export const Summary = ({ c }: { c: Capture }) => (
  <label className="cp-f"><span>Summary</span>
    <AutoText className="cp-area" value={c.metadata?.summary ?? ''} placeholder="What it says, in a few lines" onChange={(event) => c.updateMeta('summary', event.target.value)} />
  </label>
);

/**
 * What the review step keeps behind "More details": everything else the reader found, open to
 * correction. The words come first (key points, topic), then how the save is filed. The summary is
 * at their head unless the step already shows it.
 */
export function Details({ c, summary = true }: { c: Capture; summary?: boolean }) {
  const m = c.metadata;
  const [point, setPoint] = useState('');
  const newPoint = useRef<HTMLInputElement>(null);
  const name = useId();
  if (!m) return null;
  // A value the list does not have (the reader's own word for it) is offered first, so it is not lost
  const offered = (key: 'source_type' | 'sentiment' | 'intent', options: string[]) => {
    const value = m[key] ?? '';
    return !value || options.includes(value) ? options : [value, ...options];
  };
  const select = (key: 'source_type' | 'intent', label: string, options: string[]) => (
    <label className="cp-f"><span>{label}</span>
      <select value={m[key] ?? ''} onChange={(event) => c.updateMeta(key, event.target.value)}>
        {offered(key, options).map((option) => <option key={option} value={option}>{option.replace(/_/g, ' ')}</option>)}
      </select>
    </label>
  );
  const points = m.key_points ?? [];
  const addPoint = () => { if (point.trim()) { c.updateMeta('key_points', [...points, point.trim()]); setPoint(''); } };
  return (
    <>
      {summary && <Summary c={c} />}
      <div className="cp-f" role="group" aria-labelledby={`${name}-points`}><span id={`${name}-points`}>Key points</span>
        <div className="cp-points">
          {points.map((text, i) => (
            <div key={i} className="cp-point">
              <AutoText value={text} aria-label={`Key point ${i + 1}`} onKeyDown={oneThought} onChange={(event) => c.updateMeta('key_points', points.map((old, at) => (at === i ? event.target.value : old)))} />
              <button
                type="button"
                data-slot="point-remove"
                aria-label={`Remove key point ${i + 1}`}
                onClick={(event) => { c.updateMeta('key_points', points.filter((_, at) => at !== i)); if (byKey(event)) newPoint.current?.focus({ preventScroll: true }); }}
              >
                <X />
              </button>
            </div>
          ))}
          <div className="cp-point" data-new="">
            <input ref={newPoint} value={point} placeholder="Add a key point" aria-label="Add a key point" onChange={(event) => setPoint(event.target.value)} onBlur={addPoint} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addPoint(); } }} />
          </div>
        </div>
      </div>
      {/* A topic from the reader is often a whole phrase, so it wraps like the points above it */}
      <label className="cp-f"><span>Main topic</span><AutoText value={m.main_topic ?? ''} onKeyDown={oneThought} onChange={(event) => c.updateMeta('main_topic', event.target.value)} /></label>
      <div className="cp-f2">{select('source_type', 'Type', SOURCE_TYPES)}{select('intent', 'Intent', INTENTS)}</div>
      <div className="cp-f" role="radiogroup" aria-labelledby={`${name}-mood`}><span id={`${name}-mood`}>Sentiment</span>
        <div className="cp-seg">
          {offered('sentiment', SENTIMENTS).map((option) => (
            <label key={option} className="cp-seg__item">
              <input type="radio" name={`${name}-mood`} value={option} checked={(m.sentiment ?? '') === option} onChange={() => c.updateMeta('sentiment', option)} />
              <span>{option.replace(/_/g, ' ')}</span>
            </label>
          ))}
        </div>
      </div>
      <div className="cp-f2">
        <label className="cp-f"><span>Author</span><input value={m.author ?? ''} placeholder="Unknown" onChange={(event) => c.updateMeta('author', event.target.value || null)} /></label>
        <label className="cp-f"><span>Published</span><input value={m.published_date ?? ''} placeholder="YYYY-MM-DD" onChange={(event) => c.updateMeta('published_date', event.target.value || null)} /></label>
      </div>
    </>
  );
}

/**
 * The save as it will be kept: its picture, its title (which can be corrected here) and its site.
 * `large` puts the picture across the panel, over the words. A save without one, or with one that
 * does not load, keeps the small frame beside them: there is nothing to show in a large one.
 */
export function Preview({ c, large = false }: { c: Capture; large?: boolean }) {
  const m = c.metadata;
  const [failed, setFailed] = useState<string | null>(null);
  const picture = m?.preview_image && m.preview_image !== failed ? m.preview_image : null;
  return (
    <div className="cp-preview" data-large={large && picture ? '' : undefined}>
      <div className="cp-preview__thumb">
        {picture ? <img key={picture} src={picture} alt="" onError={() => setFailed(picture)} /> : m ? <LinkIcon /> : <span className="shimmer" />}
      </div>
      <div className="cp-preview__words">
        {m ? (
          // After an AI read the step opens on its Save button (see Actions). The title takes focus
          // where it is the thing to attend to: a read that failed, or a save being changed
          <AutoText className="cp-preview__title" data-review-focus={c.aiRead ? undefined : ''} value={m.title} aria-label="Title" onKeyDown={oneThought} onChange={(event) => c.updateMeta('title', event.target.value)} />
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
  // 14px like the rest of the panel, in the panel's ink, with icons to suit
  const quiet = 'text-sm font-semibold text-[#4a3f35]';
  const main = 'w-full flex-1 text-sm font-semibold';
  return (
    <div className="cp-actions">
      {c.step === 'input' ? (
        // The reading makes its own sound as it starts, whether it was asked for here, with Enter or by a paste
        <TactileButton
          className={main}
          data-sound="none"
          disabled={!c.url.trim() || c.isReading}
          iconStart={c.isReading ? <Loader2 className="cp-spin size-4" /> : <ScanText className="size-4" />}
          onClick={() => c.read()}
        >
          {c.isReading ? 'Reading the link…' : 'Read link'}
        </TactileButton>
      ) : (
        <>
          {/* A save being changed has no link step to go back to */}
          {c.editing ? (
            <TactileButton variant="secondary" className={quiet} disabled={saving} onClick={onClose}>Cancel</TactileButton>
          ) : (
            <TactileButton variant="secondary" className={quiet} disabled={saving} iconStart={<ArrowLeft className="size-4" />} onClick={c.back}>Back</TactileButton>
          )}
          {/* What the reader found is ready to keep as it is, so Enter saves it */}
          <TactileButton
            className={main}
            data-review-focus={c.aiRead ? '' : undefined}
            disabled={saving}
            iconStart={saving ? <Loader2 className="cp-spin size-4" /> : undefined}
            onClick={onSave}
          >
            {saving ? 'Saving…' : c.editing ? 'Save changes' : 'Save to brain'}
          </TactileButton>
        </>
      )}
    </div>
  );
}

/* ── The panel itself: a heading, a middle that scrolls, and the actions. The link field and one
      action at first; the rest behind "Add details" and, once the link is read, "More details" ── */
export function Corner({ c, onSave, onClose }: DrawingProps) {
  const review = c.step !== 'input';
  return (
    <div className="cp-pad">
      <div className="cp-head">
        <h2 className="cp-title">{c.editing ? 'Edit resource' : review ? 'Review and save' : 'Save a link'}</h2>
        {!review && <Kind />}
      </div>
      <Scroll>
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
            <Preview c={c} large />
            <Summary c={c} />
            {/* A new link starts with its tags folded again */}
            <div className="cp-f"><span>Tags</span><Tags key={c.url} tags={c.metadata?.tags ?? []} onAdd={c.addTag} onRemove={c.removeTag} fold={8} /></div>
            <More key={`more ${c.url}`} label="More details"><Details c={c} summary={false} /></More>
          </div>
        </Reveal>
      </Scroll>
      <Actions c={c} onSave={onSave} onClose={onClose} />
    </div>
  );
}
