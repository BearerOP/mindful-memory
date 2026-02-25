import { motion } from 'framer-motion';
import { Brain, Plus, Search, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface EmptyStateProps {
  hasFilters: boolean;
}

export function EmptyState({ hasFilters }: EmptyStateProps) {
  if (hasFilters) {
    return (
      <motion.div
        className="flex flex-col items-center justify-center py-20 text-center"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <motion.div
          className="w-20 h-20 rounded-3xl bg-muted flex items-center justify-center mb-6"
          animate={{ scale: [1, 1.05, 1] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <Search className="w-10 h-10 text-muted-foreground" />
        </motion.div>
        <h3 className="text-xl font-semibold mb-2">No results found</h3>
        <p className="text-muted-foreground max-w-md">
          Try adjusting your search or filters to find what you're looking for.
        </p>
      </motion.div>
    );
  }

  return (
    <motion.div
      className="flex flex-col items-center justify-center py-20 text-center"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <motion.div
        className="relative mb-8"
        animate={{ y: [-5, 5, -5] }}
        transition={{ duration: 4, repeat: Infinity }}
      >
        <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center glow-purple">
          {/* <Brain className="w-12 h-12 text-primary" /> */}
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none"><path d="M 28 0 C 83.228 0 128 44.772 128 100 C 128 44.772 172.772 0 228 0 L 256 0 L 256 156 C 256 211.228 211.228 256 156 256 L 100 256 C 44.772 256 0 211.228 0 156 L 0 0 Z" fill="rgb(84, 84, 84)"></path></svg>

        </div>
        <motion.div
          className="absolute -top-2 -right-2"
          animate={{ rotate: [0, 15, -15, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <Sparkles className="w-6 h-6 text-accent-foreground" />
        </motion.div>
      </motion.div>

      <h3 className="text-2xl font-semibold mb-3">Your brain is empty</h3>
      <p className="text-muted-foreground max-w-md mb-8">
        Start building your second brain by saving your first resource.
        Add articles, videos, products, or anything you want to remember.
      </p>

      <Button
        size="lg"
        className="rounded-xl glow-purple hover:scale-105 transition-transform"
      >
        <Plus className="w-5 h-5 mr-2" />
        Add your first resource
      </Button>
    </motion.div>
  );
}
