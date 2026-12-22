import { useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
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
  ExternalLink,
  Pencil,
  Trash2,
  Copy,
  Share2,
} from 'lucide-react';
import { Content, ContentType } from '@/lib/api';
import { gridItemVariants, layoutMorph } from '@/lib/motion';
import { cn } from '@/lib/utils';
import { sileo } from 'sileo';
import { cardTextClass, type ViewMode } from './layout';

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

const CARD_RADIUS = 22;
const THUMB_RADIUS = 14;

export function ContentCard({
  content,
  index,
  viewMode = 'grid',
  morphGroup,
  onDelete,
  onEdit,
}: ContentCardProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const isList = viewMode === 'list';

  // One element per part in both views, so each part can be followed from one layout to the other.
  // Layout is only measured when the view changes: a search, a drag or a delete must not set cards flying.
  // And only for cards on or near the screen. The rest are simply in their new place when scrolled
  // to, which keeps a switch as quick with five hundred links as with five.
  const cardRef = useRef<HTMLElement>(null);
  const nearScreen = useInView(cardRef, { margin: '300px 0px 300px 0px' });
  const morph = (part: string) =>
    morphGroup
      ? { layoutId: `${morphGroup}-${part}-${content.contentId}`, layoutDependency: nearScreen ? viewMode : 'off-screen' }
      : {};

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content.link);
      sileo.success({ title: 'Link copied!', description: 'URL has been copied to your clipboard.' });
    } catch {
      sileo.error({ title: 'Could not copy', description: 'Open the link and copy its address instead.' });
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

  const thumbnail = getThumbnail(content);
  const savedOn = formatDate(content.createdAt);

  return (
    <motion.article
      ref={cardRef}
      variants={gridItemVariants}
      custom={index}
      {...morph('card')}
      transition={{ layout: layoutMorph }}
      // Set here, not in a class, so the corners stay round while the card is stretched between views
      style={{ borderRadius: CARD_RADIUS }}
      className={cn(
        'group relative flex h-full overflow-hidden border border-border/50 bg-[#fcfaf8] hover-lift hover:border-earth/30 selection:bg-[#957e5e]/20',
        isList ? 'flex-row items-center gap-3 p-2.5 sm:gap-5 sm:pr-4' : 'flex-col',
      )}
    >
      <motion.div
        {...morph('media')}
        initial={false}
        animate={{ borderRadius: isList ? THUMB_RADIUS : 0 }}
        transition={{ layout: layoutMorph, borderRadius: layoutMorph }}
        className={cn('relative aspect-video shrink-0 overflow-hidden bg-[#e8e4dc]/40', isList ? 'w-28 sm:w-40' : 'w-full')}
      >
        {thumbnail && !imageError ? (
          <img
            src={thumbnail}
            alt=""
            loading="lazy"
            draggable={false}
            className={cn(
              'h-full w-full object-cover transition-[opacity,filter] duration-300 ease-out',
              imageLoaded ? 'opacity-100 blur-0' : 'opacity-0 blur-md',
            )}
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageError(true)}
          />
        ) : (
          <div className={cn('flex h-full w-full items-center justify-center text-[#957e5e]/25', isList ? '[&>svg]:h-5 [&>svg]:w-5' : '[&>svg]:h-8 [&>svg]:w-8')}>
            {typeIcons[content.type] ?? <LinkIcon />}
          </div>
        )}
      </motion.div>

      <div
        className={cn(
          'flex min-w-0 flex-1',
          isList ? 'flex-col gap-1 sm:flex-row sm:items-center sm:gap-4' : 'flex-col gap-4 p-5',
        )}
      >
        {/* Room for two title lines even when there is one: every card is then one height, and so is its placeholder */}
        <div className={cn('min-w-0 flex-1 space-y-1.5', cardTextClass[viewMode])}>
          <motion.h3
            {...morph('title')}
            layout="position"
            transition={{ layout: layoutMorph }}
            className={cn(
              'font-serif-premium font-[700] leading-snug text-[#4a3f35]',
              isList ? 'line-clamp-2 text-base sm:line-clamp-1 sm:text-lg' : 'line-clamp-2 text-xl',
            )}
          >
            {/* The link is stretched over the whole card, so a click anywhere but a button opens it */}
            <a
              href={content.link}
              target="_blank"
              rel="noopener noreferrer"
              title={content.title}
              draggable={false}
              className="outline-none transition-colors duration-200 after:absolute after:inset-0 after:rounded-[22px] after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-[#957e5e]/60 group-hover:text-[#957e5e]"
            >
              {content.title}
            </a>
          </motion.h3>
          <motion.p
            {...morph('host')}
            layout="position"
            transition={{ layout: layoutMorph }}
            className="flex items-center gap-1.5 text-xs font-medium tracking-tight text-[#4a3f35]/50"
          >
            <ExternalLink className="h-3 w-3 shrink-0 opacity-50" />
            <span className="truncate">{hostOf(content.link)}</span>
          </motion.p>
        </div>

        <motion.div
          {...morph('footer')}
          layout="position"
          transition={{ layout: layoutMorph }}
          className={cn(
            // Above the stretched link, so the buttons take their own clicks
            'relative z-10 flex items-center',
            isList ? 'shrink-0 gap-3' : 'mt-auto justify-between border-t border-[#957e5e]/10 pt-3',
          )}
        >
          <time
            dateTime={content.createdAt}
            className={cn('text-[10px] font-medium uppercase tracking-widest text-[#4a3f35]/35', isList && 'hidden md:block')}
          >
            {savedOn}
          </time>
          <div className="-mr-1.5 flex items-center gap-0.5">
            {(onEdit || onDelete) && (
              // In the grid these wait for hover or keyboard focus, to keep the cards quiet. They are
              // always there in the rows, and wherever there is no hover to reveal them.
              <div
                className={cn(
                  'flex items-center gap-0.5 transition-opacity duration-150',
                  !isList && 'opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100',
                )}
              >
                {onEdit && (
                  <CardAction label="Edit" onClick={() => onEdit(content)}>
                    <Pencil />
                  </CardAction>
                )}
                {onDelete && (
                  <CardAction label="Delete" danger onClick={() => onDelete(content.contentId)}>
                    <Trash2 />
                  </CardAction>
                )}
              </div>
            )}
            <CardAction label="Copy link" onClick={handleCopy}>
              <Copy />
            </CardAction>
            <CardAction label="Share" onClick={handleShare}>
              <Share2 />
            </CardAction>
          </div>
        </motion.div>
      </div>
    </motion.article>
  );
}

