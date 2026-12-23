import { createPortal } from 'react-dom';
import { useState, useEffect, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import { useQueryClient } from '@tanstack/react-query';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragStartEvent,
  DragOverlay,
  defaultDropAnimationSideEffects,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
} from '@dnd-kit/sortable';
import { ContentCard } from './ContentCard';
import { ContentCardSkeleton } from './ContentCardSkeleton';
import { EmptyState } from './EmptyState';
import { useContent } from '@/hooks/useContent';
import { useRefetch } from '@/hooks/useRefetch';
import { Content } from '@/lib/api';
import { SortableContentCard } from './SortableContentCard';
import { hasPage } from './content';
import { contentLayoutClass, ViewMode } from './layout';
import { readLastCount, saveLastCount } from '@/lib/lastCount';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import * as AlertDialogPrimitive from '@radix-ui/react-alert-dialog';
import { TactileButton } from '@/components/craft/tactile-button';

import { useAuth } from '@/contexts/AuthContext';
import { contentApi } from '@/lib/api';
import { notify } from '@/lib/notify';
import { sortSaves, type Sort } from './sort';

interface ContentGridProps {
  searchQuery: string;
  selectedType: string | null;
  selectedTags: string[];
  sort: Sort;
  onSortChange: (sort: Sort) => void;
  viewMode?: ViewMode;
  activeTab?: 'added' | 'saved';
  onRefetch?: () => void;
  onEdit?: (content: Content) => void;
  onAdd?: () => void;
}

// Only passes "hidden" and "visible" down: each card times its own entrance (see gridItemVariants)
const containerVariants = {
  hidden: {},
  visible: {},
};

