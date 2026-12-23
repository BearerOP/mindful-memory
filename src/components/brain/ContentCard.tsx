import { useRef, useState } from 'react';
import { motion, useInView, type Transition } from 'framer-motion';
import {
  Youtube,
  FileText,
  Image,
  Video,
  ShoppingBag,
  Music,
  Link as LinkIcon,
  MessageSquare,
  Briefcase,
  Pencil,
  Trash2,
  Copy,
  Share2,
} from 'lucide-react';
import { Content, ContentType } from '@/lib/api';
import { easeOut, gridItemVariants, layoutMorph } from '@/lib/motion';
import { notify } from '@/lib/notify';
import type { SoundName } from '@/components/ui/sound';
import { formatDate, hostOf, thumbnailOf } from './content';
import { cardShapeFor, cardShapeVars, useNarrow, type ViewMode } from './layout';
import './content-card.css';

interface ContentCardProps {
  content: Content;
  index: number;
  viewMode?: ViewMode;
  /**
   * Set by a page that can switch between the grid and the rows. The card and its parts then
   * travel to their new places instead of jumping. Leave it out for a copy of a card that is
   * already on the page, such as the one under the pointer during a drag.
   */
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

const typeIcons: Record<ContentType, React.ReactNode> = {
  youtube: <Youtube />,
  article: <FileText />,
  image: <Image />,
  video: <Video />,
  product: <ShoppingBag />,
  audio: <Music />,
  link: <LinkIcon />,
  social: <MessageSquare />,
  portfolio: <Briefcase />,
};

const fadeIn = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { duration: 0.2, ease: easeOut } } };
const noop = () => {};

/**
 * A saved link. The picture sits inside the card behind a thin mat, with its own rounded corners;
 * under it are the title and one line of date and site. The shape is cardShape, in layout.ts.
 * Hovering deepens the card's edge and grows the picture inside its frame; the card itself stays put.
 */
export function ContentCard({
  content,
  index,
  viewMode = 'grid',
  morphGroup,
  layoutKey = '',
  travel = layoutMorph,
  enter = 'rise',
  onDelete,
  onEdit,
}: ContentCardProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);
  // Decided as the card mounts. A page changes `enter` once its first cards are in; if these cards
  // changed with it mid-rise they would stop 8px short of their places
  const [entrance] = useState(() => (enter === 'fade' ? fadeIn : gridItemVariants));
  const shape = cardShapeFor(viewMode, useNarrow());

  // One element per part in both views, so each part can be followed from one layout to the other.
  // Layout is only measured when the view or the filter changes: a search, a drag or a delete must not set cards flying.
  // And only for cards on or near the screen. The rest are simply in their new place when scrolled
  // to, which keeps a switch as quick with five hundred links as with five.
  const cardRef = useRef<HTMLElement>(null);
  const nearScreen = useInView(cardRef, { margin: '300px 0px 300px 0px' });
  const morph = (part: string) =>
    morphGroup
      ? { layoutId: `${morphGroup}-${part}-${content.contentId}`, layoutDependency: nearScreen ? `${viewMode}|${layoutKey}` : 'off-screen' }
      : {};

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content.link);
      notify.success({ title: 'Link copied!', description: 'URL has been copied to your clipboard.' }, 'copy');
    } catch {
      notify.error({ title: 'Could not copy', description: 'Open the link and copy its address instead.' });
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      // Closing the share sheet rejects the promise. That is a choice, not a failure
      navigator.share({ title: content.title, url: content.link }).catch(() => {});
    } else {
      handleCopy();
    }
  };

  const thumbnail = imageError ? null : thumbnailOf(content);
  const host = hostOf(content.link);
  const mark = typeIcons[content.type] ?? <LinkIcon />;

  return (
    <motion.article
      ref={cardRef}
      variants={entrance}
      custom={index}
      {...morph('card')}
      transition={{ layout: travel }}
      // The corner is set here, not in a class, so it stays round while the card is stretched between views
      style={{ borderRadius: shape.card, ...cardShapeVars(shape) }}
      className="cc-card"
      data-view={viewMode}
      // So the capture panel can give focus back to this card's Edit button after an edit
      data-content={content.contentId}
      // iOS only shows :active on an element that listens for touches
      onTouchStart={noop}
    >
      <motion.div
        {...morph('media')}
        initial={false}
        animate={{ borderRadius: shape.media }}
        transition={{ layout: travel, borderRadius: travel }}
        className="cc-media"
      >
        <div className="cc-zoom">
          {thumbnail ? (
            <img
              src={thumbnail}
              alt=""
              loading="lazy"
              draggable={false}
              className="cc-img"
              data-loaded={imageLoaded ? '' : undefined}
              onLoad={() => setImageLoaded(true)}
              onError={() => setImageError(true)}
            />
          ) : (
            <div className="cc-cover">
              <span className="cc-cover__site">{mark}<span>{host}</span></span>
              <p className="cc-cover__words">{content.title}</p>
              <span className="cc-cover__mark">{mark}</span>
            </div>
          )}
        </div>
      </motion.div>

      <div className="cc-words">
        <motion.h3 {...morph('title')} layout="position" transition={{ layout: travel }} className="cc-title">
          {/* The link is stretched over the whole card, so a click anywhere but a button opens it */}
          <a href={content.link} target="_blank" rel="noopener noreferrer" title={content.title} draggable={false} className="cc-link">
            {content.title}
          </a>
        </motion.h3>
        <motion.p {...morph('meta')} layout="position" transition={{ layout: travel }} className="cc-meta">
          <time dateTime={content.createdAt}>{formatDate(content.createdAt)}</time>
          <i aria-hidden />
          <span>{host}</span>
        </motion.p>
      </div>

      <motion.div {...morph('actions')} layout="position" transition={{ layout: travel }} className="cc-actions">
        {/* Motion owns the outer box while it travels, so what fades in on hover is this inner one */}
        <div className="cc-pill">
          {onEdit && (
            <CardAction label="Edit" sound="open" onClick={() => onEdit(content)}>
              <Pencil />
            </CardAction>
          )}
          {onDelete && (
            <CardAction label="Delete" danger onClick={() => onDelete(content.contentId)}>
              <Trash2 />
            </CardAction>
          )}
          {/* Heard when the link has been copied, not when it is asked for */}
          <CardAction label="Copy link" sound="none" onClick={handleCopy}>
            <Copy />
          </CardAction>
          <CardAction label="Share" sound={'share' in navigator ? 'swoosh' : 'none'} onClick={handleShare}>
            <Share2 />
          </CardAction>
        </div>
      </motion.div>
    </motion.article>
  );
}

function CardAction({
  label,
  danger = false,
  sound,
  onClick,
  children,
}: {
  label: string;
  danger?: boolean;
  /** The cue for this press, where a plain tap is not it. */
  sound?: SoundName | 'none';
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className="cc-act" data-sound={sound} data-danger={danger ? '' : undefined}>
      {children}
    </button>
  );
}