function CardAction({
  label,
  danger = false,
  onClick,
  children,
}: {
  label: string;
  danger?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn(
        'flex h-8 w-8 items-center justify-center rounded-lg text-[#4a3f35]/40 outline-none transition-[color,background-color,transform] duration-150 active:scale-[0.94] focus-visible:ring-2 focus-visible:ring-[#957e5e]/50 [&>svg]:h-4 [&>svg]:w-4',
        danger ? 'hover:bg-destructive/10 hover:text-destructive' : 'hover:bg-black/5 hover:text-[#4a3f35]',
      )}
    >
      {children}
    </button>
  );
}

function getThumbnail(content: Content): string | null {
  if (content.type === 'youtube' && content.link) {
    const videoId = extractYouTubeId(content.link);
    if (videoId) return `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`;
  }
  if (content.type === 'image' && content.link) {
    if (/\.(jpg|jpeg|png|gif|webp|svg|avif)(\?.*)?$/i.test(content.link)) {
      return content.link;
    }
  }
  if (content.extractedMetadata?.preview_image) {
    return content.extractedMetadata.preview_image;
  }
  const legacyMeta = (content as { metadata?: { thumbnail?: string } }).metadata;
  return legacyMeta?.thumbnail ?? null;
}

/** "bearerop.in" from a full address. A link saved before links were checked may not parse: show it as it is. */
function hostOf(link: string): string {
  try {
    return new URL(link).hostname.replace(/^www\./, '');
  } catch {
    return link;
  }
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }) });
}

function extractYouTubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
    /youtube\.com\/shorts\/([^&\n?#]+)/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}
