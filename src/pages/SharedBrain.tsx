import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useParams, Link } from 'react-router-dom';
import { Brain, ArrowLeft, Loader2 } from 'lucide-react';
import Masonry from 'react-masonry-css';

import { ContentCard } from '@/components/brain/ContentCard';
import { ContentCardSkeleton } from '@/components/brain/ContentCardSkeleton';
import { brainApi, Content } from '@/lib/api';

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

export default function SharedBrain() {
  const { shareLink } = useParams<{ shareLink: string }>();
  const [content, setContent] = useState<Content[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSharedBrain = async () => {
      if (!shareLink) return;

      try {
        const response = await brainApi.getShared(shareLink);
        setContent(response.content);
      } catch (err) {
        setError('Could not find this brain. It may not exist or has been made private.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchSharedBrain();
  }, [shareLink]);

  if (error) {
    return (
      <motion.div
        className="min-h-screen bg-gradient-hero relative flex items-center justify-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        {/* <FloatingBubbles /> */}
        <div className="text-center z-10 px-4">
          <motion.div
            className="w-20 h-20 rounded-3xl bg-muted flex items-center justify-center mx-auto mb-6"
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            {/* <Brain className="w-10 h-10 text-muted-foreground" /> */}


            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none"><path d="M 28 0 C 83.228 0 128 44.772 128 100 C 128 44.772 172.772 0 228 0 L 256 0 L 256 156 C 256 211.228 211.228 256 156 256 L 100 256 C 44.772 256 0 211.228 0 156 L 0 0 Z" fill="rgb(84, 84, 84)"></path></svg>
          </motion.div>
          <h1 className="text-3xl font-highlight mb-4">Brain Not Found</h1>
          <p className="text-muted-foreground mb-6 max-w-md">{error}</p>
          <Link
            to="/"
            className="inline-flex items-center text-primary hover:underline"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go to homepage
          </Link>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      className="min-h-screen bg-gradient-hero relative"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      {/* <FloatingBubbles /> */}

      {/* Header */}
      <header className="glass border-b border-border/50 sticky top-0 z-40">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Home</span>
            </Link>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
                {/* <Brain className="w-5 h-5 text-primary" /> */}
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor"><path d="M 28 0 C 83.228 0 128 44.772 128 100 C 128 44.772 172.772 0 228 0 L 256 0 L 256 156 C 256 211.228 211.228 256 156 256 L 100 256 C 44.772 256 0 211.228 0 156 L 0 0 Z" fill="rgb(84, 84, 84)"></path></svg>
              </div>
              <div>
                <h1 className="text-3xl font-highlight">Shared Brain</h1>
                <p className="text-xs text-muted-foreground">
                  {content.length} resources
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="container mx-auto px-4 py-6 relative z-10">
        {isLoading ? (
          <Masonry
            breakpointCols={breakpointColumns}
            className="masonry-grid"
            columnClassName="masonry-grid-column"
          >
            {Array.from({ length: 8 }).map((_, i) => (
              <ContentCardSkeleton key={i} index={i} />
            ))}
          </Masonry>
        ) : (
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
              {content.map((item, index) => (
                <ContentCard key={item.contentId} content={item} index={index} />
              ))}
            </Masonry>
          </motion.div>
        )}
      </main>
    </motion.div>
  );
}
