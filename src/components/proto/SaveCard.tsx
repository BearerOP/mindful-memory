import { useEffect, useRef, useState } from 'react';
import { motion, useInView, type Transition } from 'framer-motion';
import {
  Youtube, FileText, Image, Video, ShoppingBag, Music, Link as LinkIcon, MessageSquare, Briefcase,
  Pencil, Trash2, Copy, Share2, MoreHorizontal, X,
} from 'lucide-react';
import { sileo } from 'sileo';
import type { Content, ContentType } from '@/lib/api';
import { easeOut, gridItemVariants, layoutMorph } from '@/lib/motion';
import { useNarrow, type ViewMode } from '@/components/brain/layout';
import { ContentCard } from '@/components/brain/ContentCard';
import { ContentCardSkeleton } from '@/components/brain/ContentCardSkeleton';
import { formatDate, hostOf, thumbnailOf } from '@/components/brain/content';
import './proto.css';

export { formatDate, hostOf, thumbnailOf };

/**
 * The saved-link card, redrawn: the picture sits inside the card with even padding and its own
 * rounded corners, and the words under it are a title and one line of date and site.
 * Takes what ContentCard takes, plus which of the four drawings to use. Wide was the one chosen:
 * it is the app's own ContentCard now, and this file only passes it through. The other three live here.
 */
export type CardVariant = 'matted' | 'wide' | 'whole' | 'bare';

export const CARD_VARIANTS: Record<CardVariant, { label: string; ratio: number; face: 'sans' | 'serif'; whole: boolean; thumb: number }> = {
  /** A tall picture, cropped to fill. One line of bold sans. The reference. */
  matted: { label: 'Matted', ratio: 4 / 5, face: 'sans', whole: false, thumb: 60 },
  /** A 16:9 picture, which keeps a link preview to within 3% of each side. Two lines of the serif. Drawn by ContentCard. */
  wide: { label: 'Wide', ratio: 16 / 9, face: 'serif', whole: false, thumb: 108 },
  /** A square. Photographs fill it; a wide preview is shown whole over a blurred copy of itself. */
  whole: { label: 'Uncropped', ratio: 1, face: 'sans', whole: true, thumb: 72 },
  /** No card: a rounded picture, and the words on the page. Wide previews shown whole. */
  bare: { label: 'Bare', ratio: 4 / 3, face: 'serif', whole: true, thumb: 92 },
};

/**
 * A picture at least this wide for its height is a link preview (they are 1.91:1 or 2:1), which has
 * words in it. A 16:9 or 3:2 picture is taken for a photograph and may be cropped.
 */
const WIDE = 1.85;

/** The card's corner, its padding, and the picture's corner: the last is the first less the second, so the curves are concentric. */
function shapeOf(variant: CardVariant, viewMode: ViewMode, narrow: boolean) {
  if (variant === 'bare') return viewMode === 'list' ? { card: 14, pad: 0, media: 10 } : { card: 0, pad: 0, media: narrow ? 14 : 18 };
  if (viewMode === 'list') return { card: 16, pad: 7, media: 9 };
  return narrow ? { card: 17, pad: 6, media: 11 } : { card: 22, pad: 10, media: 12 };
}

const typeIcons: Record<ContentType, React.ReactNode> = {
  youtube: <Youtube />, article: <FileText />, image: <Image />, video: <Video />, product: <ShoppingBag />,
  audio: <Music />, link: <LinkIcon />, social: <MessageSquare />, portfolio: <Briefcase />,
};

interface SaveCardProps {
  content: Content;
  index: number;
  viewMode?: ViewMode;
  variant?: CardVariant;
  /** Set by a page that can switch between the grid and the rows: the card and its parts then travel. */
  morphGroup?: string;
  /** Anything else that re-flows the list, such as a filter. The cards that stay travel when it changes. */
  layoutKey?: string;
  /** How that travel is timed. The grid-to-rows spring unless told otherwise. */
  travel?: Transition;
  /** 'fade' for a card that comes back into a list already on screen: no rise, no wave. */
  enter?: 'rise' | 'fade';
  onDelete?: (contentId: string) => void;
  onEdit?: (content: Content) => void;
}

const fadeIn = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { duration: 0.2, ease: easeOut } } };

