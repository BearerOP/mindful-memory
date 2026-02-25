import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link as LinkIcon, Loader2, Sparkles, X, Plus } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { contentTypes, ContentType, contentApi } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

interface AddResourceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

interface AnalyzedResource {
  title: string;
  type: ContentType;
  suggestedTags: string[];
}

export function AddResourceModal({ open, onOpenChange, onSuccess }: AddResourceModalProps) {
  const { toast } = useToast();
  const { getToken, expressToken } = useAuth();
  const [url, setUrl] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzed, setAnalyzed] = useState<AnalyzedResource | null>(null);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<ContentType>('link');
  const [tags, setTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const resetForm = () => {
    setUrl('');
    setAnalyzed(null);
    setTitle('');
    setType('link');
    setTags([]);
    setNewTag('');
    setIsAnalyzing(false);
    setIsSaving(false);
  };

  const handleClose = () => {
    resetForm();
    onOpenChange(false);
  };

  const analyzeUrl = async () => {
    if (!url.trim()) return;

    setIsAnalyzing(true);

    try {
      // Call the AI-powered edge function using Supabase client
      const { data, error } = await supabase.functions.invoke('analyze-url', {
        body: { url: url.trim() },
      });

      if (error) {
        throw new Error(error.message || 'Failed to analyze URL');
      }

      if (data?.success && data?.analysis) {
        const result: AnalyzedResource = {
          title: data.analysis.title,
          type: data.analysis.type as ContentType,
          suggestedTags: data.analysis.suggestedTags,
        };

        setAnalyzed(result);
        setTitle(result.title);
        setType(result.type);
        setTags(result.suggestedTags);
      } else {
        throw new Error(data?.error || 'Invalid response from analysis');
      }
    } catch (error) {
      console.error('URL analysis failed:', error);
      toast({
        title: 'Analysis failed',
        description: error instanceof Error ? error.message : 'Could not analyze URL. Using fallback detection.',
        variant: 'destructive',
      });

      // Fallback to local detection
      const detectedType = detectTypeFromUrl(url);
      const detectedTitle = extractTitleFromUrl(url);

      const result: AnalyzedResource = {
        title: detectedTitle,
        type: detectedType,
        suggestedTags: generateSuggestedTags(detectedType, url),
      };

      setAnalyzed(result);
      setTitle(result.title);
      setType(result.type);
      setTags(result.suggestedTags);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const addTag = () => {
    const cleanTag = newTag.toLowerCase().trim().replace(/[^a-z0-9-]/g, '-');
    if (cleanTag && !tags.includes(cleanTag) && tags.length < 10) {
      setTags([...tags, cleanTag]);
      setNewTag('');
    }
  };

  const removeTag = (tag: string) => {
    setTags(tags.filter((t) => t !== tag));
  };

  const handleSave = async () => {
    if (!url.trim() || !title.trim()) {
      toast({
        title: 'Missing fields',
        description: 'Please provide a URL and title.',
        variant: 'destructive',
      });
      return;
    }

    const token = getToken();
    if (!token) {
      toast({
        title: 'Not authenticated',
        description: 'Please sign in to save resources.',
        variant: 'destructive',
      });
      return;
    }

    setIsSaving(true);

    try {
      await contentApi.create(
        {
          link: url,
          type,
          title,
          tags: tags.map((t, i) => ({ tagId: `tag-${i}`, title: t })),
          contentId: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
        },
        token
      );

      toast({
        title: 'Resource saved!',
        description: 'Your resource has been added to your brain.',
      });

      onSuccess?.();
      handleClose();
    } catch (error) {
      console.error('Failed to save resource:', error);
      toast({
        title: 'Failed to save',
        description: error instanceof Error ? error.message : 'Could not save the resource. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-[#fcfaf8] border-border/50 shadow-2xl sm:max-w-md rounded-[2rem] p-8">
        <DialogHeader className="mb-2">
          <DialogTitle className="text-2xl font-serif text-center w-full text-foreground">
            Capture new resource
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* URL Input */}
          <div className="space-y-2">
            <Label htmlFor="url">Paste a link</Label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="url"
                  type="url"
                  placeholder="https://..."
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="pl-10 rounded-xl h-12 bg-white/50 border-earth/20 focus-visible:ring-earth/30 shadow-sm"
                  onKeyDown={(e) => e.key === 'Enter' && analyzeUrl()}
                />
              </div>
              <Button
                onClick={analyzeUrl}
                disabled={!url.trim() || isAnalyzing}
                className="rounded-xl"
              >
                {isAnalyzing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
              </Button>
            </div>
          </div>

          {/* Analysis Result */}
          <AnimatePresence>
            {(analyzed || isAnalyzing) && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-4"
              >
                {isAnalyzing ? (
                  <div className="flex items-center justify-center py-8">
                    <motion.div
                      className="flex items-center gap-3 text-muted-foreground"
                      animate={{ opacity: [0.5, 1, 0.5] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                    >
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Analyzing resource...</span>
                    </motion.div>
                  </div>
                ) : (
                  <>
                    {/* Title */}
                    <div className="space-y-2">
                      <Label htmlFor="title">Title</Label>
                      <Input
                        id="title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="rounded-xl h-12 bg-white/50 border-earth/20 focus-visible:ring-earth/30 shadow-sm"
                      />
                    </div>

                    {/* Type */}
                    <div className="space-y-2">
                      <Label>Type</Label>
                      <Select value={type} onValueChange={(v) => setType(v as ContentType)}>
                        <SelectTrigger className="rounded-xl">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {contentTypes.map((t) => (
                            <SelectItem key={t} value={t}>
                              <span className="capitalize">{t}</span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Tags */}
                    <div className="space-y-2">
                      <Label>Tags</Label>
                      <div className="flex flex-wrap gap-2 mb-2">
                        {tags.map((tag) => (
                          <Badge
                            key={tag}
                            variant="secondary"
                            className="gap-1 pr-1 bg-sand/50 text-earth-dark hover:bg-sand rounded-full"
                          >
                            {tag}
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-4 w-4 p-0 hover:bg-transparent"
                              onClick={() => removeTag(tag)}
                            >
                              <X className="w-3 h-3" />
                            </Button>
                          </Badge>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <Input
                          placeholder="Add a tag..."
                          value={newTag}
                          onChange={(e) => setNewTag(e.target.value)}
                          className="rounded-xl h-11 bg-white/50 border-earth/20 focus-visible:ring-earth/30 shadow-sm"
                          onKeyDown={(e) => e.key === 'Enter' && addTag()}
                        />
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={addTag}
                          className="rounded-xl shrink-0"
                        >
                          <Plus className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Actions */}
          {analyzed && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex gap-3 pt-4"
            >
              <Button
                variant="outline"
                onClick={handleClose}
                className="flex-1 rounded-xl"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                disabled={isSaving}
                className="flex-1 rounded-full h-12 bg-earth hover:bg-earth-dark text-white font-medium shadow-md transition-transform hover:scale-[1.02]"
              >
                {isSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : null}
                Save to Brain
              </Button>
            </motion.div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Helper functions for URL analysis
function detectTypeFromUrl(url: string): ContentType {
  const lowercaseUrl = url.toLowerCase();

  if (lowercaseUrl.includes('youtube.com') || lowercaseUrl.includes('youtu.be')) {
    return 'youtube';
  }
  if (lowercaseUrl.includes('vimeo.com') || lowercaseUrl.includes('tiktok.com')) {
    return 'video';
  }
  if (lowercaseUrl.includes('twitter.com') || lowercaseUrl.includes('x.com') ||
    lowercaseUrl.includes('linkedin.com') || lowercaseUrl.includes('instagram.com')) {
    return 'social';
  }
  if (lowercaseUrl.includes('amazon.') || lowercaseUrl.includes('shopify') ||
    lowercaseUrl.includes('etsy.com') || lowercaseUrl.includes('ebay.')) {
    return 'product';
  }
  if (lowercaseUrl.includes('spotify.com') || lowercaseUrl.includes('soundcloud.com')) {
    return 'audio';
  }
  if (/\.(jpg|jpeg|png|gif|webp|svg)($|\?)/i.test(url)) {
    return 'image';
  }
  if (lowercaseUrl.includes('medium.com') || lowercaseUrl.includes('substack.com') ||
    lowercaseUrl.includes('dev.to') || lowercaseUrl.includes('blog')) {
    return 'article';
  }

  return 'link';
}

function extractTitleFromUrl(url: string): string {
  try {
    const urlObj = new URL(url);
    const pathname = urlObj.pathname;

    // Extract last segment and clean it up
    const segments = pathname.split('/').filter(Boolean);
    if (segments.length > 0) {
      const lastSegment = segments[segments.length - 1];
      return lastSegment
        .replace(/[-_]/g, ' ')
        .replace(/\.\w+$/, '')
        .replace(/\b\w/g, (l) => l.toUpperCase());
    }

    return urlObj.hostname.replace('www.', '');
  } catch {
    return 'Untitled Resource';
  }
}

function generateSuggestedTags(type: ContentType, url: string): string[] {
  const tags: string[] = [];

  // Add type as a tag
  tags.push(type);

  // Add domain-based tag
  try {
    const urlObj = new URL(url);
    const domain = urlObj.hostname.replace('www.', '').split('.')[0];
    if (domain.length > 2 && domain.length < 20) {
      tags.push(domain);
    }
  } catch {
    // Ignore URL parsing errors
  }

  return tags;
}