export function ContentGrid({
  searchQuery,
  selectedType,
  selectedTags,
  sort,
  onSortChange,
  viewMode = 'grid',
  activeTab = 'added',
  onEdit,
  onAdd,
}: ContentGridProps) {
  const { getToken } = useAuth();
  const queryClient = useQueryClient();
  const {
    content: remoteContent,
    isLoading,
    searchResults,
    isSearching,
    deleteContent,
  } = useContent(
    searchQuery,
    selectedType,
    selectedTags
  );

  const { refetching, refetch } = useRefetch();

  const [items, setItems] = useState<Content[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [idToDelete, setIdToDelete] = useState<string | null>(null);

  const ordered = useMemo(() => sortSaves(remoteContent, sort), [remoteContent, sort]);
  useEffect(() => {
    setItems(ordered);
  }, [ordered]);

  // The next visit shows this many placeholders while it loads, not a fixed six.
  // Only the whole library counts: a search or a filter is never what a visit opens on.
  const showsEverything = !searchQuery && !selectedType && selectedTags.length === 0 && activeTab === 'added';
  useEffect(() => {
    if (!isLoading && remoteContent && showsEverything) saveLastCount('brain', remoteContent.length);
  }, [isLoading, remoteContent, showsEverything]);
  const [placeholders] = useState(() => readLastCount('brain'));

  const sensors = useSensors(
    // A mouse drag starts once the card has moved a little, so a plain click still opens its link
    useSensor(MouseSensor, {
      activationConstraint: { distance: 6 },
    }),
    // A finger has to rest on the card first. A swipe scrolls the page, as it should
    useSensor(TouchSensor, {
      activationConstraint: { delay: 300, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // While a search is running, what was on screen stays there, dimmed. Swapping the grid for
  // skeletons on every pause in typing made the page flash twice per search.
  const searching = isSearching && !!searchQuery.trim();
  const settledContent = searchQuery ? searchResults : items;
  const lastShown = useRef<Content[]>(settledContent);
  if (!searching) lastShown.current = settledContent;
  const displayContent = searching ? lastShown.current : settledContent;

  const filteredContent = displayContent?.filter(item => {
    if (activeTab === 'saved') {
      return item.tags?.some(tag => tag.title.toLowerCase() === 'saved');
    }
    return true; // 'added' tab shows everything (recently added)
  });

  // A card is a link. Dropping it where it was picked up ends with a click on that link, which
  // would open it: swallow the one click that follows a drag.
  const swallowClick = useRef<(event: MouseEvent) => void>();
  const stopSwallowing = () => {
    if (swallowClick.current) document.removeEventListener('click', swallowClick.current, true);
    swallowClick.current = undefined;
  };
  useEffect(() => stopSwallowing, []);

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
    stopSwallowing();
    swallowClick.current = (click) => click.preventDefault();
    document.addEventListener('click', swallowClick.current, true);
  };

  /** Puts the whole library in this order: on the page at once, then on the server, for the next visit. */
  const arrange = async (ids: string[]) => {
    const places = new Map(ids.map((id, place) => [id, place]));
    queryClient.setQueriesData<Content[]>({ queryKey: ['content'] }, (saves) =>
      saves?.map((save) => ({ ...save, position: places.get(save.contentId) ?? save.position })));
    const token = getToken();
    if (!token) return;
    try {
      await contentApi.reorder(ids.map((contentId, position) => ({ contentId, position })), token);
    } catch (error) {
      console.error('[ContentGrid] Failed to persist reorder:', error);
      notify.error({ title: 'Order not saved', description: 'Your cards will be back in their old places next time. Try moving one again.' });
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    // The click, if there is one, comes right after this pointer-up
    window.setTimeout(stopSwallowing, 0);

    if (over && active.id !== over.id) {
      const oldIndex = items.findIndex((item) => item.contentId === active.id);
      const newIndex = items.findIndex((item) => item.contentId === over.id);

      const newItems = arrayMove(items, oldIndex, newIndex);
      setItems(newItems);

      if (!searchQuery && !selectedType && selectedTags.length === 0) {
        // Read from the library, not the page: saves that were never moved share one place, and stay as they were saved
        const before = sortSaves(remoteContent, 'mine').map((item) => item.contentId);
        arrange(newItems.map((item) => item.contentId));
        // A card moved by hand has no place in an order by date or title. What is on screen, with the
        // card where it was dropped, becomes their own order; one they had made earlier can be had back
        if (sort !== 'mine') {
          onSortChange('mine');
          notify.success({
            title: 'Now in your order',
            description: 'Cards stay where you put them. New ones go to the end.',
            duration: 8000,
            button: { title: 'Undo', onClick: () => { arrange(before); onSortChange(sort); } },
          }, null);
        }
      }
    }

    setActiveId(null);
  };

  const handleDelete = (contentId: string) => {
    setIdToDelete(contentId);
  };

  const confirmDelete = () => {
    if (idToDelete) {
      deleteContent(idToDelete);
      setIdToDelete(null);
    }
  };

  const handleEdit = (content: Content) => {
    onEdit?.(content);
  };

  if (isLoading) {
    return (
      <div className={contentLayoutClass[viewMode]}>
        {Array.from({ length: placeholders }).map((_, i) => (
          <ContentCardSkeleton key={i} index={i} viewMode={viewMode} />
        ))}
      </div>
    );
  }

  if (!filteredContent || filteredContent.length === 0) {
    return (
      <div className={`transition-opacity duration-150 ${searching ? 'opacity-50' : ''}`} aria-busy={searching}>
        <EmptyState onAdd={onAdd} hasFilters={!!searchQuery || !!selectedType || selectedTags.length > 0 || activeTab === 'saved'} />
      </div>
    );
  }

  const activeItem = activeId ? items.find(i => i.contentId === activeId) : null;

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className={`transition-opacity duration-150 ${searching ? 'opacity-50' : ''}`}
      aria-busy={searching}
    >
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className={contentLayoutClass[viewMode]}>
          <SortableContext items={items.map(i => i.contentId)} strategy={rectSortingStrategy}>
            {filteredContent.map((item, index) => (
              <SortableContentCard
                key={item.contentId}
                content={item}
                index={index}
                viewMode={viewMode}
                morphGroup="brain"
                layoutKey={sort}
                onDelete={handleDelete}
                onEdit={handleEdit}
                onRefetch={hasPage(item) ? refetch : undefined}
                refetching={refetching.has(item.contentId)}
              />
            ))}
          </SortableContext>
        </div>

        {/* Drawn at the end of the page, not here. The lifted card is placed by the window's own
            coordinates, and this list sits inside a panel that blurs what is behind it, which measures such
            things from its own corner: the card was drawn as far from the pointer as the panel is
            from the top of the window, and was dropped where it was drawn. */}
        {createPortal(
          <DragOverlay dropAnimation={{
            sideEffects: defaultDropAnimationSideEffects({
              styles: {
                active: {
                  opacity: '0.5',
                },
              },
            }),
          }}>
            {activeItem ? (
              // The overlay takes the size of the card it stands in for
              <div className="h-full pointer-events-none">
                <ContentCard content={activeItem} index={0} viewMode={viewMode} />
              </div>
            ) : null}
          </DragOverlay>,
          document.body,
        )}
      </DndContext>

      <AlertDialog open={!!idToDelete} onOpenChange={(open) => !open && setIdToDelete(null)}>
        <AlertDialogContent className="rounded-[3xl] bg-[#fcfaf8] border-border/50 shadow-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-serif text-2xl">Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground">
              This action cannot be undone. This will permanently delete the resource from your second brain.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            {/* The dialog's own two buttons, drawn as the app's buttons are. `render` keeps them Radix's:
                Cancel still takes focus when the dialog opens, and both still close it */}
            <TactileButton variant="secondary" size="md" rounded className="mt-2 h-10 px-5 sm:mt-0" data-slot="alert-dialog-close" render={<AlertDialogPrimitive.Cancel />}>
              Cancel
            </TactileButton>
            <TactileButton variant="destructive" size="md" rounded className="h-10 px-5" onClick={confirmDelete} render={<AlertDialogPrimitive.Action />}>
              Delete Permanently
            </TactileButton>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  );
}
