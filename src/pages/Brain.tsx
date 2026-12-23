import { useState, useRef, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, LogOut, Settings, LayoutGrid, List, X } from 'lucide-react';
import PaperPlaneIcon from '@/components/icons/PaperPlaneIcon';
import { Button } from '@/components/ui/button';
import { TactileButton } from '@/components/craft/tactile-button';
import { SoundToggle, playSound } from '@/components/ui/sound';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

import { ContentGrid } from '@/components/brain/ContentGrid';
import { CapturePanel } from '@/components/brain/CapturePanel';
import { FilterBar } from '@/components/brain/FilterBar';
import { ShareBrainPopover } from '@/components/brain/ShareBrainPopover';
import type { ViewMode } from '@/components/brain/layout';
import { kindsIn } from '@/components/brain/content';
import type { Content } from '@/lib/api';
import { useProfile } from '@/hooks/useProfile';
import { useLibrary } from '@/hooks/useContent';
import { readLastKinds, saveLastKinds } from '@/lib/lastCount';
import { notify } from '@/lib/notify';
import { useQueryClient } from '@tanstack/react-query';
import { useDebounce } from '@/hooks/useDebounce';
import { easeOut, markerSlide } from '@/lib/motion';

/*
 * How this page arrives. The window, its header, the heading, the search and the filters are the
 * page itself: they fade in together, once, and nothing in them moves. The cards are what arrives
 * later, with the data, so they are the only things that come in one after another
 * (gridItemVariants: the first six, 30ms apart). The add button fades with the window.
 */
const pageEnter = { duration: 0.2, ease: easeOut } as const;

const tabs = [
  { id: 'added', label: 'Recently added', short: 'Recent' },
  { id: 'saved', label: 'Saved Resources', short: 'Saved' },
] as const;

const views = [
  { id: 'grid', label: 'Grid view', icon: LayoutGrid },
  { id: 'list', label: 'List view', icon: List },
] as const;

