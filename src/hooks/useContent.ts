import { useQuery } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { Content, contentApi, SearchResult } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useDebounce } from './useDebounce';

export function useContent(
  searchQuery: string,
  selectedType: string | null,
  selectedTags: string[]
) {
  const { getToken } = useAuth();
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
    queryKey: ['content'],
    queryFn: async () => {
      const token = getToken();
      if (!token) {
        // Return mock data for now
        return getMockContent();
      }
      const response = await contentApi.getAll(token);
      return response.allContent;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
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
          // Filter mock data for now
          const filtered = getMockContent().filter(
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
  }, [debouncedSearch, getToken]);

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
  };
}

// Mock data for development
function getMockContent(): Content[] {
  return [
    {
      contentId: '1',
      link: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      type: 'youtube',
      title: 'How to Build a Second Brain - Ali Abdaal',
      tags: [
        { tagId: '1', title: 'productivity' },
        { tagId: '2', title: 'learning' },
      ],
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      contentId: '2',
      link: 'https://medium.com/example-article',
      type: 'article',
      title: 'The Complete Guide to Note-Taking',
      tags: [
        { tagId: '3', title: 'notes' },
        { tagId: '4', title: 'guide' },
      ],
      createdAt: new Date(Date.now() - 172800000).toISOString(),
    },
    {
      contentId: '3',
      link: 'https://www.amazon.com/product/blue-jacket',
      type: 'product',
      title: "Men's Premium Blue Denim Jacket",
      tags: [
        { tagId: '5', title: 'fashion' },
        { tagId: '6', title: 'wishlist' },
      ],
      createdAt: new Date(Date.now() - 259200000).toISOString(),
    },
    {
      contentId: '4',
      link: 'https://twitter.com/example/status/123',
      type: 'social',
      title: 'Interesting thread on startup growth',
      tags: [
        { tagId: '7', title: 'startup' },
        { tagId: '8', title: 'growth' },
      ],
      createdAt: new Date(Date.now() - 345600000).toISOString(),
    },
    {
      contentId: '5',
      link: 'https://example.com/image.jpg',
      type: 'image',
      title: 'Design inspiration - Dashboard UI',
      tags: [
        { tagId: '9', title: 'design' },
        { tagId: '10', title: 'ui' },
      ],
      createdAt: new Date(Date.now() - 432000000).toISOString(),
    },
    {
      contentId: '6',
      link: 'https://spotify.com/track/123',
      type: 'audio',
      title: 'Focus Playlist - Deep Work',
      tags: [
        { tagId: '11', title: 'music' },
        { tagId: '12', title: 'focus' },
      ],
      createdAt: new Date(Date.now() - 518400000).toISOString(),
    },
  ];
}