/** The chosen drawing is the app's card; the rest are drawn here. */
export function SaveCard(props: SaveCardProps) {
  if (props.variant === 'wide') {
    const { variant: _chosen, ...rest } = props;
    return <ContentCard {...rest} />;
  }
  return <ProtoCard {...props} />;
}

function ProtoCard({
  content, index, viewMode = 'grid', variant = 'matted', morphGroup, layoutKey = '', travel = layoutMorph, enter = 'rise', onDelete, onEdit,
}: SaveCardProps) {
  const spec = CARD_VARIANTS[variant];
  const narrow = useNarrow();
  // Decided as the card mounts. A page changes `enter` once its first cards are in; if these cards
  // changed with it mid-rise they would stop 8px short of their places
  const [entrance] = useState(() => (enter === 'fade' ? fadeIn : gridItemVariants));
  const shape = shapeOf(variant, viewMode, narrow);
  // 'photo' or 'wide' once the picture has loaded and its proportions are known
  const [picture, setPicture] = useState<'photo' | 'wide' | null>(null);
  const [failed, setFailed] = useState(false);
  // On a phone the grid is two narrow columns: four buttons would cover the picture, so they fold behind one
  const [unfolded, setUnfolded] = useState(false);
  const pillRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!unfolded) return;
    const away = (event: PointerEvent) => { if (!pillRef.current?.contains(event.target as Node)) setUnfolded(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [unfolded]);

  // Layout is measured only when the view or the filter changes, and only for cards on or near the screen
  const cardRef = useRef<HTMLElement>(null);
  const nearScreen = useInView(cardRef, { margin: '300px 0px 300px 0px' });
  const morph = (part: string) =>
    morphGroup
      ? { layoutId: `${morphGroup}-${part}-${content.contentId}`, layoutDependency: nearScreen ? `${viewMode}|${layoutKey}` : 'off-screen' }
      : {};

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(content.link);
      sileo.success({ title: 'Link copied!', description: 'URL has been copied to your clipboard.' });
    } catch {
      sileo.error({ title: 'Could not copy', description: 'Open the link and copy its address instead.' });
    }
  };
  const share = () => {
    // Closing the share sheet rejects the promise. That is a choice, not a failure
    if (navigator.share) navigator.share({ title: content.title, url: content.link }).catch(() => {});
    else copy();
  };

  const thumbnail = failed ? null : thumbnailOf(content);
  // Video frames are 16:9 and carry their titles too
  const whole = spec.whole && (picture === 'wide' || (picture !== null && (content.type === 'youtube' || content.type === 'video')));
  const host = hostOf(content.link);

  return (
    <motion.article
      ref={cardRef}
      variants={entrance}
      custom={index}
      {...morph('card')}
      transition={{ layout: travel }}
      // Set here, not in a class, so the corners stay round while the card is stretched between views
      style={{ borderRadius: shape.card, '--sv-pad': `${shape.pad}px`, '--sv-r': `${shape.card}px`, '--sv-ratio': spec.ratio, '--sv-thumb': `${spec.thumb}px` } as React.CSSProperties}
      className="sv-card"
      data-variant={variant}
      data-view={viewMode}
      // iOS only shows :active on an element that listens for touches
      onTouchStart={noop}
    >
      <motion.div
        {...morph('media')}
        initial={false}
        animate={{ borderRadius: shape.media }}
        transition={{ layout: travel, borderRadius: travel }}
        className="sv-media"
      >
        <div className="sv-zoom">
          {thumbnail ? (
            <>
              {whole && <img src={thumbnail} alt="" aria-hidden draggable={false} className="sv-blur" data-loaded="" />}
              <img
                src={thumbnail}
                alt=""
                loading="lazy"
                draggable={false}
                className="sv-img"
                data-fit={whole ? 'whole' : 'cover'}
                data-loaded={picture ? '' : undefined}
                onLoad={(event) => setPicture(event.currentTarget.naturalWidth / event.currentTarget.naturalHeight >= WIDE ? 'wide' : 'photo')}
                onError={() => setFailed(true)}
              />
            </>
          ) : (
            <div className="sv-blank">
              <span className="sv-blank__site">{typeIcons[content.type] ?? <LinkIcon />}<span>{host}</span></span>
              <p className="sv-blank__words font-serif-premium">{content.title}</p>
              <span className="sv-blank__mark">{typeIcons[content.type] ?? <LinkIcon />}</span>
            </div>
          )}
        </div>
      </motion.div>

      <div className="sv-body">
        <motion.h3 {...morph('title')} layout="position" transition={{ layout: travel }} className={`sv-title${spec.face === 'serif' ? ' font-serif-premium' : ''}`} data-face={spec.face}>
          {/* The link is stretched over the whole card, so a click anywhere but a button opens it */}
          <a href={content.link} target="_blank" rel="noopener noreferrer" title={content.title} draggable={false} className="sv-link">
            {content.title}
          </a>
        </motion.h3>
        <motion.p {...morph('meta')} layout="position" transition={{ layout: travel }} className="sv-meta">
          <time dateTime={content.createdAt}>{formatDate(content.createdAt)}</time>
          <i aria-hidden />
          <span>{host}</span>
        </motion.p>
      </div>

      {/* Above the stretched link, so the buttons take their own clicks. Over the picture's corner in
          the grid, where they wait for hover or keyboard focus; in line in the rows and always there on touch */}
      <motion.div {...morph('actions')} layout="position" transition={{ layout: travel }} className="sv-actions">
        {/* Motion owns the outer box while it travels, so what fades and folds is this inner one */}
        <div ref={pillRef} className="sv-pill" data-many={onEdit || onDelete ? '' : undefined} data-open={unfolded ? '' : undefined}>
          {onEdit && <Act label="Edit" onClick={() => onEdit(content)}><Pencil /></Act>}
          {onDelete && <Act label="Delete" danger onClick={() => onDelete(content.contentId)}><Trash2 /></Act>}
          <Act label="Copy link" onClick={copy}><Copy /></Act>
          <Act label="Share" onClick={share}><Share2 /></Act>
          <button type="button" className="sv-act sv-more" aria-label={unfolded ? 'Fewer actions' : 'More actions'} aria-expanded={unfolded} onClick={() => setUnfolded((now) => !now)}>
            {unfolded ? <X /> : <MoreHorizontal />}
          </button>
        </div>
      </motion.div>
    </motion.article>
  );
}

