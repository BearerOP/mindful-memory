import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ContentCard } from './ContentCard';
import { Content } from '@/lib/api';
import type { ViewMode } from './layout';

interface SortableContentCardProps {
    content: Content;
    index: number;
    viewMode?: ViewMode;
    morphGroup?: string;
    onDelete: (id: string) => void;
    onEdit: (content: Content) => void;
}

export function SortableContentCard({
    content,
    index,
    viewMode = 'grid',
    morphGroup,
    onDelete,
    onEdit,
}: SortableContentCardProps) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: content.contentId });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 50 : 1,
        opacity: isDragging ? 0.3 : 1,
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            {...attributes}
            {...listeners}
            // Holding a finger on a link also asks the browser for its link menu. While a card is being moved, that menu stays shut
            onContextMenu={(event) => { if (isDragging) event.preventDefault(); }}
            // touch-manipulation, not touch-none: the page has to scroll when a swipe starts on a card
            className="h-full touch-manipulation select-none [-webkit-touch-callout:none] rounded-[22px] outline-none focus-visible:ring-2 focus-visible:ring-[#957e5e]/50"
        >
            <ContentCard
                content={content}
                index={index}
                viewMode={viewMode}
                morphGroup={morphGroup}
                onDelete={onDelete}
                onEdit={onEdit}
            />
        </div>
    );
}
