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
  Pencil,
  Trash2,
  Copy,
  Share2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Content, ContentType } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import { sileo } from 'sileo';

interface ContentCardProps {
  content: Content;
  index: number;
  viewMode?: 'grid' | 'list';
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

export function ContentCard({
  content,
  index,
  viewMode = 'grid',
  onDelete,
  onEdit,
}: ContentCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const { getToken } = useAuth();
  const queryClient = useQueryClient();

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(content.link);
    sileo.success({ title: 'Link copied!', description: 'URL has been copied to your clipboard.' });
  };

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (navigator.share) {
      navigator.share({
        title: content.title,
        url: content.link
      }).catch(console.error);
    } else {
      handleCopy(e);
    }
  };

  // Resolve the best preview image for this card
  const getThumbnail = (): string | null => {
    if (content.type === 'youtube' && content.link) {
      const videoId = extractYouTubeId(content.link);
      if (videoId) return `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`;
    }
    if (content.type === 'image' && content.link) {
      if (/\.(jpg|jpeg|png|gif|webp|svg|avif)(\?.*)?$/i.test(content.link)) {
        return content.link;
      }
    }
    if (content.extractedMetadata?.preview_image) {
      return content.extractedMetadata.preview_image;
    }
    const legacyMeta = (content as any).metadata;
    if (legacyMeta?.thumbnail) return legacyMeta.thumbnail;
    return null;
  };

  const thumbnail = getThumbnail();

  if (viewMode === 'list') {
    return (
      <motion.div
        layout
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: index * 0.05 }}
        className="group relative bg-[#fcfaf8]/80 backdrop-blur-sm border border-border/50 rounded-2xl p-4 flex flex-col sm:flex-row gap-6 hover:shadow-xl hover:border-earth/30 transition-all duration-300"
      >
        {/* Preview Left */}
        <div className="relative w-full sm:w-48 h-32 flex-shrink-0 rounded-xl overflow-hidden bg-white/50 border border-border/20 shadow-inner">
          {thumbnail && !imageError ? (
            <img 
              src={thumbnail} 
              alt={content.title} 
              className={`w-full h-full object-cover transition-opacity duration-500 ${imageLoaded ? 'opacity-100' : 'opacity-0'}`}
              onLoad={() => setImageLoaded(true)}
              onError={() => setImageError(true)}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[#957e5e]/20">
              {typeIcons[content.type]}
            </div>
          )}
          <div className="absolute top-2 left-2 z-10">
            <Badge variant="secondary" className="bg-[#957e5e]/10 text-[#957e5e] border-none backdrop-blur-md px-2 py-0.5 text-[10px] uppercase tracking-wider font-bold">
              {content.type}
            </Badge>
          </div>
        </div>

        {/* Content Right */}
        <div className="flex-1 flex flex-col justify-between py-1">
          <div>
            <div className="flex items-start justify-between">
              <h3 className="text-xl font-serif-premium text-[#4a3f35] group-hover:text-[#957e5e] transition-colors leading-tight line-clamp-1">
                {content.title}
              </h3>
              <div className="flex items-center gap-1 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                <Button variant="ghost" size="icon" className="w-8 h-8 rounded-lg hover:bg-black/5 text-[#4a3f35]/50 hover:text-[#4a3f35]" onClick={(e) => { e.stopPropagation(); onEdit?.(content); }}>
                  <Pencil className="w-4 h-4" />
                </Button>
                <Button variant="ghost" size="icon" className="w-8 h-8 rounded-lg hover:bg-black/5 text-destructive/50 hover:text-destructive" onClick={(e) => { e.stopPropagation(); onDelete?.(content.contentId); }}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
            
            <p className="text-[#4a3f35]/60 text-sm mt-2 line-clamp-1 leading-relaxed">
              {content.link}
            </p>
          </div>

          <div className="flex items-center justify-between mt-4">
            <div className="flex flex-wrap gap-2">
              {content.tags?.slice(0, 3).map((tag) => (
                <span key={tag.tagId} className="px-2 py-0.5 rounded-md bg-[#957e5e]/5 text-[#957e5e]/70 text-[10px] font-medium border border-[#957e5e]/10">
                  #{tag.title}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-2">
               <Button 
                variant="ghost" 
                size="icon" 
                className="w-8 h-8 rounded-lg hover:bg-black/5 text-[#4a3f35]/50 hover:text-[#4a3f35]"
                onClick={handleShare}
              >
                <Share2 className="w-4 h-4" />
              </Button>
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-8 rounded-lg hover:bg-black/5 text-[#957e5e] font-medium text-xs gap-1"
                onClick={() => window.open(content.link, '_blank')}
              >
                Open <ExternalLink className="w-3 h-3" />
              </Button>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      layout
      variants={itemVariants}
      className={`group relative bg-[#fcfaf8] border border-border/50 rounded-[1.4rem] overflow-hidden hover:shadow-md hover:border-earth/30 transition-all duration-500 flex flex-col h-fit hover-lift selection:bg-[#957e5e]/20 active:scale-[0.98] ${isExpanded ? 'z-40' : 'z-auto'}`}
      onClick={() => setIsExpanded(!isExpanded)}
    >
      {/* Visual Indicator for type */}
      {/* <div className="absolute top-4 left-4 z-20">
        <div className="px-3 py-1 rounded-full bg-white/40 backdrop-blur-md border border-white/20 shadow-sm flex items-center gap-1.5 transition-all group-hover:bg-white/60">
          <div className="w-1.5 h-1.5 rounded-full bg-[#957e5e] animate-pulse" />
          <span className="text-[10px] uppercase tracking-widest font-bold text-[#4a3f35]/70">
            {content.type}
          </span>
        </div>
      </div> */}

      {/* Top Action Bar */}
      <div className="absolute top-4 right-4 z-20 flex gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-[-10px] group-hover:translate-y-0">
        <Button
          variant="secondary"
          size="icon"
          className="w-9 h-9 rounded-xl bg-white/60 backdrop-blur-md border border-white/20 text-[#4a3f35] hover:bg-white hover:text-[#957e5e] shadow-lg transition-all"
          onClick={(e) => {
            e.stopPropagation();
            onEdit?.(content);
          }}
        >
          <Pencil className="w-4 h-4" />
        </Button>
        <Button
          variant="secondary"
          size="icon"
          className="w-9 h-9 rounded-xl bg-white/60 backdrop-blur-md border border-white/20 text-destructive/70 hover:bg-destructive hover:text-white shadow-lg transition-all"
          onClick={(e) => {
            e.stopPropagation();
            onDelete?.(content.contentId);
          }}
        >
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>

      {/* Preview Section */}
      <div className="relative aspect-video w-full overflow-hidden bg-[#e8e4dc]/30">
        {thumbnail && !imageError ? (
          <img 
            src={thumbnail} 
            alt={content.title} 
            className={`w-full h-full object-cover transition-all duration-500 ${imageLoaded ? 'blur-0 opacity-100' : 'blur-xl opacity-0'}`}
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[#957e5e]/20">
            {typeIcons[content.type]}
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      </div>

      {/* Content Section */}
      <div className="p-6 pb-3 flex flex-col gap-4">
        <div className="space-y-2">
          <h3 className="text-xl font-serif-premium font-[700] text-[#4a3f35] group-hover:text-[#957e5e] transition-colors duration-300 leading-tight">
            {content.title}
          </h3>
          <p className="text-[#4a3f35]/50 text-xs font-medium tracking-tight truncate flex items-center gap-1.5">
            <ExternalLink className="w-3 h-3 opacity-50" />
            {new URL(content.link).hostname}
          </p>
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-2">
          {content.tags?.slice(0, 3).map((tag) => (
            <span
              key={tag.tagId}
              className="px-3 py-1 rounded-full bg-white border border-[#957e5e]/10 text-[11px] text-[#957e5e] font-serif italic transition-all hover:bg-[#957e5e] hover:text-white hover:border-[#957e5e]"
            >
              #{tag.title}
            </span>
          ))}
          {(content.tags?.length || 0) > 3 && (
            <span className="text-[10px] text-[#4a3f35]/30 font-medium self-center ml-1">
              +{(content.tags?.length || 0) - 3} more
            </span>
          )}
        </div>

        {/* Footer Actions */}
        <div className="pt-2 border-t border-[#957e5e]/5 flex items-center justify-between mt-auto">
          <span className="text-[10px] text-[#4a3f35]/30 font-medium uppercase tracking-widest">
            {new Date(content.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="w-8 h-8 rounded-lg text-[#4a3f35]/40 hover:text-[#4a3f35] hover:bg-black/5"
              onClick={handleCopy}
            >
              <Copy className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="w-8 h-8 rounded-lg text-[#4a3f35]/40 hover:text-[#4a3f35] hover:bg-black/5"
              onClick={handleShare}
            >
              <Share2 className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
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
