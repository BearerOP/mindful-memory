import { useState } from 'react';
import { ArrowLeft, Image as ImageIcon, Link as LinkIcon, Loader2, SlidersHorizontal, Sparkles } from 'lucide-react';
import type { Content } from '@/lib/api';
import { formatDate, hostOf } from '@/components/brain/content';
import { useCapture, type CaptureServices } from '@/hooks/useCapture';
import { Actions, AiRead, CaptureShell, Corner, Details, LinkInput, More, Notes, Preview, Reveal, Tags, type DrawingProps } from '@/components/brain/CapturePanel';
import './proto.css';

/**
 * The capture panel in three drawings, for /prototype/capture. The corner panel was the one chosen
 * and is the app's own now (components/brain/CapturePanel), with the shell and the parts all three
 * share; the bar and the card are drawn here from those parts.
 */
/** The bar and the card were drawn for links alone, and stay as they were. */
const Kind = () => (
  <div className="cp-kind">
    <span className="cp-kind__item" data-on=""><LinkIcon />Link</span>
    <span className="cp-kind__item"><ImageIcon />Image</span>
  </div>
);

export type CaptureVariant = 'corner' | 'bar' | 'card';

interface CapturePanelProps {
  variant: CaptureVariant;
  services: CaptureServices;
  onSaved?: (content: Omit<Content, 'userId'>) => void;
}

export function CapturePanel({ variant, services, onSaved }: CapturePanelProps) {
  const [open, setOpen] = useState(false);
  const capture = useCapture(services, { onSaved });
  const review = capture.step !== 'input';
  const close = () => setOpen(false);
  const save = async () => { if (await capture.save()) close(); };
  const Drawing = { corner: Corner, bar: Bar, card: CardShaped }[variant];
  return (
    <CaptureShell capture={capture} open={open} onOpenChange={setOpen} label="Save a link" variant={variant} tall={variant === 'bar' && (review || capture.isReading)} wide={variant === 'corner' && review}>
      <Drawing c={capture} open={open} onSave={save} onClose={close} />
    </CaptureShell>
  );
}

/* ── 2. Bar: one line along the bottom; what will be saved rises above it ── */
function Bar({ c, onSave, onClose }: DrawingProps) {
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
function CardShaped({ c, onSave, onClose }: DrawingProps) {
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
      <Actions c={c} onSave={onSave} onClose={onClose} />
    </div>
  );
}