export default function Brain() {
  const { signOut } = useAuth();
  const { firstName, isLoading: isProfileLoading } = useProfile();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editContent, setEditContent] = useState<Content | null>(null);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [activeTab, setActiveTab] = useState<'added' | 'saved'>('added');
  const searchRef = useRef<HTMLDivElement>(null);

  // Only the kinds this person has saved get a filter. Until the saves are in, the ones from the last visit
  const { data: library } = useLibrary();
  const [lastKinds] = useState(readLastKinds);
  const kinds = useMemo(() => (library ? kindsIn(library) : lastKinds), [library, lastKinds]);
  useEffect(() => {
    if (library) saveLastKinds(kindsIn(library));
  }, [library]);

  const handleAddSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ['content'] });
    setEditContent(null);
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/');
    } catch (error) {
      notify.error({ title: 'Sign out failed', description: 'Could not sign out. Please try again.' });
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    // Sent with the button or with Enter: heard here for both
    playSound('swoosh');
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

  const isNarrowed = !!searchQuery || !!selectedType || selectedTags.length > 0 || activeTab !== 'added';
  const showEverything = () => {
    setSearchQuery('');
    setSelectedType(null);
    setSelectedTags([]);
    setActiveTab('added');
  };

  useEffect(() => {
    // Only scroll if there's an actual query or filter active
    if (debouncedSearch || selectedType || selectedTags.length > 0) {
      scrollToSearch();
    }
  }, [debouncedSearch, selectedType, selectedTags]);

  return (
    <div className="min-h-screen bg-[#f5f0eb] p-4 md:p-8 flex items-center justify-center">
      <motion.div
        className="relative p-[6px] bg-white/20 backdrop-blur-md rounded-[2.5rem] shadow-glass border border-white/30 w-full max-w-7xl mx-auto overflow-hidden"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={pageEnter}
      >
        <div className="relative bg-white rounded-[2rem] overflow-hidden shadow-inner border border-border/50 flex flex-col min-h-[90vh]">
          <div className="h-12 border-b border-border/10 bg-sand/5 flex items-center px-6 gap-2 shrink-0">
            <div className="w-3 h-3 rounded-full bg-red-400/80"></div>
            <div className="w-3 h-3 rounded-full bg-yellow-400/80"></div>
            <div className="w-3 h-3 rounded-full bg-green-400/80"></div>
          </div>

          <div className="flex-1 overflow-y-auto selection:bg-[#957e5e]/30">
            <div
              className="absolute inset-0 z-0 pointer-events-none"
              style={{
                backgroundImage: `radial-gradient(125% 125% at 50% 90%, #ffffff 40%, #957e5e 100%)`,
                backgroundSize: "100% 100%",
                opacity: 0.4,
              }}
            />

            <motion.header
              className="sticky top-0 left-0 right-0 z-40 px-6 py-4 bg-white/40 backdrop-blur-md border-b border-earth/5"
            >
              <div className="flex items-center justify-between gap-3">
                <motion.div
                  className="flex min-w-0 items-center gap-3 cursor-pointer"
                  whileHover={{ scale: 1.02 }}
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                >
                  <div className="w-10 h-10 shrink-0 rounded-xl bg-white/40 backdrop-blur-md flex items-center justify-center border border-[#957e5e]/20 shadow-sm overflow-hidden">
                    <img src="/logo.svg" width={20} height={20} className="w-5 h-5" alt="Logo" />
                  </div>
                  {/* Empty until the name is known, so the header never shows one name and then another.
                      One line always: a long name is cut short, it does not push the logo or wrap the header */}
                  <span
                    title={firstName ? `${firstName}'s Brain` : undefined}
                    className={`min-w-0 truncate font-serif text-[#4a3f35] text-lg font-medium tracking-tight transition-opacity duration-200 ${firstName || !isProfileLoading ? 'opacity-100' : 'opacity-0'}`}
                  >
                    {firstName ? `${firstName}'s Brain` : 'Your Brain'}
                  </span>
                </motion.div>

                <div className="flex shrink-0 items-center gap-3">
                  <ShareBrainPopover />
                  {/* Not on a phone, where there is no room beside the name: Settings has the same switch */}
                  <SoundToggle className="hidden size-10 rounded-full text-[#4a3f35] hover:bg-black/5 hover:text-[#4a3f35] sm:flex [&_svg]:size-5 [&_svg]:stroke-2" />
                  <Button variant="ghost" size="icon" aria-label="Settings" className="rounded-full w-10 h-10 text-[#4a3f35] hover:bg-black/5" onClick={() => navigate('/settings')}>
                    <Settings className="w-5 h-5" />
                  </Button>
                  <Button variant="ghost" size="icon" aria-label="Sign out" data-sound="close" className="rounded-full w-10 h-10 text-[#4a3f35] hover:bg-black/5" onClick={handleSignOut}>
                    <LogOut className="w-5 h-5" />
                  </Button>
                </div>
              </div>
            </motion.header>

            <section className="relative pt-16 pb-24 px-4 flex flex-col items-center justify-center text-center z-10">
              <div className="relative z-10 max-w-3xl w-full">
                <h1 className="text-4xl md:text-6xl font-serif-premium text-[#4a3f35] mb-8 tracking-tight leading-[1.1]">
                  Your digital mind, <br />
                  <span className="italic opacity-90 text-[#957e5e]">beautifully organized.</span>
                </h1>

                <div ref={searchRef} className="w-full max-w-xl mx-auto mb-8">
                  <form onSubmit={handleSearch} className="group">
                    <div className="relative flex items-center">
                      <div className="absolute left-5 text-[#4a3f35] group-focus-within:text-[#957e5e] transition-colors z-10 pointer-events-none">
                        <Search className="w-6 h-6" />
                      </div>
                      <Input
                        type="text"
                        placeholder="Ask your second brain..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full h-14 pl-14 pr-6 rounded-2xl bg-white/60 backdrop-blur-md border border-[#957e5e]/20 text-[#4a3f35] placeholder:text-[#4a3f35]/40 focus-visible:ring-[#957e5e]/30 focus-visible:bg-white transition-[background-color,border-color,box-shadow] duration-200 text-lg shadow-xl"
                      />
                      <div className="absolute right-4 flex items-center gap-2">
                        <TactileButton type="submit" size="sm" aria-label="Search" data-sound="none" className="size-8 rounded-lg px-0">
                          <PaperPlaneIcon className="size-4" />
                        </TactileButton>
                      </div>
                    </div>
                  </form>
                </div>

                <div className="flex justify-center">
                  <FilterBar
                    types={kinds}
                    selectedType={selectedType}
                    onTypeChange={setSelectedType}
                    selectedTags={selectedTags}
                    onTagsChange={setSelectedTags}
                    isHeroVariant
                  />
                </div>
              </div>
            </section>

            <main className="relative z-20 bg-white/95 backdrop-blur-xl rounded-t-[2.5rem] pt-12 px-4 md:px-8 border-t border-white shadow-[0_-15px_40px_-15px_rgba(149,126,94,0.1)]">
              <div className="max-w-6xl mx-auto">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-6" role="tablist" aria-label="Which resources to show">
                    {tabs.map((tab) => (
                      <button
                        key={tab.id}
                        role="tab"
                        data-sound="select"
                        aria-selected={activeTab === tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`relative grid pb-2 text-sm uppercase tracking-wider transition-colors duration-200 ${activeTab === tab.id ? 'text-[#4a3f35] font-bold' : 'text-[#4a3f35]/30 hover:text-[#4a3f35] font-medium'}`}
                      >
                        {/* The selected tab is bold, and bold is wider. An unseen bold copy holds that width
                            for both, so choosing a tab does not nudge its neighbour */}
                        <span aria-hidden className="invisible col-start-1 row-start-1 font-bold">
                          <span className="sm:hidden">{tab.short}</span>
                          <span className="hidden sm:inline">{tab.label}</span>
                        </span>
                        {/* Both full labels do not fit beside the view buttons on a phone */}
                        <span className="col-start-1 row-start-1">
                          <span className="sm:hidden">{tab.short}</span>
                          <span className="hidden sm:inline">{tab.label}</span>
                        </span>
                        {/* The underline lives in the selected tab and takes its width; only its place is animated */}
                        {activeTab === tab.id && (
                          <motion.span
                            layoutId="brain-tab-underline"
                            transition={markerSlide}
                            className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[#957e5e]"
                          />
                        )}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="flex bg-[#957e5e]/5 p-1 rounded-lg border border-earth/5" role="group" aria-label="Layout">
                      {views.map(({ id, label, icon: Icon }) => (
                        <button
                          key={id}
                          type="button"
                          aria-label={label}
                          // One of two is chosen: not a switch going on or off, which is how a pressed state would sound
                          data-sound="select"
                          aria-pressed={viewMode === id}
                          onClick={() => setViewMode(id)}
                          className={`relative flex h-7 w-7 items-center justify-center rounded-md outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-[#957e5e]/50 ${viewMode === id ? 'text-[#957e5e]' : 'text-[#957e5e]/40 hover:text-[#957e5e]/70'}`}
                        >
                          {viewMode === id && (
                            <motion.span
                              layoutId="brain-view-fill"
                              transition={markerSlide}
                              className="absolute inset-0 rounded-md bg-white shadow-sm"
                            />
                          )}
                          <Icon className="relative h-3.5 w-3.5" />
                        </button>
                      ))}
                    </div>

                    {/* Back to everything, from a search, a filter or the Saved tab. Nothing to do when nothing is narrowed */}
                    <button
                      type="button"
                      onClick={showEverything}
                      disabled={!isNarrowed}
                      className="hidden sm:flex items-center gap-2 text-[#4a3f35]/50 enabled:hover:text-[#4a3f35] transition-[color,opacity] duration-200 text-[11px] uppercase tracking-widest font-bold disabled:opacity-40 disabled:cursor-default"
                    >
                      Browse all <X className={`w-3.5 h-3.5 transition-opacity duration-200 ${isNarrowed ? 'opacity-100' : 'opacity-0'}`} />
                    </button>
                  </div>
                </div>

                <div className="pb-24">
                  <ContentGrid
                    searchQuery={searchQuery}
                    selectedType={selectedType}
                    selectedTags={selectedTags}
                    viewMode={viewMode}
                    activeTab={activeTab}
                    onAdd={() => setIsAddModalOpen(true)}
                    onEdit={(content) => {
                      setEditContent(content);
                      setIsAddModalOpen(true);
                    }}
                  />
                </div>
              </div>
            </main>
          </div>
        </div>
      </motion.div >

      {/* The + button and the panel it grows into, for a new save and for changing one. Its place keeps
          it inside the window frame at every width: the frame stops growing at 80rem */}
      <CapturePanel
        open={isAddModalOpen}
        onOpenChange={(open) => {
          setIsAddModalOpen(open);
          if (!open) setEditContent(null);
        }}
        editing={editContent}
        onSaved={handleAddSuccess}
      />
    </div >
  );
}
