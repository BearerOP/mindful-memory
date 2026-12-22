import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { brainApi } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';

/**
 * Whether the collection was shared the last time this device asked. While the answer loads,
 * the share panel and Settings lay themselves out for that state, so they are already the right
 * size when it arrives.
 */
const LAST_SHARED = 'query:last-shared';
const readLastShared = (): boolean => {
  try {
    return localStorage.getItem(LAST_SHARED) === '1';
  } catch {
    return false;
  }
};
const saveLastShared = (shared: boolean) => {
  try {
    localStorage.setItem(LAST_SHARED, shared ? '1' : '0');
  } catch {
    // Storage can be full or turned off: the panel then loads in its smaller shape
  }
};

/** Thrown when sharing is turned on for a collection with nothing in it. */
export class NothingToShareError extends Error {}

/** Whether the signed-in person's collection is public, its address, and the switch for it. */
export function useBrainShare() {
  const { expressToken } = useAuth();
  const queryClient = useQueryClient();
  const queryKey = ['brain-share', expressToken];

  const { data: link = null, isLoading } = useQuery({
    queryKey,
    queryFn: async () => {
      const { link } = await brainApi.getShare(expressToken!);
      saveLastShared(!!link);
      return link;
    },
    enabled: !!expressToken,
    staleTime: 60 * 1000,
  });

  const mutation = useMutation({
    mutationFn: async (share: boolean) => {
      if (!expressToken) throw new Error('Not signed in');
      const response = await brainApi.toggleShare(share, expressToken);
      if (share && !response.link) throw new NothingToShareError();
      return share ? response.link! : null;
    },
    onSuccess: (next) => {
      saveLastShared(!!next);
      queryClient.setQueryData(queryKey, next);
    },
  });

  return {
    isShared: !!link,
    /** The best guess while `isLoading`: what it was last time. The real answer once loaded. */
    expectShared: isLoading ? readLastShared() : !!link,
    /** The public address, or null while the collection is private. */
    url: link ? `${window.location.origin}/shared/${link}` : null,
    isLoading,
    isSaving: mutation.isPending,
    setShared: mutation.mutateAsync,
  };
}
