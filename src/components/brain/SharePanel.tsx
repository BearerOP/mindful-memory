import { Check, Copy, ExternalLink, Loader2 } from 'lucide-react';
import './share-panel.css';

/**
 * What the header's share popover holds: a switch that makes the collection public or private, a
 * line that says which it is, the link, and how many saves a visitor sees. It is given the facts
 * useBrainShare has and draws them; every state is one box size, so nothing around it moves.
 */
export interface SharePanelProps {
  /** Whether the collection is public. While `loading`, the best guess: what it was last time. */
  shared: boolean;
  /** A change is on its way to the server. With `shared` false this is "turning on". */
  pending: boolean;
  /** The first answer has not arrived: the panel shows the guess and the switch waits. */
  loading?: boolean;
  /** The public address, or null while the collection is private or not yet known. */
  url: string | null;
  copied: boolean;
  /** How many saves a visitor will see. Null when this page does not know. */
  count: number | null;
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

/** Several wordings in one place: the box is as big as the longest, and only the one shown is read out. */
export const Swap = ({ show, options }: { show: number; options: React.ReactNode[] }) => (
  <span className="sp-swap">
    {options.map((child, i) => (
      <span key={i} data-off={i === show ? undefined : ''} aria-hidden={i !== show}>{child}</span>
    ))}
  </span>
);

/** The copy mark gives way to a tick: one fades and shrinks into a blur as the other comes out of it. */
export const CopyIcon = ({ copied }: { copied: boolean }) => (
  <span className="sp-icons" aria-hidden>
    <Copy data-off={copied ? '' : undefined} />
    <Check data-off={copied ? undefined : ''} />
  </span>
);

interface LinkFieldProps {
  url: string | null;
  copied: boolean;
  /** The link is being made or looked up: a bar stands where it will be. */
  waiting: boolean;
  className?: string;
  /** What sits at the field's end. The copy mark unless told otherwise. */
  end?: React.ReactNode;
  onCopy: () => void;
  /** What the empty field says. */
  children: React.ReactNode;
}

/** The link, as one button that copies it. Empty and dashed while there is no link. */
export function LinkField({ url, copied, waiting, className = '', end, onCopy, children }: LinkFieldProps) {
  const cls = `sp-field ${className}`.trim();
  if (!url) {
    return (
      <div className={cls} data-empty="">
        {waiting ? <span className="sp-field__wait shimmer" /> : <span className="sp-field__text">{children}</span>}
      </div>
    );
  }
  const [head, tail] = splitLink(url);
  return (
    <button type="button" className={cls} data-sound="none" data-copied={copied ? '' : undefined} title={url} aria-label={copied ? 'Link copied' : `Copy the link, ${url}`} onClick={onCopy}>
      <span className="sp-field__text"><span className="sp-field__head">{head}</span><span className="sp-field__tail">{tail}</span></span>
      {end ?? <span className="sp-field__icon"><CopyIcon copied={copied} /></span>}
    </button>
  );
}

export const savesWord = (n: number) => `${n} ${n === 1 ? 'save' : 'saves'}`;

export function SharePanel({ shared, pending, loading = false, url, copied, count, onShare, onCopy }: SharePanelProps) {
  // The switch shows where it is going as soon as it is pressed; the words say it is on its way
  const on = pending ? !shared : shared;
  const status = pending ? (shared ? 3 : 2) : shared ? 1 : 0;
  const live = shared && !loading && !!url;
  return (
    <div className="sp">
      <div className="sp__head">
        <h2 className="sp__title">Share your brain</h2>
        <button
          type="button"
          role="switch"
          data-slot="switch"
          aria-checked={on}
          aria-label="Share your brain"
          aria-busy={pending || loading}
          disabled={pending || loading}
          data-pending={pending ? '' : undefined}
          className="sp-switch"
          onClick={() => onShare(!shared)}
        >
          <span className="sp-switch__thumb"><Loader2 /></span>
        </button>
      </div>
      <p className="sp__status" aria-live="polite">
        <span className="sp-dot" data-on={shared && !pending ? '' : undefined} />
        <Swap
          show={status}
          options={[
            <><b>Private.</b> Only you can open it.</>,
            <><b>Public.</b> Anyone with the link can look.</>,
            <>Making your link…</>,
            <>Taking the link down…</>,
          ]}
        />
      </p>
      <LinkField url={shared && !loading ? url : null} copied={copied} waiting={(pending && !shared) || (loading && shared)} onCopy={onCopy}>
        Turn sharing on to get a link
      </LinkField>
      <div className="sp__foot">
        <Swap
          show={copied ? 2 : shared ? 1 : 0}
          options={[
            count === null ? <>Your saves would be visible</> : count === 0 ? <>Nothing saved yet to share</> : <><b>{savesWord(count)}</b> would be visible</>,
            count === null ? <>Your saves are visible, view only</> : <><b>{savesWord(count)}</b> visible, view only</>,
            <><b>Link copied.</b> Paste it anywhere.</>,
          ]}
        />
        <a className="sp-open" href={live ? url! : undefined} target="_blank" rel="noopener noreferrer" aria-disabled={!live} tabIndex={live ? undefined : -1}>
          Open <ExternalLink />
        </a>
      </div>
    </div>
  );
}
