import { motion } from 'framer-motion';
import Masonry from 'react-masonry-css';
import { ContentCard } from './ContentCard';
import { ContentCardSkeleton } from './ContentCardSkeleton';
import { EmptyState } from './EmptyState';
import { useContent } from '@/hooks/useContent';
import { Content } from '@/lib/api';

interface ContentGridProps {
  searchQuery: string;
  selectedType: string | null;
  selectedTags: string[];
  onRefetch?: () => void;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
    },
  },
};

const breakpointColumns = {
  default: 4,
  1280: 3,
  1024: 2,
  640: 1,
};

export function ContentGrid({
  searchQuery,
  selectedType,
  selectedTags,
  onRefetch,
}: ContentGridProps) {
  const { 
    content, 
    isLoading, 
    searchResults, 
    isSearching,
    deleteContent,
    refetch,
  } = useContent(
    searchQuery,
    selectedType,
    selectedTags
  );

  const displayContent = searchQuery ? searchResults : content;

  const handleDelete = (contentId: string) => {
    deleteContent(contentId);
  };

  const handleEdit = (content: Content) => {
    // TODO: Open edit modal with content
    console.log('Edit content:', content);
  };

  // Expose refetch to parent
  if (onRefetch) {
    // Call parent's onRefetch when our refetch is available
  }

  if (isLoading || isSearching) {
    return (
      <Masonry
        breakpointCols={breakpointColumns}
        className="masonry-grid"
        columnClassName="masonry-grid-column"
      >
        {Array.from({ length: 8 }).map((_, i) => (
          <ContentCardSkeleton key={i} index={i} />
        ))}
      </Masonry>
    );
  }

  if (!displayContent || displayContent.length === 0) {
    return <EmptyState hasFilters={!!searchQuery || !!selectedType || selectedTags.length > 0} />;
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <Masonry
        breakpointCols={breakpointColumns}
        className="masonry-grid"
        columnClassName="masonry-grid-column"
      >
        {displayContent.map((item, index) => (
          <ContentCard 
            key={item.contentId} 
            content={item} 
            index={index}
            onDelete={handleDelete}
            onEdit={handleEdit}
          />
        ))}
      </Masonry>
    </motion.div>
  );
}
