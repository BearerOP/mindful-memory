import { Check, Copy, ExternalLink, Link2, Loader2, Square } from 'lucide-react';
import type { Content } from '@/lib/api';
import { thumbnailOf } from './SaveCard';
import './proto.css';

/**
 * What goes inside the header's share popover, redrawn two ways. It is given the same facts
 * ShareBrainPopover works from (shared or not, saving, the address) plus the saves a visitor
 * will see, and every state is one box size: nothing is added or taken away, only swapped in place.
 */
export interface SharePanelProps {
  variant: 'switch' | 'link';
  shared: boolean;
  /** A change is on its way to the server. With `shared` false this is "turning on". */
  pending: boolean;
  /** The public address, or null while the collection is private. */
  url: string | null;
  copied: boolean;
  /** The saves a visitor will see, newest first. */
  saves: Content[];
  onShare: (share: boolean) => void;
  onCopy: () => void;
}

/**
 * The address in two parts: all but its last six characters, and those six. The first part is the
 * one that is cut when the field is too narrow, so the cut falls in the middle and both ends read:
 * "query.bearerop.in/shared/3fa9c…d41e07".
 */
export function splitLink(url: string): [head: string, tail: string] {
  const shown = url.replace(/^https?:\/\//, '');
  return shown.length > 12 ? [shown.slice(0, -6), shown.slice(-6)] : ['', shown];
}

const Swap = ({ show, options }: { show: number; options: React.ReactNode[] }) => (
  <span className="sp-swap">
    {options.map((child, i) => (
      <span key={i} data-off={i === show ? undefined : ''} aria-hidden={i !== show}>{child}</span>
    ))}
  </span>
);

const CopyIcon = ({ copied }: { copied: boolean }) => (
  <span className="sp-icons" aria-hidden>
    <Copy data-off={copied ? '' : undefined} />
    <Check data-off={copied ? undefined : ''} />
  </span>
);

export function SharePanel(props: SharePanelProps) {
  return props.variant === 'switch' ? <SwitchLed {...props} /> : <LinkLed {...props} />;
}

function LinkField({ url, copied, pending, big, onCopy, children }: { url: string | null; copied: boolean; pending: boolean; big?: boolean; onCopy: () => void; children: React.ReactNode }) {
  const cls = `sp-field${big ? ' sp-field--big' : ''}`;
  if (!url) {
    return (
      <div className={cls} data-empty="">
        {pending ? <span className="sp-field__wait shimmer" /> : <span className="sp-field__text">{children}</span>}
      </div>
    );
  }
  const [head, tail] = splitLink(url);
  return (
    <button type="button" className={cls} data-copied={copied ? '' : undefined} title={url} aria-label={copied ? 'Link copied' : `Copy the link, ${url}`} onClick={onCopy}>
      <span className="sp-field__text"><span className="sp-field__head">{head}</span><span className="sp-field__tail">{tail}</span></span>
      {big ? (
        <span className="sp-copy"><CopyIcon copied={copied} /><Swap show={copied ? 1 : 0} options={['Copy', 'Copied']} /></span>
      ) : (
        <span className="sp-field__icon"><CopyIcon copied={copied} /></span>
      )}
    </button>
  );
}

const count = (n: number) => `${n} ${n === 1 ? 'save' : 'saves'}`;

/** A: led by a switch. The switch says what is true, the line under it says it in words. */
function SwitchLed({ shared, pending, url, copied, saves, onShare, onCopy }: SharePanelProps) {
  const on = pending ? !shared : shared;
  const status = pending ? (shared ? 3 : 2) : shared ? 1 : 0;
  return (
    <div className="sp">
      <div className="sp__head">
        <h2 className="sp__title">Share your brain</h2>
        <button type="button" role="switch" aria-checked={on} aria-label="Share your brain" disabled={pending} data-pending={pending ? '' : undefined} className="sp-switch" onClick={() => onShare(!shared)}>
          <span className="sp-switch__thumb"><Loader2 /></span>
        </button>
      </div>
      <p className="sp__status" aria-live="polite">
        <span className="sp-dot" data-on={shared && !pending ? '' : undefined} />
        <Swap show={status} options={[
            <><b>Private.</b> Only you can open it.</>,
            <><b>Public.</b> Anyone with the link can look.</>,
            <>Making your link…</>,
            <>Taking the link down…</>,
          ]} />
      </p>
      <LinkField url={shared ? url : null} copied={copied} pending={pending && !shared} onCopy={onCopy}>Turn sharing on to get a link</LinkField>
      <div className="sp__foot">
        <Swap show={copied ? 2 : shared ? 1 : 0} options={[
            <><b>{count(saves.length)}</b> would be visible</>,
            <><b>{count(saves.length)}</b> visible, view only</>,
            <><b>Link copied.</b> Paste it anywhere.</>,
          ]} />
        <a className="sp-open" href={url ?? undefined} target="_blank" rel="noopener noreferrer" aria-disabled={!shared || !url} tabIndex={shared && url ? undefined : -1}>
          Open <ExternalLink />
        </a>
      </div>
    </div>
  );
}

/** B: led by the link. Under it, a strip of what a visitor will see; stopping is a button of its own. */
function LinkLed({ shared, pending, url, copied, saves, onShare, onCopy }: SharePanelProps) {
  const shown = saves.slice(0, 3);
  const rest = saves.length - shown.length;
  return (
    <div className="sp">
      <div className="sp__head">
        <h2 className="sp__title">Share your brain</h2>
        <span className="sp-chip" data-on={shared ? '' : undefined}>
          <span className="sp-dot" data-on={shared ? '' : undefined} />
          <Swap show={shared ? 1 : 0} options={['Private', 'Public']} />
        </span>
      </div>
      <LinkField big url={shared ? url : null} copied={copied} pending={pending && !shared} onCopy={onCopy}>No link yet</LinkField>
      <div className="sp-strip">
        <div className="sp-strip__thumbs" aria-hidden>
          {shown.map((item) => {
            const picture = thumbnailOf(item);
            return <span key={item.contentId} className="sp-strip__thumb">{picture ? <img src={picture} alt="" /> : <Link2 />}</span>;
          })}
          {rest > 0 && <span className="sp-strip__thumb">+{rest}</span>}
        </div>
        <p className="sp-strip__text" style={{ margin: 0 }}>
          <b><Swap show={shared ? 1 : 0} options={['A visitor would see', 'A visitor sees']} /></b>
          <span>{count(saves.length)}, view only</span>
        </p>
      </div>
      <div className="sp-actions">
        {shared ? (
          <>
            <a className="sp-btn" href={url ?? undefined} target="_blank" rel="noopener noreferrer">Open the page <ExternalLink /></a>
            <button type="button" className="sp-btn sp-btn--stop" disabled={pending} onClick={() => onShare(false)}>
              {pending ? <Loader2 className="sp-spin" /> : <Square />}
              Stop sharing
            </button>
          </>
        ) : (
          <button type="button" className="sp-btn sp-btn--primary" disabled={pending} onClick={() => onShare(true)}>
            {pending ? <Loader2 className="sp-spin" /> : <Link2 />}
            <Swap show={pending ? 1 : 0} options={['Create a share link', 'Creating your link…']} />
          </button>
        )}
      </div>
    </div>
  );
}
