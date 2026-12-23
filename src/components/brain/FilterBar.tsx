import { AnimatePresence, motion } from 'framer-motion';
import {
  Youtube,
  FileText,
  Image,
  Video,
  ShoppingBag,
  Music,
  Link as LinkIcon,
  MessageSquare,
  X,
  Briefcase,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { contentTypes, ContentType } from '@/lib/api';
import { easeOut } from '@/lib/motion';

interface FilterBarProps {
  /** The kinds there is something to show for. The rest have no filter. */
  types: string[];
  selectedType: string | null;
  onTypeChange: (type: string | null) => void;
  selectedTags: string[];
  onTagsChange: (tags: string[]) => void;
  isHeroVariant?: boolean;
}

const typeIcons: Record<ContentType, React.ReactNode> = {
  youtube: <Youtube className="w-3.5 h-3.5" />,
  article: <FileText className="w-3.5 h-3.5" />,
  image: <Image className="w-3.5 h-3.5" />,
  video: <Video className="w-3.5 h-3.5" />,
  product: <ShoppingBag className="w-3.5 h-3.5" />,
  audio: <Music className="w-3.5 h-3.5" />,
  link: <LinkIcon className="w-3.5 h-3.5" />,
  social: <MessageSquare className="w-3.5 h-3.5" />,
  portfolio: <Briefcase className="w-3.5 h-3.5" />,
};

export function FilterBar({
  types,
  selectedType,
  onTypeChange,
  selectedTags,
  onTagsChange,
  isHeroVariant = false,
}: FilterBarProps) {
  const handleTypeClick = (type: string) => {
    if (selectedType === type) {
      onTypeChange(null);
    } else {
      onTypeChange(type);
    }
  };

  const removeTag = (tag: string) => {
    onTagsChange(selectedTags.filter((t) => t !== tag));
  };

  const clearAll = () => {
    onTypeChange(null);
    onTagsChange([]);
  };

  // The one that is on stays, even when its last save has just been deleted: it is how it is turned off
  const offered = contentTypes.filter((type) => types.includes(type) || type === selectedType);

  const hasFilters = selectedType || selectedTags.length > 0;

  return (
    <div className={isHeroVariant ? "relative mb-0" : "mb-6"}>
      <div className={`flex min-h-[36px] flex-wrap items-center gap-2 ${isHeroVariant ? 'justify-center' : 'mb-3'}`}>
        {!isHeroVariant && <span className="text-sm text-muted-foreground mr-2">Filter by:</span>}
        {offered.map((type) => (
          <motion.div
            key={type}
            whileTap={{ scale: 0.97 }}
            transition={{ duration: 0.12 }}
          >
            <Button
              variant={selectedType === type ? 'default' : 'outline'}
              size="sm"
              className={`rounded-full h-9 px-4 gap-2 border-border/50 text-xs font-medium transition-colors ${isHeroVariant
                ? selectedType === type
                  ? 'bg-[#957e5e] text-white shadow-lg border-[#957e5e]'
                  : 'bg-white/40 backdrop-blur-md text-[#4a3f35] border-[#957e5e]/20 hover:bg-white/60 hover:border-[#957e5e]/40'
                : selectedType === type
                  ? 'bg-earth shadow-md text-white hover:bg-earth-dark'
                  : 'bg-white shadow-sm text-foreground/70 hover:bg-earth/5 hover:text-earth hover:border-earth/30'
                }`}
              data-sound="select"
              onClick={() => handleTypeClick(type)}
            >
              {typeIcons[type]}
              <span className="capitalize">{type}</span>
            </Button>
          </motion.div>
        ))}
      </div>

      {/* Under the hero this line sits in the room already kept below the filters, out of the flow:
          the page under it stays where it is when a filter goes on or comes off. It fades, and leaves
          a little faster than it came. Elsewhere it is in the flow and opens its own room. */}
      <AnimatePresence initial={false}>
      {hasFilters && (
        <motion.div
          key="active"
          className={`flex flex-wrap items-center gap-2 ${isHeroVariant ? 'absolute inset-x-0 top-full justify-center pt-4' : 'overflow-hidden'}`}
          initial={isHeroVariant ? { opacity: 0 } : { opacity: 0, height: 0 }}
          animate={isHeroVariant ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
          exit={isHeroVariant ? { opacity: 0, transition: { duration: 0.12, ease: easeOut } } : { opacity: 0, height: 0 }}
          transition={{ duration: 0.18, ease: easeOut }}
        >
          <span className={`text-sm ${isHeroVariant ? 'text-[#4a3f35]/60' : 'text-muted-foreground'}`}>Active:</span>

          {selectedType && (
            <Badge
              variant="secondary"
              className={`gap-1 pl-2 pr-1 h-7 rounded-full border-0 ${isHeroVariant
                ? 'bg-white/60 text-[#4a3f35]'
                : 'bg-earth/10 hover:bg-earth/20 text-earth-dark'
                }`}
            >
              <span className="capitalize">{selectedType}</span>
              <Button
                variant="ghost"
                size="icon"
                className="h-4 w-4 p-0 hover:bg-transparent"
                data-slot="filter-remove"
                onClick={() => onTypeChange(null)}
              >
                <X className="w-3 h-3" />
              </Button>
            </Badge>
          )}

          {selectedTags.map((tag) => (
            <Badge
              key={tag}
              variant="secondary"
              className={`gap-1 pl-2 pr-1 h-7 rounded-full border ${isHeroVariant
                ? 'bg-[#957e5e]/10 text-[#957e5e] border-[#957e5e]/20'
                : 'bg-sand/50 hover:bg-sand text-foreground/80 border-border/50'
                }`}
            >
              {tag}
              <Button
                variant="ghost"
                size="icon"
                className="h-4 w-4 p-0 hover:bg-transparent"
                data-slot="filter-remove"
                onClick={() => removeTag(tag)}
              >
                <X className="w-3 h-3" />
              </Button>
            </Badge>
          ))}

          <Button
            variant="ghost"
            size="sm"
            className={`${isHeroVariant ? 'text-[#4a3f35]/60 hover:text-[#4a3f35]' : 'text-muted-foreground hover:text-foreground'} h-7`}
            data-slot="filter-clear"
            onClick={clearAll}
          >
            Clear all
          </Button>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
}
