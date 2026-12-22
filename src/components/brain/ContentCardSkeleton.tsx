import { cn } from '@/lib/utils';
import { cardTextClass, type ViewMode } from './layout';

interface ContentCardSkeletonProps {
  /** Its place in the list. Not used for timing: placeholders appear with the page, all at once. */
  index: number;
  viewMode?: ViewMode;
  /** Buttons the real cards will carry: four on your own page (edit, delete, copy, share), two on a shared one. */
  actions?: 2 | 4;
}

/**
 * A card that has not loaded yet. Built from the same boxes as ContentCard, with the same classes
 * on each, so it is the card's size in both views and at every width. Change one, change the other.
 */
export function ContentCardSkeleton({ viewMode = 'grid', actions = 4 }: ContentCardSkeletonProps) {
  const isList = viewMode === 'list';

  return (
    <div
      aria-hidden
      className={cn(
        'flex h-full overflow-hidden rounded-[22px] border border-border/50 bg-[#fcfaf8]',
        isList ? 'flex-row items-center gap-3 p-2.5 sm:gap-5 sm:pr-4' : 'flex-col',
      )}
    >
      <div className={cn('aspect-video shrink-0 shimmer', isList ? 'w-28 rounded-[14px] sm:w-40' : 'w-full')} />

      <div
        className={cn(
          'flex min-w-0 flex-1',
          isList ? 'flex-col gap-1 sm:flex-row sm:items-center sm:gap-4' : 'flex-col gap-4 p-5',
        )}
      >
        <div className={cn('min-w-0 flex-1', cardTextClass[viewMode])}>
          {/* Each bar sits in a box the height of the line it stands for */}
          <div className={cn('flex items-center', isList ? 'h-6 sm:h-7' : 'h-7')}>
            <div className={cn('h-4 rounded shimmer', isList ? 'w-4/5 sm:w-2/5' : 'w-full')} />
          </div>
          <div className={cn('flex items-center', isList ? 'h-6 sm:hidden' : 'h-7')}>
            <div className="h-4 w-3/5 rounded shimmer" />
          </div>
          <div className="mt-1.5 flex h-4 items-center">
            <div className="h-2.5 w-24 rounded shimmer" />
          </div>
        </div>

        <div
          className={cn(
            'flex items-center',
            isList ? 'shrink-0 gap-3' : 'mt-auto justify-between border-t border-[#957e5e]/10 pt-3',
          )}
        >
          <div className={cn('h-2.5 w-12 rounded shimmer', isList && 'hidden md:block')} />
          <div className="-mr-1.5 flex items-center gap-0.5">
            {Array.from({ length: actions }, (_, i) => (
              <div
                key={i}
                data-slot="action"
                className={cn(
                  'flex h-8 w-8 items-center justify-center',
                  // Edit and delete wait for hover in the grid, so their places are kept but left empty there
                  !isList && actions === 4 && i < 2 && 'opacity-0 [@media(hover:none)]:opacity-100',
                )}
              >
                <div className="h-4 w-4 rounded shimmer" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
