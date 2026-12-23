import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, useEffect, useMemo } from 'react';
import { Content, contentApi, SearchResult } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useDebounce } from './useDebounce';
import { notify } from '@/lib/notify';

/** Everything the signed-in person has saved, unfiltered. Asked for once however many components use it. */
export function useLibrary() {
  const { getToken, expressToken } = useAuth();

  return useQuery({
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
}

export function useContent(
  searchQuery: string,
  selectedType: string | null,
  selectedTags: string[]
) {
  const { getToken } = useAuth();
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
  } = useLibrary();

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (contentId: string) => {
      const token = getToken();
      if (!token) throw new Error('Not authenticated');
      return contentApi.delete(contentId, token);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['content'] });
      notify.success({ title: 'Deleted', description: 'Resource has been removed from your brain.' }, null);
    },
    onError: (error) => {
      notify.error({ title: 'Delete failed', description: error instanceof Error ? error.message : 'Could not delete the resource.' });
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
      notify.success({ title: 'Updated', description: 'Resource has been updated.' });
    },
    onError: (error) => {
      notify.error({ title: 'Update failed', description: error instanceof Error ? error.message : 'Could not update the resource.' });
    },
  });

  // Handle semantic search
  useEffect(() => {
    // A slower, older search must not replace the results of a newer one
    let stale = false;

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
          const response = await contentApi.search(debouncedSearch.trim(), token);
          if (stale) return;
          // Map search results to Content format
          const results: Content[] = response.search.map((r: SearchResult) => ({
            contentId: r.contentId,
            link: r.link,
            type: r.type,
            title: r.title,
            tags: r.tags,
            extractedMetadata: r.extractedMetadata,
            createdAt: new Date().toISOString(),
          }));
          setSearchResults(results);
        }
      } catch (error) {
        if (stale) return;
        console.error('Search error:', error);
        setSearchResults([]);
      } finally {
        if (!stale) setIsSearching(false);
      }
    };

    performSearch();
    return () => {
      stale = true;
    };
  }, [debouncedSearch, getToken, allContent]);

  // The type and tag filters narrow the whole library, and a search's results the same way
  const [filteredContent, filteredResults] = useMemo(() => {
    const matches = (item: Content) => {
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
    };
    return [(allContent || []).filter(matches), searchResults.filter(matches)];
  }, [allContent, searchResults, selectedType, selectedTags]);

  return {
    content: filteredContent,
    allContent,
    searchResults: filteredResults,
    isLoading,
    // Also while the person is still typing, so "No results" does not flash between keystrokes
    isSearching: isSearching || (!!searchQuery.trim() && searchQuery.trim() !== debouncedSearch.trim()),
    error,
    refetch,
    deleteContent: deleteMutation.mutate,
    updateContent: updateMutation.mutate,
    isDeleting: deleteMutation.isPending,
    isUpdating: updateMutation.isPending,
  };
}