const noop = () => {};

function Act({ label, danger, onClick, children }: { label: string; danger?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className="sv-act" data-danger={danger ? '' : undefined}>
      {children}
    </button>
  );
}

/** A card that has not loaded yet: the card's own boxes and classes, so it is the card's size in both views. */
export function SaveCardSkeleton(props: { viewMode?: ViewMode; variant?: CardVariant; actions?: 2 | 4 }) {
  if (props.variant === 'wide') return <ContentCardSkeleton viewMode={props.viewMode} actions={props.actions} />;
  return <ProtoSkeleton {...props} />;
}

function ProtoSkeleton({ viewMode = 'grid', variant = 'matted', actions = 4 }: { viewMode?: ViewMode; variant?: CardVariant; actions?: 2 | 4 }) {
  const spec = CARD_VARIANTS[variant];
  const shape = shapeOf(variant, viewMode, useNarrow());
  return (
    <div
      aria-hidden
      className="sv-card sv-card--skeleton"
      data-variant={variant}
      data-view={viewMode}
      style={{ borderRadius: shape.card, '--sv-pad': `${shape.pad}px`, '--sv-ratio': spec.ratio, '--sv-thumb': `${spec.thumb}px` } as React.CSSProperties}
    >
      <div className="sv-media shimmer" style={{ borderRadius: shape.media }} />
      <div className="sv-body">
        <div className="sv-title" data-face={spec.face}>
          <span className="sv-bar shimmer" style={{ width: '82%', height: 12 }} />
          {spec.face === 'serif' && viewMode === 'grid' && <span className="sv-bar shimmer" style={{ width: '54%', height: 12 }} />}
        </div>
        <div className="sv-meta"><span className="sv-bar shimmer" style={{ width: 118, height: 9, flexShrink: 1 }} /></div>
      </div>
      {viewMode === 'list' && (
        <div className="sv-actions">
          <div className="sv-pill">
            {Array.from({ length: actions }, (_, i) => (
              <span key={i} className="sv-act"><span className="sv-bar shimmer" style={{ width: 15, height: 15 }} /></span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
