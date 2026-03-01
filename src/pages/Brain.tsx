import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, LogOut, Share2, Settings, Brain as BrainIcon, LayoutGrid, List } from 'lucide-react';
import PaperPlaneIcon from '@/components/icons/PaperPlaneIcon';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

import { ContentGrid } from '@/components/brain/ContentGrid';
import { AddResourceModal } from '@/components/brain/AddResourceModal';
import { FilterBar } from '@/components/brain/FilterBar';
import { sileo } from 'sileo';
import { useQueryClient } from '@tanstack/react-query';
import { useDebounce } from '@/hooks/useDebounce';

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
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editContent, setEditContent] = useState<any | null>(null);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [activeTab, setActiveTab] = useState<'added' | 'saved'>('added');
  const searchRef = useRef<HTMLDivElement>(null);

  const handleAddSuccess = () => {
    // Invalidate content query to refetch
    queryClient.invalidateQueries({ queryKey: ['content'] });
    setEditContent(null);
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/');
    } catch (error) {
      sileo.error({ title: 'Sign out failed', description: 'Could not sign out. Please try again.' });
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    scrollToSearch();
  };

  const scrollToSearch = () => {
    if (searchRef.current) {
      const yOffset = -24; // 24px offset
      const y = searchRef.current.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  const debouncedSearch = useDebounce(searchQuery, 300);

  // Trigger scroll when any search/filter parameter changes (synced with API calls)
  useEffect(() => {
    // Only scroll if there's an actual query or filter active
    if (debouncedSearch || selectedType || selectedTags.length > 0) {
      scrollToSearch();
    }
  }, [debouncedSearch, selectedType, selectedTags]);

  return (
    <motion.div
      className="min-h-screen relative overflow-x-hidden selection:bg-[#957e5e]/30 bg-white"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.8 }}
    >
      {/* ─── Earthy Glow Background ─── */}
      <div
        className="absolute inset-0 z-0 pointer-events-none"
        style={{
          backgroundImage: `
            radial-gradient(125% 125% at 50% 90%, #ffffff 40%, #957e5e 100%)
          `,
          backgroundSize: "100% 100%",
          opacity: 0.6,
        }}
      />

      {/* ─── Hero Section ─── */}
      <section className="relative pt-32 pb-48 px-4 min-h-[60vh] flex flex-col items-center justify-center text-center z-10">
        <motion.div
          className="relative z-10 max-w-4xl w-full"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {/* Hero Text */}
          <motion.h1
            className="text-5xl md:text-7xl font-serif-premium text-[#4a3f35] mb-8 tracking-tight leading-[1.1]"
            variants={itemVariants}
          >
            Your digital mind, <br />
            <span className="italic opacity-90 text-[#957e5e]">beautifully organized.</span>
          </motion.h1>

          {/* Centered Search Bar */}
          <motion.div
            ref={searchRef}
            className="w-full max-w-2xl mx-auto mb-8"
            variants={itemVariants}
          >
            <form onSubmit={handleSearch} className="group">
              <div className="relative flex items-center">
                <div className="absolute left-5 text-[#4a3f35]/50 group-focus-within:text-[#4a3f35] transition-colors">
                  <Search className="w-6 h-6" />
                </div>
                <Input
                  type="text"
                  placeholder="Ask your second brain..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-16 pl-14 pr-6 rounded-2xl bg-white/60 backdrop-blur-md border border-[#957e5e]/20 text-[#4a3f35] placeholder:text-[#4a3f35]/40 focus-visible:ring-[#957e5e]/30 focus-visible:bg-white transition-all text-lg shadow-2xl"
                />
                <div className="absolute right-4 flex items-center gap-2">

                  <Button size="icon" className="w-10 h-10 rounded-xl bg-[#957e5e] text-white hover:bg-[#4a3f35] shadow-lg transition-transform active:scale-95">
                    <PaperPlaneIcon className="w-5 h-5" />
                  </Button>
                </div>
              </div>
            </form>
          </motion.div>

          {/* Integrated Filter Chips */}
          <motion.div variants={itemVariants} className="flex justify-center">
            <FilterBar
              selectedType={selectedType}
              onTypeChange={setSelectedType}
              selectedTags={selectedTags}
              onTagsChange={setSelectedTags}
              isHeroVariant
            />
          </motion.div>
        </motion.div>
      </section>

      {/* ─── Header (Logo & Actions Only) ─── */}
      <motion.header
        className="fixed top-0 left-0 right-0 z-40 transition-all duration-300 px-6 py-4"
        initial={{ y: -100 }}
        animate={{ y: 0 }}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <motion.div
            className="flex items-center gap-3 cursor-pointer"
            whileHover={{ scale: 1.02 }}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <div className="w-10 h-10 rounded-xl bg-white/40 backdrop-blur-md flex items-center justify-center border border-[#957e5e]/20 shadow-sm">
              <BrainIcon className="w-5 h-5 text-[#957e5e]" />
            </div>
            <span className="font-serif text-[#4a3f35] text-lg font-medium tracking-tight">
              Ankit's Brain
            </span>
          </motion.div>

          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" className="rounded-full w-10 h-10 text-[#4a3f35] hover:bg-black/5">
              <Share2 className="w-5 h-5" />
            </Button>
            <Button variant="ghost" size="icon" className="rounded-full w-10 h-10 text-[#4a3f35] hover:bg-black/5" onClick={() => navigate('/settings')}>
              <Settings className="w-5 h-5" />
            </Button>
            <Button variant="ghost" size="icon" className="rounded-full w-10 h-10 text-[#4a3f35] hover:bg-black/5" onClick={handleSignOut}>
              <LogOut className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </motion.header>

      {/* ─── Main Content (Grid in Rounded Container) ─── */}
      <motion.main
        className="relative -mt-24 z-20 min-h-screen bg-white/90 backdrop-blur-xl rounded-t-[3rem] pt-16 px-4 md:px-8 border-t border-white shadow-[0_-20px_50px_-20px_rgba(149,126,94,0.15)]"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-6">
              <button
                onClick={() => setActiveTab('added')}
                className={`transition-all pb-2 border-b-2 ${activeTab === 'added' ? 'text-[#4a3f35] font-semibold border-[#957e5e]' : 'text-[#4a3f35]/40 border-transparent hover:text-[#4a3f35] font-medium'}`}
              >
                Recently added
              </button>
              <button
                onClick={() => setActiveTab('saved')}
                className={`transition-all pb-2 border-b-2 ${activeTab === 'saved' ? 'text-[#4a3f35] font-semibold border-[#957e5e]' : 'text-[#4a3f35]/40 border-transparent hover:text-[#4a3f35] font-medium'}`}
              >
                Saved Resources
              </button>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex bg-[#957e5e]/10 p-1 rounded-lg">
                <Button
                  variant="ghost"
                  size="sm"
                  className={`h-8 w-8 p-0 rounded-md transition-all ${viewMode === 'grid' ? 'bg-white text-[#957e5e] shadow-sm' : 'text-[#957e5e]/50 hover:text-[#957e5e]'}`}
                  onClick={() => setViewMode('grid')}
                >
                  <LayoutGrid className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className={`h-8 w-8 p-0 rounded-md transition-all ${viewMode === 'list' ? 'bg-white text-[#957e5e] shadow-sm' : 'text-[#957e5e]/50 hover:text-[#957e5e]'}`}
                  onClick={() => setViewMode('list')}
                >
                  <List className="w-4 h-4" />
                </Button>
              </div>

              <button className="flex items-center gap-2 text-[#4a3f35]/50 hover:text-[#4a3f35] transition-all text-sm font-medium group">
                Browse all <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform" />
              </button>
            </div>
          </div>

          <ContentGrid
            searchQuery={searchQuery}
            selectedType={selectedType}
            selectedTags={selectedTags}
            viewMode={viewMode}
            activeTab={activeTab}
            onEdit={(content) => {
              setEditContent(content);
              setIsAddModalOpen(true);
            }}
          />
        </div>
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
        onOpenChange={(open) => {
          setIsAddModalOpen(open);
          if (!open) setEditContent(null);
        }}
        onSuccess={handleAddSuccess}
        initialContent={editContent}
      />
    </motion.div>
  );
}
