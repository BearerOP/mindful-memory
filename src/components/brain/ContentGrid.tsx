import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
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
import { Content } from '@/lib/api';
import { SortableContentCard } from './SortableContentCard';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { useAuth } from '@/contexts/AuthContext';
import { contentApi } from '@/lib/api';

interface ContentGridProps {
  searchQuery: string;
  selectedType: string | null;
  selectedTags: string[];
  viewMode?: 'grid' | 'list';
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
  viewMode = 'grid',
  activeTab = 'added',
  onEdit,
  onAdd,
}: ContentGridProps) {
  const { getToken } = useAuth();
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

  const [items, setItems] = useState<Content[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [idToDelete, setIdToDelete] = useState<string | null>(null);
  const [columns, setColumns] = useState<number>(4);

  useEffect(() => {
    if (remoteContent) {
      setItems(remoteContent);
    }
  }, [remoteContent]);

  useEffect(() => {
    const updateColumns = () => {
      const width = window.innerWidth;
      if (width < 640) setColumns(1);
      else if (width < 1024) setColumns(2);
      else if (width < 1280) setColumns(3);
      else setColumns(4);
    };

    updateColumns();
    window.addEventListener('resize', updateColumns);
    return () => window.removeEventListener('resize', updateColumns);
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        delay: 250,
        distance: 5,
      },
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

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = items.findIndex((item) => item.contentId === active.id);
      const newIndex = items.findIndex((item) => item.contentId === over.id);

      const newItems = arrayMove(items, oldIndex, newIndex);
      setItems(newItems);

      if (!searchQuery && !selectedType && selectedTags.length === 0) {
        const token = getToken();
        if (token) {
          try {
            const positions = newItems.map((item, index) => ({
              contentId: item.contentId,
              position: index
            }));
            await contentApi.reorder(positions, token);
          } catch (error) {
            console.error('[ContentGrid] Failed to persist reorder:', error);
          }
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

  const getColumns = () => {
    const columnCount = viewMode === 'list' ? 1 : columns;
    const cols: Content[][] = Array.from({ length: columnCount }, () => []);
    filteredContent?.forEach((item, index) => {
      cols[index % columnCount].push(item);
    });
    return cols;
  };

  if (isLoading) {
    return (
      <div className={`grid gap-4 ${viewMode === 'grid' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' : 'grid-cols-1'}`}>
        {Array.from({ length: 8 }).map((_, i) => (
          <ContentCardSkeleton key={i} index={i} />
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
        <div
          className="grid gap-4"
          style={{ gridTemplateColumns: `repeat(${viewMode === 'list' ? 1 : columns}, minmax(0, 1fr))` }}
        >
          <SortableContext items={items.map(i => i.contentId)} strategy={rectSortingStrategy}>
            {getColumns().map((columnItems, colIdx) => (
              <div key={colIdx} className="flex flex-col gap-4">
                {columnItems.map((item, index) => (
                  <SortableContentCard
                    key={item.contentId}
                    content={item}
                    index={index}
                    viewMode={viewMode}
                    onDelete={handleDelete}
                    onEdit={handleEdit}
                  />
                ))}
              </div>
            ))}
          </SortableContext>
        </div>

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
            <div className="w-[300px] pointer-events-none">
              <ContentCard content={activeItem} index={0} />
            </div>
          ) : null}
        </DragOverlay>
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
            <AlertDialogCancel className="rounded-full border-earth/20 hover:bg-earth/5 font-medium transition-colors">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90 font-medium transition-colors"
            >
              Delete Permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  );
}
