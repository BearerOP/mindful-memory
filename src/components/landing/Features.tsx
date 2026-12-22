import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AskTile, KindsTile, SaveTile, ShareTile, ViewTile } from '@/components/demos/FeatureTiles';

/**
 * The feature grid. Each tile is one real part of Query, small and working on a few sample saves:
 * the part comes first and the words sit under it. The tiles do not animate in; each part shows
 * itself once when it is first seen, then waits to be used.
 *
 * Spans: the first row is the search at two thirds and saving at one third; three square tiles share
 * the second. From `md` the grid is two across with the search full width; below that, one column.
 * One action ends the section.
 */
function Tile({ title, children, part, className = '' }: { title: string; children: ReactNode; part: ReactNode; className?: string }) {
  return (
    <article className={`flex flex-col overflow-hidden rounded-3xl border border-[#e8dfd5] bg-[#f4ebe1]/50 ${className}`}>
      {part}
      <div className="px-7 pb-7 pt-5">
        <h3 className="font-serif text-[22px] leading-7 text-foreground">{title}</h3>
        <p className="mt-2 text-[15px] leading-6 text-muted-foreground">{children}</p>
      </div>
    </article>
  );
}

export function Features() {
  return (
    <section id="features" className="scroll-mt-8 bg-background px-4 py-24">
      <div className="mx-auto max-w-6xl">
        <div className="mb-14 text-center">
          <h2 className="mb-4 font-serif text-4xl text-foreground md:text-5xl">Try it here</h2>
          <p className="mx-auto max-w-2xl text-lg text-muted-foreground">Five working parts of Query, on a handful of sample saves.</p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-12">
          <Tile title="Ask in your own words" part={<AskTile />} className="md:col-span-2 lg:col-span-8">
            Search reads what a page is about, so a question finds it even when none of its words match.
          </Tile>
          <Tile title="Paste a link, keep the page" part={<SaveTile delay={100} />} className="lg:col-span-4">
            Query reads the page and files it with a title, a picture and tags.
          </Tile>
          <Tile title="Nine kinds of saves" part={<KindsTile />} className="lg:col-span-4">
            Videos, articles, images, products and more, each one tap away.
          </Tile>
          <Tile title="Share your whole brain" part={<ShareTile delay={100} />} className="lg:col-span-4">
            One switch makes a public link. Switch it off and the link stops working.
          </Tile>
          <Tile title="A wall or a list" part={<ViewTile delay={200} />} className="lg:col-span-4">
            See your saves as picture cards or as compact rows.
          </Tile>
        </div>

        {/* The one next step for the section */}
        <div className="mt-12 text-center">
          <Link
            to="/signup"
            className="inline-flex h-14 items-center justify-center rounded-full bg-earth px-10 text-lg font-medium text-white shadow-glow transition-[background-color,transform] duration-200 hover:bg-earth-dark active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-earth focus-visible:ring-offset-2"
          >
            Start Your Brain for Free
          </Link>
        </div>
      </div>
    </section>
  );
}
