import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, LogOut, Share2, Settings, Brain as BrainIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

import { ContentGrid } from '@/components/brain/ContentGrid';
import { AddResourceModal } from '@/components/brain/AddResourceModal';
import { FilterBar } from '@/components/brain/FilterBar';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export default function Brain() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const handleAddSuccess = () => {
    // Invalidate content query to refetch
    queryClient.invalidateQueries({ queryKey: ['content'] });
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/');
    } catch (error) {
      toast({
        title: 'Sign out failed',
        description: 'Could not sign out. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    // Search will be handled by the ContentGrid component
  };

  return (
    <motion.div
      className="min-h-screen bg-gradient-hero relative"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      {/* <FloatingBubbles /> */}

      {/* Header */}
      <motion.header
        className="sticky top-0 z-40 glass border-b border-border/50"
        variants={itemVariants}
        initial="hidden"
        animate="visible"
      >
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between gap-4">
            {/* Logo */}
            <motion.div
              className="flex items-center gap-3"
              whileHover={{ scale: 1.02 }}
            >
              <div className="w-10 h-10 rounded-xl bg-earth flex items-center justify-center shadow-sm border border-border/50">
                <BrainIcon className="w-5 h-5 text-white" />
              </div>
              <span className="font-serif text-xl hidden sm:block">
                Second Brain
              </span>
            </motion.div>

            {/* Search Bar */}
            <form
              onSubmit={handleSearch}
              className="flex-1 max-w-xl"
            >
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Search your brain... (e.g., 'that productivity video')"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 h-11 rounded-full bg-white border border-border/50 shadow-sm focus-visible:ring-earth/30"
                />
              </div>
            </form>

            {/* Actions */}
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                className="rounded-xl"
                title="Share Brain"
              >
                <Share2 className="w-5 h-5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="rounded-xl"
                onClick={() => navigate('/settings')}
                title="Settings"
              >
                <Settings className="w-5 h-5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="rounded-xl"
                onClick={handleSignOut}
                title="Sign Out"
              >
                <LogOut className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </motion.header>

      {/* Main Content */}
      <motion.main
        className="container mx-auto px-4 py-6 relative z-10"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Filter Bar */}
        <motion.div variants={itemVariants}>
          <FilterBar
            selectedType={selectedType}
            onTypeChange={setSelectedType}
            selectedTags={selectedTags}
            onTagsChange={setSelectedTags}
          />
        </motion.div>

        {/* Content Grid */}
        <motion.div variants={itemVariants}>
          <ContentGrid
            searchQuery={searchQuery}
            selectedType={selectedType}
            selectedTags={selectedTags}
          />
        </motion.div>
      </motion.main>

      {/* Floating Add Button */}
      <motion.div
        className="fixed bottom-6 right-6 z-50"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', delay: 0.5 }}
      >
        <Button
          size="lg"
          className="w-14 h-14 rounded-full bg-earth-dark hover:bg-earth shadow-glow hover:scale-110 transition-transform text-white"
          onClick={() => setIsAddModalOpen(true)}
        >
          <Plus className="w-6 h-6" />
        </Button>
      </motion.div>

      {/* Add Resource Modal */}
      <AddResourceModal
        open={isAddModalOpen}
        onOpenChange={setIsAddModalOpen}
        onSuccess={handleAddSuccess}
      />
    </motion.div>
  );
}
