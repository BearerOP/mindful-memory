import { motion } from 'framer-motion';
import { gridItemVariants } from '@/lib/motion';
import { cn } from '@/lib/utils';
import type { ViewMode } from './layout';

interface ContentCardSkeletonProps {
  index: number;
  viewMode?: ViewMode;
}

/** A card that has not loaded yet. Same shape as ContentCard in each view, so nothing moves when the cards arrive. */
export function ContentCardSkeleton({ index, viewMode = 'grid' }: ContentCardSkeletonProps) {
  const isList = viewMode === 'list';

  return (
    <motion.div
      variants={gridItemVariants}
      custom={index}
      initial="hidden"
      animate="visible"
      aria-hidden
      className={cn(
        'flex overflow-hidden rounded-[22px] border border-border/50 bg-[#fcfaf8]',
        isList ? 'flex-row items-center gap-3 p-2.5 sm:gap-5 sm:pr-4' : 'flex-col',
      )}
    >
      <div className={cn('aspect-video shrink-0 shimmer', isList ? 'w-28 rounded-[14px] sm:w-40' : 'w-full')} />

      <div className={cn('flex min-w-0 flex-1', isList ? 'flex-col gap-2 sm:flex-row sm:items-center sm:gap-4' : 'flex-col gap-4 p-5')}>
        <div className="min-w-0 flex-1 space-y-2.5">
          <div className={cn('h-5 rounded shimmer', isList ? 'w-2/3' : 'w-full')} />
          {!isList && <div className="h-5 w-3/5 rounded shimmer" />}
          <div className="h-3 w-24 rounded shimmer" />
        </div>
        <div className={cn('flex items-center', isList ? 'gap-2' : 'justify-between border-t border-[#957e5e]/10 pt-3')}>
          <div className={cn('h-3 w-12 rounded shimmer', isList && 'hidden md:block')} />
          <div className="flex gap-2">
            <div className="h-6 w-6 rounded-lg shimmer" />
            <div className="h-6 w-6 rounded-lg shimmer" />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
