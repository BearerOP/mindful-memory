import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { Content, contentApi, SearchResult } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useDebounce } from './useDebounce';
import { useToast } from './use-toast';

export function useContent(
  searchQuery: string,
  selectedType: string | null,
  selectedTags: string[]
) {
  const { getToken, expressToken } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const debouncedSearch = useDebounce(searchQuery, 300);
  const [searchResults, setSearchResults] = useState<Content[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Fetch all content
  const {
    data: allContent,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['content', expressToken],
    queryFn: async () => {
      const token = getToken();
      if (!token) {
        console.log('No Express token available, waiting for auth sync...');
        return [];
      }
      const response = await contentApi.getAll(token);
      return response.allContent;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    enabled: !!expressToken, // Only fetch when we have an Express token
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (contentId: string) => {
      const token = getToken();
      if (!token) throw new Error('Not authenticated');
      return contentApi.delete(contentId, token);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['content'] });
      toast({
        title: 'Deleted',
        description: 'Resource has been removed from your brain.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Delete failed',
        description: error instanceof Error ? error.message : 'Could not delete the resource.',
        variant: 'destructive',
      });
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async (content: Content) => {
      const token = getToken();
      if (!token) throw new Error('Not authenticated');
      return contentApi.update(content, token);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['content'] });
      toast({
        title: 'Updated',
        description: 'Resource has been updated.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Update failed',
        description: error instanceof Error ? error.message : 'Could not update the resource.',
        variant: 'destructive',
      });
    },
  });

  // Handle semantic search
  useEffect(() => {
    const performSearch = async () => {
      if (!debouncedSearch.trim()) {
        setSearchResults([]);
        setIsSearching(false);
        return;
      }

      setIsSearching(true);
      try {
        const token = getToken();
        if (!token) {
          // Filter local content if no token
          const filtered = (allContent || []).filter(
            (item) =>
              item.title.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
              item.tags.some((tag) =>
                tag.title.toLowerCase().includes(debouncedSearch.toLowerCase())
              )
          );
          setSearchResults(filtered);
        } else {
          const response = await contentApi.search(debouncedSearch, token);
          // Map search results to Content format
          const results: Content[] = response.search.map((r: SearchResult) => ({
            contentId: r.contentId,
            link: r.link,
            type: r.type,
            title: r.title,
            tags: r.tags,
            createdAt: new Date().toISOString(),
          }));
          setSearchResults(results);
        }
      } catch (error) {
        console.error('Search error:', error);
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    };

    performSearch();
  }, [debouncedSearch, getToken, allContent]);

  // Filter content by type and tags
  const filteredContent = (allContent || []).filter((item) => {
    // Type filter
    if (selectedType && item.type !== selectedType) {
      return false;
    }

    // Tag filter
    if (selectedTags.length > 0) {
      const itemTagTitles = item.tags.map((t) => t.title.toLowerCase());
      const hasAllTags = selectedTags.every((tag) =>
        itemTagTitles.includes(tag.toLowerCase())
      );
      if (!hasAllTags) return false;
    }

    return true;
  });

  return {
    content: filteredContent,
    allContent,
    searchResults,
    isLoading,
    isSearching,
    error,
    refetch,
    deleteContent: deleteMutation.mutate,
    updateContent: updateMutation.mutate,
    isDeleting: deleteMutation.isPending,
    isUpdating: updateMutation.isPending,
  };
}
