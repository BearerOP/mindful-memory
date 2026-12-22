import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Link as LinkIcon, Loader2, Sparkles, X, Plus,
  ChevronDown, ChevronUp, CheckCircle2, ArrowLeft, Edit3
} from 'lucide-react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Tabs, TabsContent, TabsList, TabsTrigger,
} from '@/components/ui/tabs';
import { sileo } from 'sileo';
import { contentTypes, ContentType, contentApi, extractApi, ExtractedMetadata } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { isHttpUrl, normalizeUrl } from '@/lib/urls';
import { easeOut } from '@/lib/motion';

// The server accepts these formats, up to 3 MB (its host caps the size of a request)
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const MAX_TAG_LENGTH = 30;
const MAX_TAGS = 50;
const MAX_TITLE_LENGTH = 300;

interface AddResourceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  initialContent?: any | null;
}

type Step = 'input' | 'review' | 'saving';

const SENTINEL_TYPES = ['article', 'blog', 'video', 'image', 'social_post', 'tweet', 'reel',
  'pdf', 'note', 'product', 'research_paper', 'news', 'podcast', 'portfolio', 'other'];

const SENTIMENT_OPTIONS = ['positive', 'negative', 'neutral', 'mixed'];
const INTENT_OPTIONS = ['educational', 'opinion', 'tutorial', 'news', 'research', 'entertainment', 'promotional', 'other'];

