import { ExternalLink, Link2, Loader2, Square } from 'lucide-react';
import type { Content } from '@/lib/api';
import { thumbnailOf } from '@/components/brain/content';
import { SharePanel as ChosenPanel, CopyIcon, LinkField, Swap, savesWord as count } from '@/components/brain/SharePanel';
import './proto.css';

/**
 * The share panel in two drawings, for /prototype/share. A (led by a switch) was the one chosen and
 * is the app's own panel now (components/brain/SharePanel): this file passes it through. B, led by
 * the link, is drawn here from the same parts.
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

export function SharePanel(props: SharePanelProps) {
  if (props.variant === 'switch') {
    const { variant: _chosen, saves, ...rest } = props;
    return <ChosenPanel {...rest} count={saves.length} />;
  }
  return <LinkLed {...props} />;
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
      <LinkField
        className="sp-field--big"
        url={shared ? url : null}
        copied={copied}
        waiting={pending && !shared}
        end={<span className="sp-copy"><CopyIcon copied={copied} /><Swap show={copied ? 1 : 0} options={['Copy', 'Copied']} /></span>}
        onCopy={onCopy}
      >
        No link yet
      </LinkField>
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
