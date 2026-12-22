import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight, Search, X, Youtube, FileText, Image, Video, ShoppingBag, Music, Link as LinkIcon, MessageSquare, Briefcase } from 'lucide-react';
import type { Content, ContentType } from '@/lib/api';
import { easeOut } from '@/lib/motion';
import { ContentCard } from './ContentCard';
import { ContentCardSkeleton } from './ContentCardSkeleton';
import { hostOf } from './content';
import { contentLayoutClass } from './layout';
import './shared-brain.css';

/**
 * The page a share link opens: whose brain it is, a search over what is on it, and the saves.
 * The search is a plain text match made in the visitor's browser, over each save's title, site,
 * kind and tags. It is not the meaning search of the owner's own page: that one runs on the server.
 */
const KINDS: Record<ContentType, { label: string; icon: React.ReactNode }> = {
  article: { label: 'Articles', icon: <FileText /> },
  youtube: { label: 'YouTube', icon: <Youtube /> },
  video: { label: 'Videos', icon: <Video /> },
  audio: { label: 'Audio', icon: <Music /> },
  image: { label: 'Images', icon: <Image /> },
  product: { label: 'Products', icon: <ShoppingBag /> },
  social: { label: 'Social', icon: <MessageSquare /> },
  portfolio: { label: 'Portfolios', icon: <Briefcase /> },
  link: { label: 'Links', icon: <LinkIcon /> },
};

/** Everything about a save that the search looks through, in lower case. */
const wordsOf = (item: Content) =>
  [item.title, hostOf(item.link), item.type, KINDS[item.type]?.label ?? '', ...(item.tags ?? []).map((tag) => tag.title)].join(' ').toLowerCase();

/**
 * The owner's name, when the page can show one. The server sends each save's `userId.username`
 * and nothing else about the owner; a username that is an email address is not put on a public page.
 */
function ownerOf(content: Content[]): string | null {
  const name = content[0]?.userId?.username?.trim();
  return name && !name.includes('@') ? name : null;
}

const travel = { duration: 0.2, ease: easeOut };

interface SharedBrainViewProps {
  content: Content[];
  isLoading: boolean;
  /** How many placeholders to show while loading: what this brain held on the last visit. */
  placeholders?: number;
}

export function SharedBrainView({ content, isLoading, placeholders = 6 }: SharedBrainViewProps) {
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<ContentType | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const reduced = useReducedMotion();

  // "/" from anywhere on the page goes to the search, unless something is already being typed into
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      const at = event.target as HTMLElement | null;
      if (at && (at.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(at.tagName))) return;
      event.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const indexed = useMemo(() => content.map((item) => ({ item, words: wordsOf(item) })), [content]);
  const kinds = useMemo(() => {
    const counts = new Map<ContentType, number>();
    for (const item of content) counts.set(item.type, (counts.get(item.type) ?? 0) + 1);
    return (Object.keys(KINDS) as ContentType[]).filter((type) => counts.has(type)).map((type) => ({ type, total: counts.get(type)! }));
  }, [content]);
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = indexed.filter(({ item, words }) => (!kind || item.type === kind) && terms.every((term) => words.includes(term))).map(({ item }) => item);
  const narrowed = terms.length > 0 || kind !== null;
  const clear = () => { setQuery(''); setKind(null); };

  // Cards that are there when the page arrives come in as a wave. One that comes back after a search fades in.
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    if (isLoading) return;
    const timer = window.setTimeout(() => setArrived(true), 600);
    return () => window.clearTimeout(timer);
  }, [isLoading]);

  const owner = ownerOf(content);
  const total = content.length;
  const saves = (n: number) => `${n} ${n === 1 ? 'save' : 'saves'}`;

  return (
    <div className="sb bg-gradient-hero">
      <div className="sb__top">
        <Link to="/" className="sb__brand"><img src="/logo.svg" width={22} height={22} alt="" />Query</Link>
        <Link to="/" className="sb__own">Start your own brain <ArrowRight /></Link>
      </div>

      <header className="sb__hero">
        <p className="sb__eyebrow">Shared brain</p>
        {/* Empty until the answer is in, so the header never shows one name and then another */}
        <h1 className="sb__name" data-wait={isLoading ? '' : undefined}>{isLoading ? '\u00a0' : owner ? `${owner}\u2019s brain` : 'A shared brain'}</h1>
        <p className="sb__count">{isLoading ? '\u00a0' : `${saves(total)}, view only`}</p>
      </header>

      {/* The bar is one height in every state: the count has its own width, the kinds are one line */}
      <div className="sb__tools">
        <div className="sb__tools-in">
          <label className="sb-search">
            <Search aria-hidden />
            <input
              ref={inputRef}
              type="search"
              value={query}
              disabled={isLoading}
              placeholder="Search these saves"
              aria-label="Search these saves"
              aria-keyshortcuts="/"
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape' && query) { event.preventDefault(); setQuery(''); }
              }}
            />
            <span className="sb-search__count" aria-live="polite">{isLoading ? '' : narrowed ? `${shown.length} of ${total}` : saves(total)}</span>
            <span className="sb-search__slot">
              <kbd className="sb-kbd" aria-hidden data-off={query ? '' : undefined}>/</kbd>
              <button type="button" className="sb-clear" aria-label="Clear the search" data-off={query ? undefined : ''} tabIndex={query ? 0 : -1} onClick={() => { setQuery(''); inputRef.current?.focus(); }}>
                <X />
              </button>
            </span>
          </label>
          <div className="sb-kinds" role="group" aria-label="Kinds" data-wait={isLoading ? '' : undefined}>
            <button type="button" className="sb-kind" aria-pressed={kind === null} onClick={() => setKind(null)}>All<small>{total}</small></button>
            {kinds.map(({ type, total: n }) => (
              <button key={type} type="button" className="sb-kind" aria-pressed={kind === type} onClick={() => setKind(kind === type ? null : type)}>
                {KINDS[type].icon}{KINDS[type].label}<small>{n}</small>
              </button>
            ))}
          </div>
        </div>
      </div>

      <main className="sb__main">
        {isLoading ? (
          <div className={contentLayoutClass.grid}>
            {Array.from({ length: placeholders }, (_, i) => <ContentCardSkeleton key={i} index={i} actions={2} />)}
          </div>
        ) : shown.length === 0 ? (
          <div className="sb-none">
            <h2>{total === 0 ? 'Nothing saved here yet' : 'Nothing here matches'}</h2>
            {total > 0 && (
              <>
                <p>{terms.length > 0 ? `No save has \u201c${query.trim()}\u201d in its title, site, kind or tags${kind ? `, among the ${KINDS[kind].label.toLowerCase()}` : ''}.` : `There are no ${kind ? KINDS[kind].label.toLowerCase() : 'saves'} here.`}</p>
                <button type="button" className="sb-btn" onClick={() => { clear(); inputRef.current?.focus(); }}><X />Clear the search</button>
              </>
            )}
          </div>
        ) : (
          <motion.div variants={{ hidden: {}, visible: {} }} initial="hidden" animate="visible" className={contentLayoutClass.grid}>
            {shown.map((item, index) => (
              <ContentCard
                key={item.contentId}
                content={item}
                index={index}
                // A card that leaves makes room at once; the ones that stay travel to their new places together
                morphGroup={reduced ? undefined : 'shared'}
                layoutKey={`${query}|${kind ?? ''}`}
                travel={travel}
                enter={arrived ? 'fade' : 'rise'}
              />
            ))}
          </motion.div>
        )}
      </main>
    </div>
  );
}
