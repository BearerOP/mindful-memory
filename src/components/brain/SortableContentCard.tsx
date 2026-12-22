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
        <div ref={setNodeRef} style={style} {...attributes} {...listeners} className="h-full touch-none">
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
