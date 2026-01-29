import { motion, Variants } from 'framer-motion';
import { Card } from '@/components/ui/card';

interface ContentCardSkeletonProps {
  index: number;
}

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      type: 'spring' as const,
      stiffness: 100,
      damping: 12,
    },
  },
};

export function ContentCardSkeleton({ index }: ContentCardSkeletonProps) {
  // Vary heights for visual interest
  const heights = ['aspect-video', 'aspect-[4/3]', 'aspect-square', 'aspect-[3/4]'];
  const height = heights[index % heights.length];

  return (
    <motion.div
      variants={itemVariants}
      initial="hidden"
      animate="visible"
      transition={{ delay: index * 0.05 }}
      className="mb-4"
    >
      <Card className="glass-card overflow-hidden">
        {/* Thumbnail Skeleton */}
        {index % 3 !== 2 && (
          <div className={`${height} shimmer`} />
        )}

        {/* Content Skeleton */}
        <div className="p-4 space-y-3">
          {/* Badge */}
          <div className="h-6 w-20 rounded-full shimmer" />

          {/* Title */}
          <div className="space-y-2">
            <div className="h-4 w-full shimmer rounded" />
            <div className="h-4 w-3/4 shimmer rounded" />
          </div>

          {/* Tags */}
          <div className="flex gap-2">
            <div className="h-5 w-16 rounded-full shimmer" />
            <div className="h-5 w-12 rounded-full shimmer" />
          </div>

          {/* Footer */}
          <div className="flex justify-between pt-2">
            <div className="h-3 w-20 shimmer rounded" />
            <div className="h-3 w-12 shimmer rounded" />
          </div>
        </div>
      </Card>
    </motion.div>
  );
}