export function AddResourceModal({ open, onOpenChange, onSuccess, initialContent }: AddResourceModalProps) {
  const { getToken } = useAuth();
  const isEditing = !!initialContent;

  const [step, setStep] = useState<Step>('input');

  const [url, setUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [inputTags, setInputTags] = useState<string[]>([]);
  const [newInputTag, setNewInputTag] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'link' | 'image'>('link');

  const [metadata, setMetadata] = useState<ExtractedMetadata | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [editingKeyPoint, setEditingKeyPoint] = useState<number | null>(null);
  const [newKeyPoint, setNewKeyPoint] = useState('');
  const [newTag, setNewTag] = useState('');

  useEffect(() => {
    if (open && initialContent) {
      setUrl(initialContent.link);
      const baseMetadata = initialContent.extractedMetadata || {};
      setMetadata({
        title: baseMetadata.title || initialContent.title || 'Untitled',
        source_type: baseMetadata.source_type || initialContent.type || 'link',
        tags: baseMetadata.tags || (initialContent.tags || []).map((t: any) => t.title),
        key_points: baseMetadata.key_points || [],
        summary: baseMetadata.summary || '',
        main_topic: baseMetadata.main_topic || '',
        _editable: baseMetadata._editable || {
          title: true, summary: true, main_topic: true, key_points: true,
          tags: true, categories: true, topics: true, author: true,
          published_date: true, sentiment: true, intent: true, entities: true,
          content_snippet: true, source_type: true,
        },
        source_specific: baseMetadata.source_specific || {},
        embedding_text: baseMetadata.embedding_text || '',
        sentiment: baseMetadata.sentiment || 'neutral',
        intent: baseMetadata.intent || 'other',
        categories: baseMetadata.categories || [],
        topics: baseMetadata.topics || [],
        entities: baseMetadata.entities || [],
        preview_image: baseMetadata.preview_image || initialContent.preview_image || null,
      } as any);
      setStep('review');
    } else if (open && !initialContent) {
      // Form reset happens in handleClose, but good as a safety
    }
  }, [open, initialContent]);

  const resetForm = () => {

    setStep('input');
    setUrl('');
    setNotes('');
    setInputTags([]);
    setNewInputTag('');
    setIsAnalyzing(false);
    setMetadata(null);
    setDetailsOpen(false);
    setAdvancedOpen(false);
    setNewTag('');
    setSelectedFile(null);
    setImagePreview(null);
    setActiveTab('link');
  };

  const handleClose = () => {
    resetForm();
    onOpenChange(false);
  };

  const addInputTag = () => {
    const clean = newInputTag.toLowerCase().trim().replace(/[^a-z0-9-]/g, '-').slice(0, MAX_TAG_LENGTH);
    if (clean && !inputTags.includes(clean) && inputTags.length < 10) {
      setInputTags(prev => [...prev, clean]);
      setNewInputTag('');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Let the same file be picked again after it was refused or removed
    e.target.value = '';
    if (file) {
      if (!IMAGE_TYPES.includes(file.type)) {
        sileo.error({ title: 'Unsupported file', description: 'Upload a PNG, JPEG, WebP or GIF image.' });
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        sileo.error({ title: 'File too large', description: 'Maximum image size is 3MB.' });
        return;
      }
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    if (activeTab === 'link' && !url.trim()) return;
    if (activeTab === 'image' && !imagePreview) return;

    // "example.com" is accepted and saved as https://example.com
    const link = activeTab === 'link' ? normalizeUrl(url) : '';
    if (activeTab === 'link') {
      if (!isHttpUrl(link)) {
        sileo.error({ title: 'Not a valid link', description: 'Enter a full address, such as https://example.com.' });
        return;
      }
      setUrl(link);
    }
    const token = getToken();
    if (!token) {
      sileo.error({ title: 'Not authenticated', description: 'Please sign in.' });
      return;
    }

    setIsAnalyzing(true);
    try {
      let base64_image = undefined;
      let image_mime_type = undefined;

      if (activeTab === 'image' && imagePreview) {
        base64_image = imagePreview.includes('base64,') ? imagePreview.split('base64,')[1] : imagePreview;
        image_mime_type = selectedFile?.type || 'image/jpeg';
      }

      const result = await extractApi.extract({
        url: activeTab === 'link' ? link : undefined,
        user_tags: inputTags,
        user_notes: notes.trim() || undefined,
        base64_image,
        image_mime_type,
      }, token);

      if (result.success && result.metadata) {
        setMetadata(result.metadata);
        setStep('review');
        return;
      }
      throw new Error('Invalid response from extraction');

    } catch (primaryError) {
      console.warn('[AddResourceModal] In-house extraction failed, trying Supabase fallback...', primaryError);

      try {
        const { data, error } = await supabase.functions.invoke('analyze-url', {
          body: { url: link },
        });

        if (error) throw new Error(error.message);

        if (data?.success && data?.analysis) {
          const fallback: ExtractedMetadata = {
            title: data.analysis.title || link,
            source_type: data.analysis.type || 'link',
            platform: 'unknown',
            author: null,
            published_date: null,
            language: 'English',
            summary: '',
            main_topic: '',
            key_points: [],
            content_snippet: '',
            tags: [...inputTags, ...(data.analysis.suggestedTags || [])],
            categories: [],
            topics: [],
            entities: [],
            keywords: [],
            intent: 'other',
            sentiment: 'neutral',
            source_specific: {},
            embedding_text: data.analysis.title || link,
            _editable: {
              title: true, summary: true, main_topic: true, key_points: true,
              tags: true, categories: true, topics: true, author: true,
              published_date: true, sentiment: true, intent: true, entities: true,
              content_snippet: true, source_type: true, platform: false,
              language: false, keywords: false, embedding_text: false,
            },
          };
          setMetadata(fallback);
          setStep('review');
          sileo.warning({ title: 'Basic extraction used', description: 'Could not run full AI extraction. You can still edit the fields manually.' });
          return;
        }
        throw new Error('Fallback extraction also failed');

      } catch (fallbackError) {
        console.error('[AddResourceModal] All extraction attempts failed', fallbackError);
        const empty: ExtractedMetadata = {
          title: extractTitleFromUrl(link),
          source_type: detectTypeFromUrl(link),
          platform: extractDomain(link),
          author: null, published_date: null, language: 'English',
          summary: '', main_topic: '', key_points: [], content_snippet: '',
          tags: [...inputTags], categories: [], topics: [], entities: [],
          keywords: [], intent: 'other', sentiment: 'neutral',
          source_specific: {}, embedding_text: extractTitleFromUrl(link),
          _editable: {
            title: true, summary: true, main_topic: true, key_points: true,
            tags: true, categories: true, topics: true, author: true,
            published_date: true, sentiment: true, intent: true, entities: true,
            content_snippet: true, source_type: true, platform: false,
            language: false, keywords: false, embedding_text: false,
          },
        };
        setMetadata(empty);
        setStep('review');
        sileo.error({ title: 'Extraction unavailable', description: 'AI assistant is offline. Please fill in the details manually.' });
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  const updateMeta = <K extends keyof ExtractedMetadata>(key: K, value: ExtractedMetadata[K]) => {
    setMetadata(prev => prev ? { ...prev, [key]: value } : prev);
  };

  const addTag = () => {
    if (!metadata) return;
    const clean = newTag.toLowerCase().trim().replace(/[^a-z0-9-]/g, '-').slice(0, MAX_TAG_LENGTH);
    if (clean && !metadata.tags.includes(clean) && metadata.tags.length < MAX_TAGS) {
      updateMeta('tags', [...metadata.tags, clean]);
      setNewTag('');
    }
  };

  const removeTag = (tag: string) => {
    if (!metadata) return;
    updateMeta('tags', metadata.tags.filter(t => t !== tag));
  };

  const addKeyPoint = () => {
    if (!metadata || !newKeyPoint.trim()) return;
    updateMeta('key_points', [...metadata.key_points, newKeyPoint.trim()]);
    setNewKeyPoint('');
  };

  const removeKeyPoint = (idx: number) => {
    if (!metadata) return;
    updateMeta('key_points', metadata.key_points.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    const finalUrl = normalizeUrl(url) || metadata?.preview_image;

    if (!finalUrl || !metadata?.title?.trim()) {
      sileo.error({ title: 'Missing fields', description: 'Please provide a URL or upload an image, and ensure the title is filled.' });
      return;
    }
    if (!isHttpUrl(finalUrl)) {
      sileo.error({ title: 'Not a valid link', description: 'Enter a full address, such as https://example.com.' });
      return;
    }
    const title = metadata.title.trim();
    if (title.length > MAX_TITLE_LENGTH) {
      sileo.error({ title: 'Title too long', description: `Keep the title under ${MAX_TITLE_LENGTH} characters.` });
      return;
    }
    // Tags the AI suggested can be longer or more numerous than the server accepts
    const tags = Array.from(new Set(
      metadata.tags.map(tag => tag.trim().slice(0, MAX_TAG_LENGTH)).filter(Boolean)
    )).slice(0, MAX_TAGS);
    const token = getToken();
    if (!token) {
      sileo.error({ title: 'Not authenticated', description: 'Please sign in.' });
      return;
    }

    setStep('saving');
    try {
      const mappedType = mapSourceType(metadata.source_type);

      const payload = {
        link: finalUrl,
        type: mappedType,
        title,
        tags: tags.map((t, i) => ({ tagId: `tag-${Date.now()}-${i}`, title: t })),
        contentId: isEditing ? initialContent.contentId : crypto.randomUUID(),
        createdAt: isEditing ? initialContent.createdAt : new Date().toISOString(),
        extractedMetadata: { ...metadata, title, tags },
      };

      if (isEditing) {
        await contentApi.update(payload as any, token);
        sileo.success({ title: 'Updated!', description: 'Changes have been saved.' });
      } else {
        await contentApi.create(payload as any, token);
        sileo.success({ title: 'Saved to Brain! 🧠', description: 'Your resource has been captured and indexed.' });
      }

      onSuccess?.();
      handleClose();
    } catch (error) {
      setStep('review');
      sileo.error({ title: isEditing ? 'Update failed' : 'Failed to save', description: error instanceof Error ? error.message : 'Could not save the resource.' });
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent
        className={`bg-[#fcfaf8] border-border/50 shadow-2xl rounded-[2rem] p-0 overflow-hidden [transition:max-width_280ms_cubic-bezier(0.23,1,0.32,1)] motion-reduce:[transition:none] ${step === 'review' ? 'sm:max-w-2xl' : 'sm:max-w-md'
          }`}
      >
        <div className="overflow-y-auto max-h-[90vh]">
          <DialogHeader className="p-8 pb-4">
            {/* One height in every step: the row is as tall as the back button whether or not it is there,
                and the title stays on one line, so the form below does not drop when the step changes */}
            <div className="flex min-h-10 items-center gap-3">
              {step === 'review' && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setStep('input')}
                  className="rounded-full -ml-2 shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                </Button>
              )}
              <DialogTitle className="min-w-0 flex-1 whitespace-nowrap text-xl font-serif text-foreground sm:text-2xl">
                {isEditing ? 'Edit resource' : (step === 'input' ? 'Capture new resource' : 'Review & confirm')}
              </DialogTitle>
              {step === 'review' && (
                <span className="shrink-0 whitespace-nowrap text-xs bg-earth/10 text-earth-dark px-3 py-1 rounded-full font-medium">
                  AI extracted
                </span>
              )}
            </div>
          </DialogHeader>

          <div className="px-8 pb-8 space-y-6">
            <AnimatePresence mode="wait">
              {step === 'input' && (
                <motion.div
                  key="input"
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0, transition: { duration: 0.2, ease: easeOut } }}
                  exit={{ opacity: 0, x: -12, transition: { duration: 0.12, ease: easeOut } }}
                  className="space-y-5"
                >
                  <div className="space-y-4">
                    <Tabs value={activeTab} onValueChange={(v: any) => setActiveTab(v)} className="w-full">
                      <TabsList className="grid w-full grid-cols-2 rounded-xl mb-4 bg-sand/30 p-1">
                        <TabsTrigger value="link" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all py-2">
                          <LinkIcon className="w-4 h-4 mr-2" /> Link
                        </TabsTrigger>
                        <TabsTrigger
                          value="image"
                          disabled
                          className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all py-2 opacity-50 cursor-not-allowed flex items-center justify-center gap-2"
                        >
                          <Plus className="w-4 h-4" /> Image
                          <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 bg-earth/10 text-earth border-none">Coming Soon</Badge>
                        </TabsTrigger>
                      </TabsList>

                      <TabsContent value="link" className="mt-0 focus-visible:outline-none">
                        <div className="space-y-2">
                          <Label htmlFor="url">Resource URL</Label>
                          <div className="relative group">
                            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-foreground group-focus-within:text-earth">
                              <LinkIcon className="w-4 h-4" />
                            </div>
                            <Input
                              id="url"
                              placeholder="Paste a link (YouTube, Article, etc.)"
                              value={url}
                              onChange={e => setUrl(e.target.value)}
                              className="pl-10 rounded-xl h-12 bg-white/50 border-earth/20 focus-visible:ring-earth/30 shadow-sm transition-all"
                              onKeyDown={e => e.key === 'Enter' && handleAnalyze()}
                            />
                          </div>
                        </div>
                      </TabsContent>

                      <TabsContent value="image" className="mt-0 focus-visible:outline-none">
                        <div className="space-y-2">
                          <Label>Upload Image</Label>
                          <div className="relative">
                            {!imagePreview ? (
                              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-earth/20 rounded-2xl cursor-pointer bg-white/50 hover:bg-white/80 hover:border-earth/40 transition-all border-spacing-4">
                                <Plus className="w-8 h-8 text-earth/40 mb-2" />
                                <span className="text-sm text-muted-foreground">Click to select or drag & drop</span>
                                <input type="file" className="hidden" accept={IMAGE_TYPES.join(',')} onChange={handleFileChange} />
                              </label>
                            ) : (
                              <div className="relative w-full h-48 rounded-2xl overflow-hidden border border-earth/20 group animate-in fade-in zoom-in-95 duration-200">
                                <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                                <Button
                                  variant="destructive"
                                  size="icon"
                                  className="absolute top-2 right-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                                  onClick={() => { setSelectedFile(null); setImagePreview(null); }}
                                >
                                  <X className="w-4 h-4" />
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                      </TabsContent>
                    </Tabs>
                  </div>

                  <div className="space-y-2">
                    <Label>Tags <span className="text-muted-foreground font-normal">(optional)</span></Label>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {inputTags.map(tag => (
                        <Badge key={tag} variant="secondary" className="gap-1 pr-1 bg-sand/50 text-earth-dark rounded-full">
                          {tag}
                          <Button variant="ghost" size="icon" className="h-4 w-4 p-0 hover:bg-transparent" onClick={() => setInputTags(prev => prev.filter(t => t !== tag))}>
                            <X className="w-3 h-3" />
                          </Button>
                        </Badge>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <Input
                        placeholder="Add a tag..."
                        value={newInputTag}
                        onChange={e => setNewInputTag(e.target.value)}
                        className="rounded-xl h-10 bg-white/50 border-earth/20 focus-visible:ring-earth/30 shadow-sm"
                        onKeyDown={e => e.key === 'Enter' && addInputTag()}
                      />
                      <Button variant="outline" size="icon" onClick={addInputTag} className="rounded-xl shrink-0">
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="notes">Notes <span className="text-muted-foreground font-normal">(optional)</span></Label>
                    <Textarea
                      id="notes"
                      placeholder="What is this about? Why are you saving it?"
                      value={notes}
                      onChange={e => setNotes(e.target.value)}
                      className="rounded-xl bg-white/50 border-earth/20 focus-visible:ring-earth/30 shadow-sm resize-none"
                      rows={3}
                    />
                  </div>

                  <Button
                    onClick={handleAnalyze}
                    disabled={(activeTab === 'link' ? !url.trim() : !selectedFile) || isAnalyzing}
                    className="w-full rounded-full h-12 bg-earth hover:bg-earth-dark text-white font-medium shadow-md transition-transform duration-150 ease-out hover:scale-[1.02] active:scale-[0.97]"
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Analyzing with AI...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 mr-2" />
                        Extract Metadata
                      </>
                    )}
                  </Button>
                </motion.div>
              )}

              {(step === 'review' || step === 'saving') && metadata && (
                <motion.div
                  key="review"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0, transition: { duration: 0.2, ease: easeOut } }}
                  exit={{ opacity: 0, x: 12, transition: { duration: 0.12, ease: easeOut } }}
                  className="space-y-6"
                >
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-earth-dark uppercase tracking-wide">
                      <CheckCircle2 className="w-4 h-4" />
                      Quick Review
                    </div>

                    {metadata.preview_image && (
                      <div className="relative aspect-video rounded-2xl overflow-hidden bg-sand/20 border border-earth/10">
                        <img
                          src={metadata.preview_image}
                          alt="Preview"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <Label>Title</Label>
                      <Input
                        value={metadata.title}
                        onChange={e => updateMeta('title', e.target.value)}
                        className="rounded-xl bg-white/60 border-earth/20"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label>Summary</Label>
                      <Textarea
                        value={metadata.summary}
                        onChange={e => updateMeta('summary', e.target.value)}
                        rows={3}
                        className="rounded-xl bg-white/60 border-earth/20 resize-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label>Tags</Label>
                      <div className="flex flex-wrap gap-2 mb-2">
                        {(metadata.tags || []).map(tag => (
                          <Badge key={tag} variant="secondary" className="gap-1 pr-1 bg-sand/50 text-earth-dark rounded-full text-xs">
                            {tag}
                            <Button variant="ghost" size="icon" className="h-4 w-4 p-0 hover:bg-transparent" onClick={() => removeTag(tag)}>
                              <X className="w-3 h-3" />
                            </Button>
                          </Badge>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <Input
                          placeholder="Add tag..."
                          value={newTag}
                          onChange={e => setNewTag(e.target.value)}
                          className="rounded-xl h-9 bg-white/60 border-earth/20 text-sm"
                          onKeyDown={e => e.key === 'Enter' && addTag()}
                        />
                        <Button variant="outline" size="icon" onClick={addTag} className="rounded-xl shrink-0 h-9 w-9">
                          <Plus className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label>Type</Label>
                        <Select value={metadata.source_type} onValueChange={v => updateMeta('source_type', v)}>
                          <SelectTrigger className="rounded-xl bg-white/60 border-earth/20">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {SENTINEL_TYPES.map(t => (
                              <SelectItem key={t} value={t}><span className="capitalize">{t.replace('_', ' ')}</span></SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label>Sentiment</Label>
                        <Select value={metadata.sentiment} onValueChange={v => updateMeta('sentiment', v)}>
                          <SelectTrigger className="rounded-xl bg-white/60 border-earth/20">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {SENTIMENT_OPTIONS.map(s => (
                              <SelectItem key={s} value={s}><span className="capitalize">{s}</span></SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>

                  <div className="border border-earth/10 rounded-2xl overflow-hidden">
                    <button
                      className="w-full flex items-center justify-between px-4 py-3 bg-earth/5 hover:bg-earth/10 transition-colors text-sm font-semibold text-earth-dark"
                      onClick={() => setDetailsOpen(p => !p)}
                    >
                      Details
                      {detailsOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                    <AnimatePresence>
                      {detailsOpen && (
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: 'auto' }}
                          exit={{ height: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="p-4 space-y-4">
                            <div className="space-y-1.5">
                              <Label>Key Points</Label>
                              <div className="space-y-2">
                                {(metadata.key_points || []).map((kp, idx) => (
                                  <div key={idx} className="flex gap-2 items-start">
                                    {editingKeyPoint === idx ? (
                                      <Input
                                        value={kp}
                                        autoFocus
                                        onChange={e => {
                                          const next = [...metadata.key_points];
                                          next[idx] = e.target.value;
                                          updateMeta('key_points', next);
                                        }}
                                        onBlur={() => setEditingKeyPoint(null)}
                                        className="rounded-xl text-sm bg-white/60 border-earth/20 flex-1"
                                      />
                                    ) : (
                                      <div
                                        className="flex-1 text-sm bg-white/40 border border-earth/10 rounded-xl px-3 py-2 flex items-start gap-2 cursor-pointer hover:bg-white/70 group"
                                        onClick={() => setEditingKeyPoint(idx)}
                                      >
                                        <span className="flex-1">{kp}</span>
                                        <Edit3 className="w-3 h-3 text-muted-foreground opacity-0 group-hover:opacity-100 shrink-0 mt-0.5" />
                                      </div>
                                    )}
                                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-xl shrink-0" onClick={() => removeKeyPoint(idx)}>
                                      <X className="w-3 h-3" />
                                    </Button>
                                  </div>
                                ))}
                                <div className="flex gap-2">
                                  <Input
                                    placeholder="Add key point..."
                                    value={newKeyPoint}
                                    onChange={e => setNewKeyPoint(e.target.value)}
                                    onKeyDown={e => e.key === 'Enter' && addKeyPoint()}
                                    className="rounded-xl text-sm bg-white/60 border-earth/20"
                                  />
                                  <Button variant="outline" size="icon" onClick={addKeyPoint} className="rounded-xl h-9 w-9 shrink-0">
                                    <Plus className="w-4 h-4" />
                                  </Button>
                                </div>
                              </div>
                            </div>

                            <div className="space-y-1.5">
                              <Label>Main Topic</Label>
                              <Input
                                value={metadata.main_topic}
                                onChange={e => updateMeta('main_topic', e.target.value)}
                                className="rounded-xl bg-white/60 border-earth/20"
                              />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <div className="space-y-1.5">
                                <Label>Author</Label>
                                <Input
                                  value={metadata.author ?? ''}
                                  onChange={e => updateMeta('author', e.target.value || null)}
                                  placeholder="Unknown"
                                  className="rounded-xl bg-white/60 border-earth/20"
                                />
                              </div>
                              <div className="space-y-1.5">
                                <Label>Published</Label>
                                <Input
                                  value={metadata.published_date ?? ''}
                                  onChange={e => updateMeta('published_date', e.target.value || null)}
                                  placeholder="YYYY-MM-DD"
                                  className="rounded-xl bg-white/60 border-earth/20"
                                />
                              </div>
                            </div>

                            <div className="space-y-1.5">
                              <Label>Categories</Label>
                              <div className="flex flex-wrap gap-2">
                                {(metadata.categories || []).map(c => (
                                  <Badge key={c} variant="outline" className="rounded-full border-earth/30 text-earth-dark capitalize">
                                    {c}
                                  </Badge>
                                ))}
                              </div>
                            </div>

                            {(metadata.entities || []).length > 0 && (
                              <div className="space-y-1.5">
                                <Label>Entities</Label>
                                <div className="flex flex-wrap gap-2">
                                  {metadata.entities.map((e, i) => (
                                    <Badge key={i} variant="secondary" className="rounded-full text-xs bg-sand/40">
                                      <span className="text-muted-foreground mr-1">{e.type}:</span>
                                      {e.name}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <div className="border border-earth/10 rounded-2xl overflow-hidden">
                    <button
                      className="w-full flex items-center justify-between px-4 py-3 bg-earth/5 hover:bg-earth/10 transition-colors text-sm font-semibold text-earth-dark"
                      onClick={() => setAdvancedOpen(p => !p)}
                    >
                      Advanced
                      {advancedOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                    <AnimatePresence>
                      {advancedOpen && (
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: 'auto' }}
                          exit={{ height: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="p-4 space-y-4">
                            <div className="space-y-1.5">
                              <Label>Topics</Label>
                              <div className="flex flex-wrap gap-2">
                                {(metadata.topics || []).map(t => (
                                  <Badge key={t} variant="outline" className="rounded-full border-earth/20 text-xs">
                                    {t}
                                  </Badge>
                                ))}
                              </div>
                            </div>

                            <div className="space-y-1.5">
                              <Label>Intent</Label>
                              <Select value={metadata.intent} onValueChange={v => updateMeta('intent', v)}>
                                <SelectTrigger className="rounded-xl bg-white/60 border-earth/20">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {INTENT_OPTIONS.map(i => (
                                    <SelectItem key={i} value={i}><span className="capitalize">{i}</span></SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>

                            <div className="space-y-1.5">
                              <Label>Content Snippet</Label>
                              <Textarea
                                value={metadata.content_snippet}
                                onChange={e => updateMeta('content_snippet', e.target.value)}
                                rows={2}
                                className="rounded-xl bg-white/60 border-earth/20 resize-none text-sm"
                              />
                            </div>

                            {Object.keys(metadata.source_specific).length > 0 && (
                              <div className="space-y-1.5">
                                <Label>Source Info</Label>
                                <div className="bg-white/40 rounded-xl p-3 space-y-2">
                                  {Object.entries(metadata.source_specific).map(([k, v]) => (
                                    <div key={k} className="flex gap-2 text-sm">
                                      <span className="text-muted-foreground capitalize min-w-[100px]">{k.replace(/_/g, ' ')}:</span>
                                      <span>{String(v)}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <Button variant="outline" onClick={() => setStep('input')} className="flex-1 rounded-xl">
                      Edit URL
                    </Button>
                    <Button
                      onClick={handleSave}
                      disabled={step === 'saving'}
                      className="flex-[2] rounded-full h-12 bg-earth hover:bg-earth-dark text-white font-medium shadow-md transition-transform duration-150 ease-out hover:scale-[1.02] active:scale-[0.97]"
                    >
                      {step === 'saving' ? (
                        <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Saving...</>
                      ) : (
                        <><CheckCircle2 className="w-4 h-4 mr-2" />Save to Brain</>
                      )}
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function detectTypeFromUrl(url: string): ContentType {
  const u = url.toLowerCase();
  if (u.includes('youtube.com') || u.includes('youtu.be')) return 'youtube';
  if (u.includes('vimeo.com') || u.includes('tiktok.com')) return 'video';
  if (u.includes('twitter.com') || u.includes('x.com') || u.includes('instagram.com') || u.includes('linkedin.com')) return 'social';
  if (u.includes('amazon.') || u.includes('etsy.com') || u.includes('ebay.')) return 'product';
  if (u.includes('spotify.com') || u.includes('soundcloud.com')) return 'audio';
  if (/\.(jpg|jpeg|png|gif|webp|svg)($|\?)/i.test(url)) return 'image';
  if (u.includes('medium.com') || u.includes('substack.com') || u.includes('dev.to')) return 'article';
  return 'link';
}

function extractTitleFromUrl(url: string): string {
  try {
    const { pathname, hostname } = new URL(url);
    const segs = pathname.split('/').filter(Boolean);
    if (segs.length > 0) {
      return segs[segs.length - 1].replace(/[-_]/g, ' ').replace(/\.\w+$/, '').replace(/\b\w/g, l => l.toUpperCase());
    }
    return hostname.replace('www.', '');
  } catch {
    return 'Untitled Resource';
  }
}

function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace('www.', '').split('.')[0];
  } catch {
    return 'unknown';
  }
}

function mapSourceType(sourceType: string): ContentType {
  const map: Record<string, ContentType> = {
    video: 'video', youtube: 'youtube', reel: 'video', podcast: 'audio', audio: 'audio',
    article: 'article', blog: 'article', news: 'article', research_paper: 'article',
    image: 'image', social_post: 'social', tweet: 'social', product: 'product',
    pdf: 'article', note: 'link', other: 'link',
    portfolio: 'portfolio', link: 'link',
  };
  return map[sourceType] ?? 'link';
}
