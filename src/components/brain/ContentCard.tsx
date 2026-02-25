import { useState } from 'react';
import { motion, Variants } from 'framer-motion';
import {
  Youtube,
  FileText,
  Image,
  Video,
  ShoppingBag,
  Music,
  Link as LinkIcon,
  MessageSquare,
  ExternalLink,
  MoreHorizontal,
  Pencil,
  Trash2,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Content, ContentType } from '@/lib/api';

interface ContentCardProps {
  content: Content;
  index: number;
  onDelete?: (contentId: string) => void;
  onEdit?: (content: Content) => void;
}

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      type: 'spring' as const,
      stiffness: 100,
      damping: 12,
    },
  },
};

const typeIcons: Record<ContentType, React.ReactNode> = {
  youtube: <Youtube className="w-4 h-4" />,
  article: <FileText className="w-4 h-4" />,
  image: <Image className="w-4 h-4" />,
  video: <Video className="w-4 h-4" />,
  product: <ShoppingBag className="w-4 h-4" />,
  audio: <Music className="w-4 h-4" />,
  link: <LinkIcon className="w-4 h-4" />,
  social: <MessageSquare className="w-4 h-4" />,
};

const typeColors: Record<ContentType, string> = {
  youtube: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  article: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  image: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  video: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  product: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  audio: 'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400',
  link: 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400',
  social: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400',
};

export function ContentCard({ content, index, onDelete, onEdit }: ContentCardProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  const handleDelete = () => {
    if (onDelete) {
      onDelete(content.contentId);
    }
  };

  const handleEdit = () => {
    if (onEdit) {
      onEdit(content);
    }
  };

  // Extract thumbnail from YouTube URL if available
  const getThumbnail = () => {
    if (content.type === 'youtube' && content.link) {
      const videoId = extractYouTubeId(content.link);
      if (videoId) {
        return `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`;
      }
    }
    return null;
  };

  const thumbnail = getThumbnail();

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInDays = Math.floor(
      (now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (diffInDays === 0) return 'Today';
    if (diffInDays === 1) return 'Yesterday';
    if (diffInDays < 7) return `${diffInDays} days ago`;
    if (diffInDays < 30) return `${Math.floor(diffInDays / 7)} weeks ago`;
    return date.toLocaleDateString();
  };

  return (
    <motion.div
      variants={itemVariants}
      className="mb-4"
      whileHover={{ y: -4 }}
      transition={{ type: 'spring', stiffness: 300 }}
    >
      <Card className="bg-white/80 backdrop-blur-sm border-border/50 shadow-sm rounded-3xl overflow-hidden group hover:shadow-md transition-all duration-300 p-2">
        {/* Thumbnail */}
        {thumbnail && !imageError && (
          <div className="relative aspect-video overflow-hidden bg-muted rounded-2xl mb-3">
            {!imageLoaded && (
              <div className="absolute inset-0 shimmer" />
            )}
            <motion.img
              src={thumbnail}
              alt={content.title}
              className={`w-full h-full object-cover transition-all duration-500 ${imageLoaded ? 'blur-in' : 'opacity-0'
                }`}
              onLoad={() => setImageLoaded(true)}
              onError={() => setImageError(true)}
            />
          </div>
        )}

        {/* Content */}
        <div className="p-3">
          {/* Type Badge & Actions */}
          <div className="flex items-center justify-between mb-3">
            <Badge
              variant="secondary"
              className={`${typeColors[content.type]} text-[10px] font-bold uppercase tracking-wider px-2 py-0.5`}
            >
              {content.type}
            </Badge>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <MoreHorizontal className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleEdit}>
                  <Pencil className="w-4 h-4 mr-2" />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem className="text-destructive" onClick={handleDelete}>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Title */}
          <h3 className="font-serif text-xl leading-tight mb-3 line-clamp-3 group-hover:text-earth-dark transition-colors">
            {content.title}
          </h3>

          {/* Tags */}
          {content.tags && content.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-3">
              {content.tags.slice(0, 3).map((tag) => (
                <Badge
                  key={tag.tagId}
                  variant="outline"
                  className="text-[10px] font-medium px-2 py-0.5 bg-sand/30 border-sand text-earth-dark rounded-full"
                >
                  {tag.title}
                </Badge>
              ))}
              {content.tags.length > 3 && (
                <Badge
                  variant="outline"
                  className="text-[10px] font-medium px-2 py-0.5 bg-sand/30 border-sand text-earth-dark rounded-full"
                >
                  +{content.tags.length - 3}
                </Badge>
              )}
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between text-xs text-muted-foreground mt-4">
            <span className="font-medium text-foreground/60">{formatDate(content.createdAt)}</span>
            <a
              href={content.link}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 hover:text-earth transition-colors font-medium border-b border-transparent hover:border-earth object-contain"
            >
              Open <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

function extractYouTubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
    /youtube\.com\/shorts\/([^&\n?#]+)/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}
