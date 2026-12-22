import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import { Copy, ExternalLink, Share2 } from 'lucide-react';
import { Bar } from '@/components/stageshow/kit';

/** What a saved link's picture is drawn as. No photographs ship with the demos: each is a small drawing in Query's colours. */
export type Art = 'type' | 'page' | 'night' | 'video' | 'bowl' | 'leaf' | 'shelf' | 'blank';

export interface Saved {
  id: string;
  art: Art;
  /** Leave the words out and the card draws placeholder lines of these widths instead. */
  title?: string;
  host?: string;
  date?: string;
  bars?: [number, number];
}

/** The saved links every demo draws from. Hosts are made up; none is a real company's page. */
export const SAVED = {
  fonts: { id: 'fonts', art: 'type', title: 'How web fonts load', host: 'typenotes.blog', date: 'Dec 22' },
  kyoto: { id: 'kyoto', art: 'video', title: 'A slow morning in Kyoto', host: 'youtube.com', date: 'Dec 20' },
  ramen: { id: 'ramen', art: 'bowl', title: 'Weeknight miso ramen', host: 'kitchenatlas.com', date: 'Dec 19' },
  sleep: { id: 'sleep', art: 'night', title: 'The science of a good night', host: 'restjournal.org', date: 'Nov 30' },
  motion: { id: 'motion', art: 'page', title: 'Notes on choreography', host: 'interfacenotes.dev', date: 'Nov 24' },
  plants: { id: 'plants', art: 'leaf', title: 'A field guide to houseplants', host: 'greenroom.garden', date: 'Nov 12' },
  reading: { id: 'reading', art: 'shelf', title: 'Tools for thought: a reading list', host: 'marginalia.page', date: 'Oct 28' },
} satisfies Record<string, Saved>;

const ICON = { size: 12, strokeWidth: 1.75 } as const;

const INK = '#4a3f35';

/** Each picture is one small drawing on a 160 by 90 board, cropped to fill whatever shape the card gives it. */
const DRAWINGS: Record<Art, ReactNode> = {
  blank: <rect width="160" height="90" fill="#e9e2d8" />,
  type: (
    <>
      <rect width="160" height="90" fill="#e9dfcf" />
      <text x="80" y="65" textAnchor="middle" fontSize="56" fontWeight="700" fill={INK} style={{ fontFamily: 'var(--qd-serif)' }}>
        Aa
      </text>
    </>
  ),
  page: (
    <>
      <rect width="160" height="90" fill="#d9d3c6" />
      <path d="M44 90V20a4 4 0 0 1 4-4h64a4 4 0 0 1 4 4v70z" fill="#fcfaf8" />
      <rect x="54" y="28" width="32" height="7" rx="3.5" fill="#957e5e" />
      <rect x="54" y="43" width="52" height="4.5" rx="2.25" fill={INK} opacity="0.16" />
      <rect x="54" y="54" width="40" height="4.5" rx="2.25" fill={INK} opacity="0.16" />
      <rect x="54" y="65" width="48" height="4.5" rx="2.25" fill={INK} opacity="0.16" />
    </>
  ),
  night: (
    <>
      <rect width="160" height="90" fill="#57506a" />
      <rect y="45" width="160" height="45" fill="#7b6c7d" opacity="0.55" />
      <circle cx="116" cy="28" r="12" fill="#f4ead4" />
      <path d="M0 90V72Q80 46 160 72v18z" fill="#352f3d" />
    </>
  ),
  video: (
    <>
      <rect width="160" height="90" fill="#e0bda8" />
      <rect y="45" width="160" height="45" fill="#cf9f8c" opacity="0.7" />
      <path d="M0 90V68Q52 50 106 74q18 8 30 16z" fill="#a9705f" />
      <circle cx="80" cy="45" r="14" fill="#fcfaf8" />
      <path d="M76 38.5v13l10.5-6.5z" fill="#7c4e42" />
    </>
  ),
  bowl: (
    <>
      <rect width="160" height="90" fill="#ead6c0" />
      <rect x="47" y="30" width="66" height="7" rx="2" fill="#f2e2b6" />
      <path d="M48 36h64a32 30 0 0 1-64 0z" fill="#b0664a" />
    </>
  ),
  leaf: (
    <>
      <rect width="160" height="90" fill="#cfd7c2" />
      <path d="M80 62c-18-6-26-22-22-42 18 4 26 20 22 42z" fill="#6e8862" />
      <path d="M82 62c2-18 14-30 32-32 0 18-12 30-32 32z" fill="#86a078" />
      <path d="M62 62h38l-4 28H66z" fill="#b98764" />
    </>
  ),
  shelf: (
    <>
      <rect width="160" height="90" fill="#e2d9ca" />
      <rect x="50" y="30" width="10" height="46" rx="1.5" fill="#957e5e" />
      <rect x="63" y="22" width="10" height="54" rx="1.5" fill={INK} />
      <rect x="76" y="36" width="13" height="40" rx="1.5" fill="#c7a98b" />
      <rect x="92" y="25" width="10" height="51" rx="1.5" fill="#7f8f74" />
      <rect x="105" y="32" width="10" height="44" rx="1.5" fill="#b0664a" />
      <rect x="40" y="76" width="85" height="2.5" rx="1.25" fill={INK} opacity="0.3" />
    </>
  ),
};

export function Thumb({ art, className }: { art: Art; className?: string }) {
  return (
    <svg className={`qd-thumb${className ? ` ${className}` : ''}`} viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden>
      {DRAWINGS[art]}
    </svg>
  );
}

/**
 * One saved link, drawn the way Query draws it: the picture, the serif title, where it came from,
 * and under a hairline the day it was saved with its two actions. `rows` is the list view's shape.
 */
export function QCard({
  item,
  rows,
  focus,
  className,
  style,
  ...rest
}: { item: Saved; rows?: boolean; focus?: boolean; style?: CSSProperties } & HTMLAttributes<HTMLDivElement> & Record<`data-${string}`, unknown>) {
  const [a, b] = item.bars ?? [150, 96];
  return (
    <div {...rest} className={`qd-card${className ? ` ${className}` : ''}`} data-rows={rows || undefined} data-focus={focus || undefined} style={style}>
      <Thumb art={item.art} />
      <div className="qd-card__body">
        <div className="qd-card__text">
          {item.title ? (
            <div className="qd-card__title">{item.title}</div>
          ) : (
            <div className="qd-card__bars">
              <Bar w={a} h={9} r={4.5} tone={3} />
              <Bar w={b} h={9} r={4.5} tone={3} />
            </div>
          )}
          {item.host ? (
            <div className="qd-card__host">
              <ExternalLink {...ICON} size={10} />
              <span>{item.host}</span>
            </div>
          ) : (
            <Bar w={70} h={7} r={3.5} tone={2} />
          )}
        </div>
        {!rows && (
          <div className="qd-card__foot">
            {item.date ? <span className="qd-card__date">{item.date}</span> : <Bar w={36} h={6} r={3} tone={2} />}
            <span className="qd-card__acts">
              <Copy {...ICON} />
              <Share2 {...ICON} />
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
